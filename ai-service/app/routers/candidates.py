from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID
from app.dependencies import get_db, get_current_user
from app.models.job import Job
from app.models.interview import Interview
from app.models.candidate import Candidate
from app.models.question import Question
from app.models.response import Response
from app.models.evaluation import Evaluation
from app.schemas.evaluation import CandidateResult
from app.services.storage import generate_signed_url

router = APIRouter(tags=["Candidates"])


@router.get("/jobs/{job_id}/results", response_model=list[CandidateResult])
def get_job_results(
    job_id: UUID,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if str(job.recruiter_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not your job")

    interviews = (
        db.query(Interview)
        .filter(Interview.job_id == job_id, Interview.candidate_id.isnot(None))
        .all()
    )

    results = []
    for interview in interviews:
        candidate = db.query(Candidate).filter(Candidate.id == interview.candidate_id).first()
        evaluation = db.query(Evaluation).filter(Evaluation.interview_id == interview.id).first()

        results.append(
            CandidateResult(
                interview_id=interview.id,
                candidate_id=interview.candidate_id,
                candidate_full_name=candidate.full_name if candidate else None,
                candidate_email=candidate.email if candidate else None,
                resume_url=generate_signed_url(candidate.resume_url) if candidate and candidate.resume_url else None,
                processing_status=interview.processing_status,
                submitted_at=interview.submitted_at,
                overall_score=evaluation.overall_score if evaluation else None,
                technical_score=evaluation.technical_score if evaluation else None,
                communication_score=evaluation.communication_score if evaluation else None,
                experience_score=evaluation.experience_score if evaluation else None,
                summary=evaluation.summary if evaluation else None,
                strengths=evaluation.strengths if evaluation else [],
                weaknesses=evaluation.weaknesses if evaluation else [],
                per_question_breakdown=evaluation.per_question_breakdown if evaluation else {},
            )
        )

    results.sort(key=lambda r: (r.overall_score or 0), reverse=True)
    return results


@router.get("/interviews/{interview_id}/detail")
def get_interview_detail(
    interview_id: UUID,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    interview = db.query(Interview).filter(Interview.id == interview_id).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    job = db.query(Job).filter(Job.id == interview.job_id).first()
    if not job or str(job.recruiter_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")

    candidate = db.query(Candidate).filter(Candidate.id == interview.candidate_id).first()
    evaluation = db.query(Evaluation).filter(Evaluation.interview_id == interview_id).first()
    questions = (
        db.query(Question)
        .filter(Question.interview_id == interview_id)
        .order_by(Question.order)
        .all()
    )

    questions_with_responses = []
    for q in questions:
        resp = db.query(Response).filter(Response.question_id == q.id).first()
        questions_with_responses.append({
            "id": str(q.id),
            "order": q.order,
            "text": q.text,
            "type": q.type,
            "expected_signals": q.expected_signals,
            "response": {
                "video_url": generate_signed_url(resp.video_url) if resp and resp.video_url else None,
                "transcript": resp.transcript if resp else None,
                "text_answer": resp.text_answer if resp else None,
                "relevance_score": resp.relevance_score if resp else None,
                "clarity_score": resp.clarity_score if resp else None,
                "depth_score": resp.depth_score if resp else None,
                "justification": resp.justification if resp else None,
            } if resp else None,
        })

    return {
        "interview_id": str(interview_id),
        "candidate": {
            "id": str(candidate.id),
            "full_name": candidate.full_name,
            "email": candidate.email,
            "resume_url": generate_signed_url(candidate.resume_url) if candidate.resume_url else None,
            "parsed_resume": (
                {k: v for k, v in candidate.parsed_resume.items() if k != "_meta"}
                if isinstance(candidate.parsed_resume, dict)
                else candidate.parsed_resume
            ),
        } if candidate else None,
        "processing_status": interview.processing_status,
        "submitted_at": interview.submitted_at.isoformat() if interview.submitted_at else None,
        "evaluation": {
            "overall_score": evaluation.overall_score,
            "technical_score": evaluation.technical_score,
            "communication_score": evaluation.communication_score,
            "experience_score": evaluation.experience_score,
            "summary": evaluation.summary,
            "strengths": evaluation.strengths,
            "weaknesses": evaluation.weaknesses,
        } if evaluation else None,
        "questions": questions_with_responses,
    }
