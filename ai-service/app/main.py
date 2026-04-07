from fastapi import FastAPI
from app.routers import ai_router

app = FastAPI(
    title="HRing AI Service",
    description="AI-powered resume parsing, job analysis, question generation, and response evaluation.",
    version="1.0.0",
)

# Routers
app.include_router(ai_router.router)


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok", "service": "hring-ai-service"}
