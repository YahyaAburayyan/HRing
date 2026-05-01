from fastapi import APIRouter, Depends
from app.dependencies import get_current_user
from app.schemas.profile import ProfileRead

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.get("/me", response_model=ProfileRead)
def get_me(current_user=Depends(get_current_user)):
    return current_user
