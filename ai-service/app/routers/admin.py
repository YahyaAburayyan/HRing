from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.dependencies import get_db, require_admin
from app.models.profile import Profile
from app.models.job import Job
from app.models.interview import Interview
from app.models.evaluation import Evaluation
from app.schemas.evaluation import AdminStats

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/stats", response_model=AdminStats)
def get_stats(db: Session = Depends(get_db), _=Depends(require_admin)):
    total_recruiters = db.query(func.count(Profile.id)).filter(Profile.role == "recruiter").scalar() or 0
    total_jobs = db.query(func.count(Job.id)).scalar() or 0
    total_jobs_active = db.query(func.count(Job.id)).filter(Job.status == "active").scalar() or 0
    total_jobs_closed = db.query(func.count(Job.id)).filter(Job.status == "closed").scalar() or 0
    total_interviews = db.query(func.count(Interview.id)).scalar() or 0
    total_submitted = (
        db.query(func.count(Interview.id)).filter(Interview.status == "submitted").scalar() or 0
    )
    total_evaluated = (
        db.query(func.count(Evaluation.id)).scalar() or 0
    )
    avg_score = db.query(func.avg(Evaluation.overall_score)).scalar()

    return AdminStats(
        total_recruiters=total_recruiters,
        total_jobs=total_jobs,
        total_jobs_active=total_jobs_active,
        total_jobs_closed=total_jobs_closed,
        total_interviews=total_interviews,
        total_interviews_submitted=total_submitted,
        total_interviews_evaluated=total_evaluated,
        average_overall_score=round(float(avg_score), 2) if avg_score else None,
    )
