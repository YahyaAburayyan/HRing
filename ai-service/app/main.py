import logging
import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from starlette.responses import JSONResponse

from app.config import settings
from app.rate_limit import limiter
from app.routers import auth, jobs, interviews, admin, candidates

logger = logging.getLogger(__name__)

# Sentry is opt-in: only initialise when SENTRY_DSN is set. Keeps local dev quiet
# and avoids a hard dependency on a network reachable Sentry server.
SENTRY_DSN = os.getenv("SENTRY_DSN", "")
if SENTRY_DSN:
    try:
        import sentry_sdk
        sentry_sdk.init(
            dsn=SENTRY_DSN,
            traces_sample_rate=float(os.getenv("SENTRY_TRACES_SAMPLE_RATE", "0.1")),
            send_default_pii=False,
            environment=os.getenv("SENTRY_ENV", "production"),
        )
        logger.info("Sentry initialised")
    except Exception:
        logger.exception("Sentry init failed; continuing without it")

app = FastAPI(title="HRing API", version="2.0.0")

# Rate limiting
app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)


@app.exception_handler(RateLimitExceeded)
async def _rate_limit_handler(_request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": f"Rate limit exceeded: {exc.detail}"},
    )


# CORS. The browser's Origin header never has a trailing slash, so we strip one
# off FRONTEND_URL — a mismatch there silently blocks every request. We also
# accept any *.pages.dev origin via regex so Cloudflare Pages *preview*
# deployments (e.g. <hash>.<project>.pages.dev) work without reconfiguring.
_allowed_origins = [
    o
    for o in [
        (settings.FRONTEND_URL or "").rstrip("/"),
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
    ]
    if o
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_origin_regex=r"https://([a-z0-9-]+\.)*pages\.dev",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(jobs.router, prefix="/api/v1")
app.include_router(interviews.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(candidates.router, prefix="/api/v1")


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "hring-api"}
