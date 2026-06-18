import json
import time
from typing import Generator, Optional
from fastapi import Depends, HTTPException, Header
from jose import jwt, JWTError
from sqlalchemy.orm import Session
import httpx
from app.database import SessionLocal
from app.config import settings

# ── JWKS cache (Supabase cloud uses ES256 with rotating public keys) ──────────

_jwks_cache: Optional[list] = None
_jwks_fetched_at: float = 0
_JWKS_TTL = 3600  # refresh public keys every hour


def _get_jwks() -> list:
    global _jwks_cache, _jwks_fetched_at
    now = time.time()
    if _jwks_cache is None or now - _jwks_fetched_at > _JWKS_TTL:
        try:
            resp = httpx.get(
                f"{settings.SUPABASE_URL}/auth/v1/.well-known/jwks.json",
                timeout=5.0,
            )
            resp.raise_for_status()
            _jwks_cache = resp.json().get("keys", [])
            _jwks_fetched_at = now
        except Exception:
            if _jwks_cache is None:
                # Network fetch failed (e.g. Docker DNS). Fall back to the
                # SUPABASE_JWKS_JSON env var if set.
                if settings.SUPABASE_JWKS_JSON:
                    try:
                        _jwks_cache = json.loads(settings.SUPABASE_JWKS_JSON).get("keys", [])
                    except Exception:
                        _jwks_cache = []
                else:
                    _jwks_cache = []
    return _jwks_cache


def _decode_token(token: str) -> dict:
    header = jwt.get_unverified_header(token)
    alg = header.get("alg", "HS256")
    kid = header.get("kid")

    # Supabase cloud signs with ES256 + a kid — look it up in JWKS
    if alg == "ES256" and kid:
        keys = _get_jwks()
        matching = [k for k in keys if k.get("kid") == kid]
        if matching:
            return jwt.decode(
                token,
                matching[0],
                algorithms=["ES256"],
                audience="authenticated",
            )

    # Self-hosted GoTrue uses HS256 with SUPABASE_JWT_SECRET
    return jwt.decode(
        token,
        settings.SUPABASE_JWT_SECRET,
        algorithms=["HS256"],
        audience="authenticated",
    )


# ── FastAPI dependencies ───────────────────────────────────────────────────────

def get_db() -> Generator:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(authorization: str = Header(), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(status_code=401, detail="Invalid or missing token")
    try:
        scheme, token = authorization.split(" ", 1)
        if scheme.lower() != "bearer":
            raise credentials_exception
        payload = _decode_token(token)
        user_id: str = payload.get("sub")
        if not user_id:
            raise credentials_exception
    except (JWTError, ValueError, Exception):
        raise credentials_exception

    from app.models.profile import Profile
    profile = db.query(Profile).filter(Profile.id == user_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile


def require_admin(current_user=Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user
