from fastapi import APIRouter
from app.models.schemas import (
    ParseResumeRequest,
    AnalyzeJobRequest,
    GenerateQuestionsRequest,
    EvaluateResponseRequest,
    ParsedResume,
    JobAnalysis,
    QuestionSet,
    ResponseEvaluation,
    WorkExperience,
    Education,
    InterviewQuestion,
    ScoreDimension,
)

router = APIRouter(prefix="/api/ai", tags=["AI"])


@router.post("/parse-resume", response_model=ParsedResume)
async def parse_resume(body: ParseResumeRequest) -> ParsedResume:
    """Parse raw resume text into structured data."""
    # TODO: replace with real Claude API call
    return ParsedResume(
        full_name="Jane Doe",
        email="jane.doe@example.com",
        phone="+1 555-0100",
        location="San Francisco, CA",
        summary=(
            "Experienced software engineer with 7+ years building scalable "
            "backend systems and leading cross-functional teams."
        ),
        skills=["Python", "Node.js", "PostgreSQL", "Docker", "Kubernetes", "REST APIs", "AWS"],
        experience=[
            WorkExperience(
                company="Acme Corp",
                title="Senior Software Engineer",
                duration="2020–2024",
                highlights=[
                    "Led migration of monolith to microservices, reducing deploy time by 40%",
                    "Mentored 4 junior engineers",
                    "Designed and built real-time notification system handling 1M events/day",
                ],
            ),
            WorkExperience(
                company="Startup Inc",
                title="Software Engineer",
                duration="2017–2020",
                highlights=[
                    "Built REST API serving 500k monthly active users",
                    "Introduced CI/CD pipeline with GitHub Actions",
                ],
            ),
        ],
        education=[
            Education(
                institution="University of California, Berkeley",
                degree="Bachelor of Science",
                field="Computer Science",
                year=2017,
            )
        ],
        years_of_experience=7.0,
    )


@router.post("/analyze-job", response_model=JobAnalysis)
async def analyze_job(body: AnalyzeJobRequest) -> JobAnalysis:
    """Extract structured requirements from a job description."""
    # TODO: replace with real Claude API call
    return JobAnalysis(
        required_skills=["Python", "REST APIs", "PostgreSQL", "Docker", "Git"],
        nice_to_have_skills=["Kubernetes", "AWS", "GraphQL", "Redis"],
        seniority_level="Senior",
        key_responsibilities=[
            "Design and implement scalable backend services",
            "Collaborate with frontend and product teams",
            "Conduct code reviews and mentor junior engineers",
            "Participate in on-call rotation",
        ],
        suggested_question_topics=[
            "System design and scalability",
            "Database optimization",
            "API design best practices",
            "Team collaboration and mentorship",
            "Debugging and incident response",
        ],
    )


@router.post("/generate-questions", response_model=QuestionSet)
async def generate_questions(body: GenerateQuestionsRequest) -> QuestionSet:
    """Generate tailored interview questions based on a job opening and resume."""
    # TODO: replace with real Claude API call
    questions = [
        InterviewQuestion(
            id="q1",
            question=(
                "Describe a time you designed a system that needed to scale to millions of users. "
                "What were the key architectural decisions you made?"
            ),
            topic="System design and scalability",
            difficulty="hard",
            expected_answer_hints=[
                "Mentions horizontal scaling or sharding",
                "Discusses caching strategy",
                "Considers trade-offs (consistency vs availability)",
            ],
        ),
        InterviewQuestion(
            id="q2",
            question="How do you approach optimizing a slow SQL query in production?",
            topic="Database optimization",
            difficulty="medium",
            expected_answer_hints=[
                "Mentions EXPLAIN/EXPLAIN ANALYZE",
                "Discusses indexing strategy",
                "Considers query rewriting or caching",
            ],
        ),
        InterviewQuestion(
            id="q3",
            question=(
                "Walk me through how you would design a RESTful API for a resource "
                "that has complex nested relationships."
            ),
            topic="API design best practices",
            difficulty="medium",
            expected_answer_hints=[
                "Discusses resource naming conventions",
                "Mentions versioning",
                "Considers pagination and filtering",
            ],
        ),
        InterviewQuestion(
            id="q4",
            question="Tell me about a time you had to give difficult feedback to a teammate.",
            topic="Team collaboration and mentorship",
            difficulty="easy",
            expected_answer_hints=[
                "Uses specific example",
                "Focuses on behavior not personality",
                "Describes outcome and learnings",
            ],
        ),
        InterviewQuestion(
            id="q5",
            question=(
                "Describe your process when you receive a production alert at 2am "
                "and the root cause isn't immediately obvious."
            ),
            topic="Debugging and incident response",
            difficulty="medium",
            expected_answer_hints=[
                "Mentions structured debugging approach",
                "Discusses communication with stakeholders",
                "Talks about post-mortem and prevention",
            ],
        ),
    ]

    return QuestionSet(
        job_id=body.job_id,
        questions=questions[: body.num_questions],
        total_estimated_minutes=body.num_questions * 6,
    )


@router.post("/evaluate-response", response_model=ResponseEvaluation)
async def evaluate_response(body: EvaluateResponseRequest) -> ResponseEvaluation:
    """Evaluate a candidate's answer to an interview question."""
    # TODO: replace with real Claude API call
    return ResponseEvaluation(
        technical_score=ScoreDimension(
            score=7.5,
            rationale=(
                "The candidate demonstrated solid understanding of core concepts "
                "and provided a relevant example, though lacked depth on trade-offs."
            ),
        ),
        communication_score=ScoreDimension(
            score=8.0,
            rationale=(
                "Answer was clearly structured, used concrete examples, "
                "and was easy to follow throughout."
            ),
        ),
        soft_skills_score=ScoreDimension(
            score=7.0,
            rationale=(
                "Showed ownership and collaborative mindset; "
                "could have elaborated more on team impact."
            ),
        ),
        overall_score=7.5,
        feedback=(
            "Strong response overall. The candidate shows practical experience and communicates "
            "clearly. To strengthen the answer, consider discussing the specific trade-offs "
            "considered and the measurable impact of the decision."
        ),
        strengths=[
            "Concrete real-world example",
            "Clear and structured explanation",
            "Demonstrated ownership of the outcome",
        ],
        areas_for_improvement=[
            "Elaborate on trade-offs and alternative approaches considered",
            "Quantify the impact with metrics where possible",
        ],
    )
