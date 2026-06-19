from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.dependencies import get_db, require_admin
from app.models.profile import Profile
from app.models.job import Job
from app.models.interview import Interview
from app.models.evaluation import Evaluation
from app.schemas.evaluation import AdminStats, FunnelStage

router = APIRouter(prefix="/admin", tags=["Admin"])


def _pct(numerator: int, denominator: int) -> float:
    if denominator <= 0:
        return 0.0
    return round(100.0 * numerator / denominator, 1)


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

    # Funnel: invited (any interview row) → started (consent_accepted_at set) →
    # submitted → evaluated. We compute % of the *invited* baseline at each
    # step so drop-offs jump out at a glance.
    total_started = (
        db.query(func.count(Interview.id))
        .filter(Interview.consent_accepted_at.isnot(None))
        .scalar()
        or 0
    )
    funnel = [
        FunnelStage(name="Invited", count=total_interviews, pct_of_invited=100.0 if total_interviews else 0.0),
        FunnelStage(name="Started", count=total_started, pct_of_invited=_pct(total_started, total_interviews)),
        FunnelStage(name="Submitted", count=total_submitted, pct_of_invited=_pct(total_submitted, total_interviews)),
        FunnelStage(name="Evaluated", count=total_evaluated, pct_of_invited=_pct(total_evaluated, total_interviews)),
    ]

    return AdminStats(
        total_recruiters=total_recruiters,
        total_jobs=total_jobs,
        total_jobs_active=total_jobs_active,
        total_jobs_closed=total_jobs_closed,
        total_interviews=total_interviews,
        total_interviews_submitted=total_submitted,
        total_interviews_evaluated=total_evaluated,
        average_overall_score=round(float(avg_score), 2) if avg_score else None,
        funnel=funnel,
    )
