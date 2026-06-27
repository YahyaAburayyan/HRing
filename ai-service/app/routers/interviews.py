from datetime import datetime, timezone
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks, Request
from sqlalchemy.orm import Session
from app.dependencies import get_db
from app.models.interview import Interview
from app.models.candidate import Candidate
from app.models.job import Job
from app.models.question import Question
from app.models.response import Response
from app.rate_limit import limiter
from app.schemas.interview import InterviewStart, InterviewWithDetails, TextAnswerSubmit
from app.schemas.question import QuestionRead

router = APIRouter(tags=["Interviews"])

ALLOWED_RESUME_TYPES = {"application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"}
MAX_RESUME_BYTES = 5 * 1024 * 1024  # 5 MB

# Magic-byte signatures — keyed by the literal prefix, value is the canonical MIME type.
# DOCX is a ZIP (PK\x03\x04); PDF always starts with %PDF.
# Legacy Word 97-2003 .doc uses the OLE2 compound-document header (D0 CF 11 E0).
_MAGIC_BYTES: list[tuple[bytes, str]] = [
    (b"%PDF", "application/pdf"),
    (b"PK\x03\x04", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    (b"\xd0\xcf\x11\xe0", "application/msword"),
]


def _sniff_mime(data: bytes) -> str | None:
    for magic, mime in _MAGIC_BYTES:
        if data.startswith(magic):
            return mime
    return None


def _build_prep_warnings(interview: Interview, db: Session) -> list[str]:
    """Surface AI-prep failures to the candidate UI.

    Only emits warnings once prep is complete (questions exist) — otherwise the
    candidate would see "resume parse failed" while the background task is still
    running.
    """
    if not interview.candidate_id:
        return []
    qs_count = db.query(Question).filter(Question.interview_id == interview.id).count()
    if qs_count == 0:
        return []
    candidate = db.query(Candidate).filter(Candidate.id == interview.candidate_id).first()
    if not candidate:
        return []
    meta = (candidate.parsed_resume or {}).get("_meta") or {}
    warnings: list[str] = []
    if meta.get("resume_parsed") is False:
        warnings.append("resume_parse_failed")
    if meta.get("questions_source") == "fallback":
        warnings.append("questions_fallback")
    return warnings


def _interview_or_404(token: str, db: Session) -> Interview:
    interview = db.query(Interview).filter(Interview.invitation_token == token).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    return interview


def _check_and_expire(interview: Interview, db: Session) -> Interview:
    if interview.status in ("submitted", "expired", "failed"):
        return interview
    job = db.query(Job).filter(Job.id == interview.job_id).first()
    if job and job.deadline and datetime.now(timezone.utc) > job.deadline:
        interview.status = "expired"
        db.commit()
    return interview


@router.get("/interview/{token}", response_model=InterviewWithDetails)
def get_interview(token: str, db: Session = Depends(get_db)):
    interview = _interview_or_404(token, db)
    interview = _check_and_expire(interview, db)
    job = db.query(Job).filter(Job.id == interview.job_id).first()
    candidate = db.query(Candidate).filter(Candidate.id == interview.candidate_id).first() if interview.candidate_id else None

    return InterviewWithDetails(
        id=interview.id,
        job_id=interview.job_id,
        candidate_id=interview.candidate_id,
        invitation_token=interview.invitation_token,
        status=interview.status,
        processing_status=interview.processing_status,
        consent_accepted_at=interview.consent_accepted_at,
        started_at=interview.started_at,
        submitted_at=interview.submitted_at,
        job_title=job.title if job else None,
        job_description=job.description if job else None,
        candidate_full_name=candidate.full_name if candidate else None,
        candidate_email=candidate.email if candidate else None,
        prep_warnings=_build_prep_warnings(interview, db),
    )


@router.post("/interview/{token}/start", response_model=InterviewWithDetails)
def start_interview(token: str, body: InterviewStart, db: Session = Depends(get_db)):
    interview = _interview_or_404(token, db)
    interview = _check_and_expire(interview, db)

    if interview.status == "expired":
        raise HTTPException(status_code=410, detail="Interview link has expired")
    if not body.consent_accepted:
        raise HTTPException(status_code=400, detail="Consent must be accepted")
    if interview.status not in ("not_started",):
        raise HTTPException(status_code=409, detail="Interview already started")

    candidate = Candidate(full_name=body.full_name, email=body.email)
    db.add(candidate)
    db.flush()

    interview.candidate_id = candidate.id
    interview.consent_accepted_at = datetime.now(timezone.utc)
    interview.status = "in_progress"
    interview.started_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(interview)

    job = db.query(Job).filter(Job.id == interview.job_id).first()
    return InterviewWithDetails(
        id=interview.id,
        job_id=interview.job_id,
        candidate_id=interview.candidate_id,
        invitation_token=interview.invitation_token,
        status=interview.status,
        processing_status=interview.processing_status,
        consent_accepted_at=interview.consent_accepted_at,
        started_at=interview.started_at,
        submitted_at=interview.submitted_at,
        job_title=job.title if job else None,
        job_description=job.description if job else None,
        candidate_full_name=candidate.full_name,
        candidate_email=candidate.email,
    )


@router.post("/interview/{token}/resume")
@limiter.limit("5/minute")
async def upload_resume(
    request: Request,
    token: str,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    interview = _interview_or_404(token, db)
    if interview.status != "in_progress":
        raise HTTPException(status_code=409, detail="Interview not in progress")
    if interview.candidate_id is None:
        raise HTTPException(status_code=400, detail="Candidate not registered yet")
    file_bytes = await file.read()
    if len(file_bytes) > MAX_RESUME_BYTES:
        raise HTTPException(status_code=400, detail="File size exceeds 5 MB")

    actual_mime = _sniff_mime(file_bytes)
    if actual_mime == "application/msword":
        raise HTTPException(
            status_code=400,
            detail="Word .doc files are not supported — please save your CV as .docx or PDF.",
        )
    if actual_mime not in ALLOWED_RESUME_TYPES:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are accepted")

    from app.services.storage import upload_file
    ext = "pdf" if actual_mime == "application/pdf" else "docx"
    key = f"resumes/{interview.candidate_id}/{interview.id}.{ext}"
    upload_file(key, file_bytes, actual_mime)

    candidate = db.query(Candidate).filter(Candidate.id == interview.candidate_id).first()
    candidate.resume_url = key
    db.commit()

    # Parse resume + generate questions in background
    background_tasks.add_task(
        _parse_and_generate_questions,
        interview_id=interview.id,
        candidate_id=interview.candidate_id,
        file_bytes=file_bytes,
        mime_type=actual_mime,
        job_id=interview.job_id,
    )

    return {"status": "uploaded", "key": key}


async def _parse_and_generate_questions(interview_id, candidate_id, file_bytes, mime_type, job_id):
    from app.database import SessionLocal
    from app.models.job_question import JobQuestion
    from app.services.resume_parser import parse_resume
    from app.services.question_generator import generate_questions
    from sqlalchemy.orm.attributes import flag_modified

    db = SessionLocal()
    try:
        parsed = await parse_resume(file_bytes, mime_type)
        # `parsed` is "ok" when the LLM returned at least a skills array — that's the
        # marker we use to decide whether to warn the candidate that their resume
        # didn't read cleanly (scanned PDF, weird formatting, OCR fallback empty).
        resume_ok = bool(parsed) and not parsed.get("error") and "skills" in parsed

        if not isinstance(parsed, dict):
            parsed = {}
        parsed.setdefault("_meta", {})
        parsed["_meta"]["resume_parsed"] = resume_ok

        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        if candidate:
            candidate.parsed_resume = parsed
            flag_modified(candidate, "parsed_resume")
            db.commit()

        job = db.query(Job).filter(Job.id == job_id).first()
        if not job:
            return

        # Mandatory questions defined by the recruiter are prepended first.
        # They only apply to interviews where resume upload hasn't happened yet —
        # in-progress interviews are unaffected when job questions change.
        mandatory = (
            db.query(JobQuestion)
            .filter(JobQuestion.job_id == job_id)
            .order_by(JobQuestion.order)
            .all()
        )

        slot = 1
        for jq in mandatory:
            db.add(Question(
                interview_id=interview_id,
                order=slot,
                text=jq.text,
                type=jq.type,
                expected_signals=[],
            ))
            slot += 1

        questions_data, used_fallback = await generate_questions(
            job_description=job.description,
            required_skills=job.required_skills or [],
            parsed_resume=parsed,
        )

        for q in questions_data:
            db.add(Question(
                interview_id=interview_id,
                order=slot,
                text=q["text"],
                type=q["type"],
                expected_signals=q.get("expected_signals", []),
            ))
            slot += 1

        if candidate:
            # Re-read in case it was modified elsewhere; setdefault keeps prior keys.
            meta = (candidate.parsed_resume or {}).get("_meta") or {}
            meta["questions_source"] = "fallback" if used_fallback else "ai"
            if not isinstance(candidate.parsed_resume, dict):
                candidate.parsed_resume = {}
            candidate.parsed_resume["_meta"] = meta
            flag_modified(candidate, "parsed_resume")

        db.commit()
    except Exception as e:
        import traceback
        print(f"[ERROR] _parse_and_generate_questions failed: {e}")
        traceback.print_exc()
    finally:
        db.close()


@router.get("/interview/{token}/questions", response_model=list[QuestionRead])
def get_questions(token: str, db: Session = Depends(get_db)):
    interview = _interview_or_404(token, db)
    questions = (
        db.query(Question)
        .filter(Question.interview_id == interview.id)
        .order_by(Question.order)
        .all()
    )
    return questions


@router.post("/interview/{token}/responses/{question_id}/video")
@limiter.limit("30/minute")
async def submit_video_response(
    request: Request,
    token: str,
    question_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    interview = _interview_or_404(token, db)
    if interview.status != "in_progress":
        raise HTTPException(status_code=409, detail="Interview not in progress")

    question = db.query(Question).filter(
        Question.id == question_id,
        Question.interview_id == interview.id,
    ).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    file_bytes = await file.read()
    from app.services.storage import upload_file
    ext = "webm" if "webm" in (file.content_type or "") else "mp4"
    key = f"videos/{interview.id}/{question_id}.{ext}"
    upload_file(key, file_bytes, file.content_type or "video/webm")

    response = db.query(Response).filter(Response.question_id == question_id).first()
    if response:
        response.video_url = key
        response.submitted_at = datetime.now(timezone.utc)
    else:
        response = Response(question_id=question_id, video_url=key)
        db.add(response)
    db.commit()

    return {"status": "uploaded", "key": key}


@router.post("/interview/{token}/responses/{question_id}/text")
def submit_text_response(
    token: str,
    question_id: UUID,
    body: TextAnswerSubmit,
    db: Session = Depends(get_db),
):
    interview = _interview_or_404(token, db)
    if interview.status != "in_progress":
        raise HTTPException(status_code=409, detail="Interview not in progress")

    question = db.query(Question).filter(
        Question.id == question_id,
        Question.interview_id == interview.id,
    ).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    response = db.query(Response).filter(Response.question_id == question_id).first()
    if response:
        response.text_answer = body.text
        response.submitted_at = datetime.now(timezone.utc)
    else:
        response = Response(question_id=question_id, text_answer=body.text)
        db.add(response)
    db.commit()

    return {"status": "saved"}


@router.get("/interview/{token}/result")
def get_self_result(token: str, db: Session = Depends(get_db)):
    """Candidate-facing scorecard (slim).

    Returns a stripped-down version of the recruiter view: overall score,
    section scores, summary, strengths/weaknesses. Per-question text and the
    AI's justification are intentionally hidden — those are recruiter-only.
    """
    interview = _interview_or_404(token, db)
    if interview.status != "submitted":
        raise HTTPException(status_code=409, detail="Interview not yet submitted")

    from app.models.evaluation import Evaluation
    evaluation = db.query(Evaluation).filter(Evaluation.interview_id == interview.id).first()
    job = db.query(Job).filter(Job.id == interview.job_id).first()
    candidate = db.query(Candidate).filter(Candidate.id == interview.candidate_id).first() if interview.candidate_id else None

    return {
        "interview_id": str(interview.id),
        "processing_status": interview.processing_status,
        "submitted_at": interview.submitted_at.isoformat() if interview.submitted_at else None,
        "job_title": job.title if job else None,
        "candidate_full_name": candidate.full_name if candidate else None,
        "evaluation": None if not evaluation else {
            "overall_score": evaluation.overall_score,
            "technical_score": evaluation.technical_score,
            "communication_score": evaluation.communication_score,
            "experience_score": evaluation.experience_score,
            "summary": evaluation.summary,
            "strengths": evaluation.strengths or [],
            "weaknesses": evaluation.weaknesses or [],
        },
    }


@router.post("/interview/{token}/submit")
def submit_interview(
    token: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    interview = _interview_or_404(token, db)
    if interview.status != "in_progress":
        raise HTTPException(status_code=409, detail="Interview not in progress")

    interview.status = "submitted"
    interview.submitted_at = datetime.now(timezone.utc)
    interview.processing_status = "pending"
    db.commit()

    background_tasks.add_task(_run_evaluation_pipeline, interview_id=interview.id)
    background_tasks.add_task(_send_submission_confirmation, interview_id=interview.id)

    return {"status": "submitted"}


async def _send_submission_confirmation(interview_id: UUID):
    """Email the candidate a 'we received your interview' confirmation."""
    from app.database import SessionLocal
    from app.services.emailer import send_submission_confirmation

    db = SessionLocal()
    try:
        interview = db.query(Interview).filter(Interview.id == interview_id).first()
        if not interview or not interview.candidate_id:
            return
        candidate = db.query(Candidate).filter(Candidate.id == interview.candidate_id).first()
        if not candidate or not candidate.email:
            return
        job = db.query(Job).filter(Job.id == interview.job_id).first()
        await send_submission_confirmation(
            candidate.email, candidate.full_name, job.title if job else "",
        )
    finally:
        db.close()


async def _run_evaluation_pipeline(interview_id: UUID):
    from app.database import SessionLocal
    from app.services.transcriber import transcribe_video
    from app.services.evaluator import evaluate_response
    from app.services.aggregator import aggregate_scores, generate_summary
    from app.models.evaluation import Evaluation

    db = SessionLocal()
    try:
        interview = db.query(Interview).filter(Interview.id == interview_id).first()
        if not interview:
            return

        questions = db.query(Question).filter(Question.interview_id == interview_id).order_by(Question.order).all()
        job = db.query(Job).filter(Job.id == interview.job_id).first()
        candidate = db.query(Candidate).filter(Candidate.id == interview.candidate_id).first() if interview.candidate_id else None
        evaluations_data = []

        for question in questions:
            response = db.query(Response).filter(Response.question_id == question.id).first()
            if not response:
                continue

            # Transcribe video if available
            transcript = response.transcript
            if not transcript and response.video_url:
                try:
                    transcript = await transcribe_video(response.video_url)
                    response.transcript = transcript
                    db.commit()
                except Exception:
                    transcript = response.text_answer or ""

            answer_text = transcript or response.text_answer or ""
            if not answer_text:
                continue

            # Evaluate this response
            try:
                eval_result = await evaluate_response(
                    question_text=question.text,
                    expected_signals=question.expected_signals or [],
                    answer=answer_text,
                    question_type=question.type,
                    job_description=job.description if job else "",
                    required_skills=job.required_skills or [] if job else [],
                    parsed_resume=candidate.parsed_resume if candidate else None,
                )
                response.relevance_score = str(eval_result.get("relevance", 0))
                response.clarity_score = str(eval_result.get("clarity", 0))
                response.depth_score = str(eval_result.get("depth", 0))
                response.evidence = eval_result.get("evidence", "")
                response.justification = eval_result.get("justification", "")
                db.commit()
                evaluations_data.append({"question": question, "eval": eval_result})
            except Exception:
                continue

        # Aggregate scores using this job's configured weights (falls back to
        # the global defaults when the job row predates the weights feature).
        job_weights = (
            (job.weight_technical, job.weight_communication, job.weight_experience)
            if job is not None
            else None
        )
        scores = aggregate_scores(evaluations_data, weights=job_weights)
        summary_data = generate_summary(evaluations_data, scores)

        # Build per-question breakdown
        breakdown = {}
        for item in evaluations_data:
            q = item["question"]
            e = item["eval"]
            breakdown[str(q.id)] = {
                "question": q.text,
                "type": q.type,
                "relevance": e.get("relevance"),
                "clarity": e.get("clarity"),
                "depth": e.get("depth"),
                "justification": e.get("justification"),
            }

        evaluation = db.query(Evaluation).filter(Evaluation.interview_id == interview_id).first()
        if evaluation:
            evaluation.technical_score = scores["technical_score"]
            evaluation.communication_score = scores["communication_score"]
            evaluation.experience_score = scores["experience_score"]
            evaluation.overall_score = scores["overall_score"]
            evaluation.summary = summary_data["summary"]
            evaluation.strengths = summary_data["strengths"]
            evaluation.weaknesses = summary_data["weaknesses"]
            evaluation.per_question_breakdown = breakdown
        else:
            evaluation = Evaluation(
                interview_id=interview_id,
                technical_score=scores["technical_score"],
                communication_score=scores["communication_score"],
                experience_score=scores["experience_score"],
                overall_score=scores["overall_score"],
                summary=summary_data["summary"],
                strengths=summary_data["strengths"],
                weaknesses=summary_data["weaknesses"],
                per_question_breakdown=breakdown,
            )
            db.add(evaluation)

        interview.processing_status = "done"
        db.commit()

        # Email the recruiter that scores are ready. Their email lives in the
        # Supabase auth schema, not in profiles, so we go through the admin API.
        try:
            from app.services.supabase_admin import get_user_email
            from app.services.emailer import send_results_ready
            from app.config import settings as _settings
            if job and job.recruiter_id:
                recruiter_email = await get_user_email(str(job.recruiter_id))
                if recruiter_email:
                    await send_results_ready(
                        to=recruiter_email,
                        candidate_name=candidate.full_name if candidate else "",
                        job_title=job.title if job else "",
                        results_link=f"{_settings.FRONTEND_URL}/jobs/{job.id}/results",
                    )
        except Exception:
            import traceback
            traceback.print_exc()

    except Exception:
        db = SessionLocal()
        try:
            interview = db.query(Interview).filter(Interview.id == interview_id).first()
            if interview:
                interview.processing_status = "failed"
                db.commit()
        finally:
            db.close()
    finally:
        db.close()
