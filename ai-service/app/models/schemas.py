from pydantic import BaseModel, Field
from typing import Optional


# ── Requests ──────────────────────────────────────────────────────────────────

class ParseResumeRequest(BaseModel):
    text: str = Field(..., description="Raw resume text content")


class AnalyzeJobRequest(BaseModel):
    description: str = Field(..., description="Job description text")


class GenerateQuestionsRequest(BaseModel):
    job_id: str = Field(..., description="Job opening ID")
    resume_data: "ParsedResume" = Field(..., description="Parsed resume from parse-resume endpoint")
    num_questions: int = Field(default=5, ge=1, le=20)


class EvaluateResponseRequest(BaseModel):
    question: str = Field(..., description="The interview question that was asked")
    answer: str = Field(..., description="The candidate's answer")
    job_context: str = Field(..., description="Job title or description for context")


# ── Response models ───────────────────────────────────────────────────────────

class WorkExperience(BaseModel):
    company: str
    title: str
    duration: str
    highlights: list[str]


class Education(BaseModel):
    institution: str
    degree: str
    field: str
    year: Optional[int] = None


class ParsedResume(BaseModel):
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    summary: str
    skills: list[str]
    experience: list[WorkExperience]
    education: list[Education]
    years_of_experience: float


class JobAnalysis(BaseModel):
    required_skills: list[str]
    nice_to_have_skills: list[str]
    seniority_level: str
    key_responsibilities: list[str]
    suggested_question_topics: list[str]


class InterviewQuestion(BaseModel):
    id: str
    question: str
    topic: str
    difficulty: str  # easy | medium | hard
    expected_answer_hints: list[str]


class QuestionSet(BaseModel):
    job_id: str
    questions: list[InterviewQuestion]
    total_estimated_minutes: int


class ScoreDimension(BaseModel):
    score: float = Field(..., ge=0.0, le=10.0)
    rationale: str


class ResponseEvaluation(BaseModel):
    technical_score: ScoreDimension
    communication_score: ScoreDimension
    soft_skills_score: ScoreDimension
    overall_score: float = Field(..., ge=0.0, le=10.0)
    feedback: str
    strengths: list[str]
    areas_for_improvement: list[str]


# Resolve forward reference
GenerateQuestionsRequest.model_rebuild()
