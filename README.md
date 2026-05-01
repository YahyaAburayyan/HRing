# HRing — AI Interviewing System

HRing is an async AI-powered interviewing platform. Recruiters post jobs and generate candidate invite links; candidates record video answers; Claude evaluates responses and ranks candidates automatically.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS v4, React Router v7, TanStack Query, Zustand |
| Auth | Supabase (GoTrue) — JWT issued by Supabase, verified by FastAPI |
| Backend API | Python 3.11, FastAPI, SQLAlchemy 2.0, Alembic, python-jose |
| AI | Anthropic Claude Sonnet (questions + evaluation), Claude Haiku (resume parsing), OpenAI Whisper (transcription) |
| Database | PostgreSQL via Supabase |
| Storage | MinIO (local) / Cloudflare R2 (production) — S3-compatible |

## Quick Start

### Prerequisites
- Docker + Docker Compose
- [Supabase CLI](https://supabase.com/docs/guides/cli)
- `.env` file (copy from `.env.example`)

### First Run
```bash
# 1. Start local Supabase (auth + Postgres)
supabase start

# 2. Note the output: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_JWT_SECRET
#    Copy them into .env

# 3. Start app services
docker compose up --build

# 4. Apply database migrations
docker compose exec backend alembic upgrade head

# 5. Apply Supabase auth trigger
supabase db push

# 6. Seed test accounts
docker compose exec backend python seed.py

# 7. Create MinIO bucket 'hring' at http://localhost:9001
#    Login: minioadmin / minioadmin → create bucket named 'hring'
```

App is now at **http://localhost:5173**

### Local Development (without Docker)
```bash
# Frontend (port 5173)
cd frontend && npm install && npm run dev

# Backend (port 8000) — run after supabase start
cd ai-service && pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Project Structure

```
HRing/
├── frontend/               # React 19 + TypeScript SPA
│   └── src/
│       ├── pages/          # Route pages (all .tsx)
│       ├── services/api.ts # Axios client + typed API helpers
│       ├── stores/         # Zustand auth store
│       ├── context/        # AuthContext (Supabase session)
│       └── lib/            # supabase.ts, utils.ts
├── ai-service/             # FastAPI unified backend
│   ├── app/
│   │   ├── models/         # SQLAlchemy models (7 tables)
│   │   ├── schemas/        # Pydantic request/response schemas
│   │   ├── routers/        # auth, jobs, interviews, candidates, admin
│   │   ├── services/       # storage, resume_parser, question_generator,
│   │   │                   # evaluator, transcriber, aggregator
│   │   └── scoring/        # Weight constants (tech 40%, comm 30%, exp 30%)
│   ├── alembic/            # Database migrations
│   └── seed.py             # Creates test recruiter + admin via Supabase API
├── supabase/
│   └── migrations/         # Profile trigger SQL
└── docker-compose.yml      # supabase-db, supabase-auth, backend, frontend, minio
```

## Candidate Interview Flow

1. Recruiter generates invite link for a job → shares with candidate
2. Candidate opens `/interview/:token`:
   - **Consent** — provides name, email, accepts privacy consent
   - **System check** — tests camera/microphone (5s preview)
   - **Resume upload** — PDF or DOCX (max 5 MB)
   - **AI prepares questions** — Claude Haiku parses resume, Claude Sonnet generates 5-7 tailored questions (~30-60s)
   - **Video recording** — records answer per question via MediaRecorder; text fallback if camera denied
   - **Submit** — background pipeline runs: Whisper transcription → Claude evaluation → score aggregation
3. Recruiter views `/jobs/:id/results` — ranked candidates with overall/technical/communication/experience scores, AI summary, strengths/weaknesses, per-question breakdown

## Scoring

| Dimension | Weight | Source |
|-----------|--------|--------|
| Technical | 40% | Depth scores on technical questions |
| Communication | 30% | Clarity scores across all questions |
| Experience | 30% | Relevance scores on behavioral questions |

Overall score = `0.4×technical + 0.3×communication + 0.3×experience`

## Environment Variables

| Variable | Used by | Description |
|----------|---------|-------------|
| `SUPABASE_JWT_SECRET` | backend | Verify Supabase JWTs |
| `SUPABASE_SERVICE_ROLE_KEY` | seed.py | Create users via admin API |
| `VITE_SUPABASE_URL` | frontend | Supabase Auth URL |
| `VITE_SUPABASE_ANON_KEY` | frontend | Supabase public key |
| `ANTHROPIC_API_KEY` | backend | Claude API (questions + eval) |
| `OPENAI_API_KEY` | backend | Whisper transcription |
| `R2_ENDPOINT_URL` | backend | MinIO endpoint (`http://localhost:9000`) |
| `R2_ACCESS_KEY_ID` | backend | MinIO access key |
| `R2_SECRET_ACCESS_KEY` | backend | MinIO secret |
| `R2_BUCKET` | backend | Bucket name (`hring`) |
