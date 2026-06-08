import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from uuid import UUID
from app.dependencies import get_db, get_current_user
from app.models.job import Job
from app.models.job_question import JobQuestion
from app.models.interview import Interview
from app.schemas.job import JobCreate, JobUpdate, JobRead, InvitationRead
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
def list_jobs(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    jobs = db.query(Job).filter(Job.recruiter_id == current_user.id).order_by(Job.created_at.desc()).all()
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
        status=body.status,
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
def create_invitation(
    job_id: UUID,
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
    return InvitationRead(token=token, url=url, interview_id=interview.id)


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
