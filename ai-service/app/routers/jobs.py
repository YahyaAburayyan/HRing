import secrets
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from uuid import UUID
from app.dependencies import get_db, get_current_user
from app.rate_limit import limiter
from app.models.job import Job
from app.models.job_question import JobQuestion
from app.models.interview import Interview
from app.schemas.job import (
    JobCreate,
    JobUpdate,
    JobRead,
    InvitationCreate,
    InvitationRead,
    BulkInvitationRequest,
    BulkInvitationResponse,
)
from app.schemas.job_question import JobQuestionCreate, JobQuestionRead
from app.schemas.interview import InterviewRead
from app.config import settings

router = APIRouter(prefix="/jobs", tags=["Jobs"])


def _job_or_404(job_id: UUID, current_user, db: Session) -> Job:
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if str(job.recruiter_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not your job")
    return job


@router.get("", response_model=list[JobRead])
def list_jobs(
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
    status: list[str] | None = Query(default=None, description="Filter by status (repeat to OR)"),
    skill: list[str] | None = Query(default=None, description="Filter by required skill (any match)"),
    min_salary: int | None = Query(default=None, ge=0),
    max_salary: int | None = Query(default=None, ge=0),
    q: str | None = Query(default=None, description="Title substring search"),
):
    query = db.query(Job).filter(Job.recruiter_id == current_user.id)

    if status:
        query = query.filter(Job.status.in_(status))
    if q:
        query = query.filter(Job.title.ilike(f"%{q}%"))
    if skill:
        # Match any of the requested skills — case-insensitive overlap with the
        # ARRAY(String) column. Each clause becomes "skill = ANY(required_skills)"
        # via Postgres array ops.
        query = query.filter(or_(*[Job.required_skills.any(s) for s in skill]))
    if min_salary is not None:
        # A job qualifies if its top-of-band is >= the requested floor (or band is unset).
        query = query.filter(or_(Job.salary_max.is_(None), Job.salary_max >= min_salary))
    if max_salary is not None:
        query = query.filter(or_(Job.salary_min.is_(None), Job.salary_min <= max_salary))

    jobs = query.order_by(Job.created_at.desc()).all()
    result = []
    for job in jobs:
        count = db.query(func.count(Interview.id)).filter(
            Interview.job_id == job.id,
            Interview.candidate_id.isnot(None),
        ).scalar()
        job_data = JobRead.model_validate(job)
        job_data.candidate_count = count or 0
        result.append(job_data)
    return result


@router.post("", response_model=JobRead, status_code=201)
def create_job(
    body: JobCreate,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = Job(
        recruiter_id=current_user.id,
        title=body.title,
        description=body.description,
        required_skills=body.required_skills,
        deadline=body.deadline,
        salary_min=body.salary_min,
        salary_max=body.salary_max,
        status=body.status,
        weight_technical=body.weight_technical,
        weight_communication=body.weight_communication,
        weight_experience=body.weight_experience,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    job_data = JobRead.model_validate(job)
    job_data.candidate_count = 0
    return job_data


@router.get("/{job_id}", response_model=JobRead)
def get_job(
    job_id: UUID,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = _job_or_404(job_id, current_user, db)
    count = db.query(func.count(Interview.id)).filter(
        Interview.job_id == job.id,
        Interview.candidate_id.isnot(None),
    ).scalar()
    job_data = JobRead.model_validate(job)
    job_data.candidate_count = count or 0
    return job_data


@router.patch("/{job_id}", response_model=JobRead)
def update_job(
    job_id: UUID,
    body: JobUpdate,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = _job_or_404(job_id, current_user, db)
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(job, field, value)
    db.commit()
    db.refresh(job)
    count = db.query(func.count(Interview.id)).filter(
        Interview.job_id == job.id,
        Interview.candidate_id.isnot(None),
    ).scalar()
    job_data = JobRead.model_validate(job)
    job_data.candidate_count = count or 0
    return job_data


@router.delete("/{job_id}", status_code=204)
def delete_job(
    job_id: UUID,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = _job_or_404(job_id, current_user, db)
    job.status = "closed"
    db.commit()


@router.post("/{job_id}/invitations", response_model=InvitationRead, status_code=201)
@limiter.limit("30/minute")
async def create_invitation(
    request: Request,
    job_id: UUID,
    background_tasks: BackgroundTasks,
    body: InvitationCreate | None = None,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = _job_or_404(job_id, current_user, db)
    token = secrets.token_urlsafe(32)
    interview = Interview(
        job_id=job.id,
        invitation_token=token,
        status="not_started",
        processing_status="pending",
    )
    db.add(interview)
    db.commit()
    db.refresh(interview)
    url = f"{settings.FRONTEND_URL}/interview/{token}"

    # Send the invite email in the background so a slow/blocked SMTP server can't
    # hang the request — the link is the deliverable, the email is a convenience.
    # `emailed` here means "queued", not "delivered".
    emailed = False
    if body and body.candidate_email:
        from app.services.emailer import send_invitation
        background_tasks.add_task(
            send_invitation,
            to=body.candidate_email,
            candidate_name=body.candidate_name,
            job_title=job.title,
            link=url,
        )
        emailed = True

    return InvitationRead(token=token, url=url, interview_id=interview.id, emailed=emailed)


@router.post("/{job_id}/invitations/batch", response_model=BulkInvitationResponse, status_code=201)
@limiter.limit("10/minute")
def create_invitations_batch(
    request: Request,
    job_id: UUID,
    body: BulkInvitationRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Mint N invitation links at once — useful when seeding a cohort."""
    job = _job_or_404(job_id, current_user, db)
    invitations: list[InvitationRead] = []
    for _ in range(body.count):
        token = secrets.token_urlsafe(32)
        interview = Interview(
            job_id=job.id,
            invitation_token=token,
            status="not_started",
            processing_status="pending",
        )
        db.add(interview)
        db.flush()
        invitations.append(
            InvitationRead(
                token=token,
                url=f"{settings.FRONTEND_URL}/interview/{token}",
                interview_id=interview.id,
            )
        )
    db.commit()
    return BulkInvitationResponse(invitations=invitations)


@router.post("/{job_id}/interviews/{interview_id}/restart", response_model=InvitationRead)
def restart_interview(
    job_id: UUID,
    interview_id: UUID,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Reset an expired or failed interview so the candidate can retry.

    We mint a *fresh* invitation_token rather than rehydrating the old one — the
    old link may have been shared or stored in email and shouldn't keep working
    after a restart. Existing responses + questions are wiped so the next
    attempt is a clean run.
    """
    _job_or_404(job_id, current_user, db)
    interview = db.query(Interview).filter(
        Interview.id == interview_id,
        Interview.job_id == job_id,
    ).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    if interview.status not in ("expired", "failed", "submitted"):
        raise HTTPException(
            status_code=400,
            detail="Only expired, failed, or submitted interviews can be restarted",
        )

    from app.models.question import Question
    from app.models.response import Response as _Resp
    # Wipe responses + questions; keep candidate + parsed_resume for continuity
    q_ids = [q.id for q in db.query(Question).filter(Question.interview_id == interview.id).all()]
    if q_ids:
        db.query(_Resp).filter(_Resp.question_id.in_(q_ids)).delete(synchronize_session=False)
    db.query(Question).filter(Question.interview_id == interview.id).delete(synchronize_session=False)

    interview.invitation_token = secrets.token_urlsafe(32)
    interview.status = "not_started"
    interview.processing_status = "pending"
    interview.consent_accepted_at = None
    interview.started_at = None
    interview.submitted_at = None
    interview.candidate_id = None  # candidate re-registers via /start
    db.commit()
    db.refresh(interview)

    url = f"{settings.FRONTEND_URL}/interview/{interview.invitation_token}"
    return InvitationRead(token=interview.invitation_token, url=url, interview_id=interview.id, emailed=False)


@router.get("/{job_id}/interviews", response_model=list[InterviewRead])
def list_interviews(
    job_id: UUID,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _job_or_404(job_id, current_user, db)
    interviews = (
        db.query(Interview)
        .filter(Interview.job_id == job_id)
        .order_by(Interview.submitted_at.desc().nullslast())
        .all()
    )
    return interviews


@router.get("/{job_id}/questions", response_model=list[JobQuestionRead])
def list_job_questions(
    job_id: UUID,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _job_or_404(job_id, current_user, db)
    return db.query(JobQuestion).filter(JobQuestion.job_id == job_id).order_by(JobQuestion.order).all()


@router.post("/{job_id}/questions", response_model=JobQuestionRead, status_code=201)
def add_job_question(
    job_id: UUID,
    body: JobQuestionCreate,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _job_or_404(job_id, current_user, db)
    max_order = db.query(func.max(JobQuestion.order)).filter(JobQuestion.job_id == job_id).scalar() or 0
    question = JobQuestion(
        job_id=job_id,
        text=body.text,
        type=body.type,
        order=max_order + 1,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@router.delete("/{job_id}/questions/{question_id}", status_code=204)
def delete_job_question(
    job_id: UUID,
    question_id: UUID,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _job_or_404(job_id, current_user, db)
    question = db.query(JobQuestion).filter(
        JobQuestion.id == question_id,
        JobQuestion.job_id == job_id,
    ).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    db.delete(question)
    db.commit()
