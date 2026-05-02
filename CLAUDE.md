# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Project Is

HRing is an AI-powered interviewing platform. Recruiters create job openings and invite candidates via unique links; the AI service generates tailored interview questions (Claude Sonnet), transcribes video responses (OpenAI Whisper), evaluates answers (Claude Sonnet), and produces ranked candidate scorecards. Auth is handled by Supabase (GoTrue). Storage uses MinIO locally (Cloudflare R2 in production).

## Development Commands

### Start Everything (Recommended)
```bash
docker compose up --build
```
Services: frontend (5173), FastAPI backend (8000), MinIO (9000/9001).
Supabase runs on the cloud — no local Supabase needed.

### First-Time Setup (new teammate)
1. Get `.env` from a teammate (never committed — contains secrets)
2. Run `docker compose up --build`
3. Create MinIO bucket (one-time):
   ```bash
   docker exec hring-minio sh -c "mc alias set local http://localhost:9000 minioadmin minioadmin && mc mb local/hring"
   ```
4. Register at http://localhost:5173/register

The database tables and profile trigger already exist in Supabase cloud — no migrations needed.

### Local Development (Outside Docker)
```bash
# Frontend
cd frontend && npm run dev       # Vite HMR, port 5173

# FastAPI backend
cd ai-service && uvicorn app.main:app --reload --port 8000
```

### Linting & Formatting
```bash
# Frontend
cd frontend && npm run lint      # ESLint
cd frontend && npm run build     # tsc -b && vite build (catches TS errors)

# AI service / backend
cd ai-service && ruff check .    # Python linting
```

### Database CLI
```bash
supabase studio                                      # Studio UI at :54323
cd ai-service && alembic revision --autogenerate -m "name"
cd ai-service && alembic upgrade head
```

## Architecture

### Two Services (Node.js backend was deleted in Phase 5)

**`/frontend`** — React 19 + Vite 8 SPA, **TypeScript** (all `.tsx`/`.ts`). Tailwind v4 via `@tailwindcss/vite` (no `tailwind.config.js`). React Router v7. TanStack Query for server state. Zustand for auth store (`src/stores/authStore.ts`). Supabase JS SDK for auth. Axios client in `src/services/api.ts` reads Supabase session token and attaches it as `Authorization: Bearer`. Vite proxies `/api/*` → `http://localhost:8000`.

**`/ai-service`** — Python 3.11 + FastAPI. This is the **unified backend** (replaced the old Node.js service). SQLAlchemy 2.0 + Alembic for Postgres. Auth via `python-jose` verifying Supabase JWTs (HS256, audience="authenticated"). All AI calls are real (Claude Sonnet for questions + evaluation, Claude Haiku for resume parsing, OpenAI Whisper for transcription). boto3 connects to MinIO (S3-compatible, same API as Cloudflare R2).

### Data Layer

- **PostgreSQL** via Supabase (port 54322 locally) — all structured data via SQLAlchemy models in `app/models/`. 7 tables: `profiles`, `jobs`, `candidates`, `interviews`, `questions`, `responses`, `evaluations`. Migrations via Alembic.
- **Supabase Auth (GoTrue)** — user registration/login at port 54324. A trigger (`supabase/migrations/`) auto-creates a `profiles` row on signup. JWT secret shared between GoTrue and FastAPI.
- **MinIO** — local substitute for Cloudflare R2. Bucket: `hring`. Stores resumes (`resumes/`) and video responses (`videos/`).

### Key Data Flow
1. Recruiter creates `Job` → FastAPI stores in Postgres
2. Recruiter clicks "Generate Invite Link" → FastAPI creates `Interview` row with unique `invitation_token`
3. Candidate opens `/interview/:token` → consents + provides name/email → uploads resume
4. FastAPI background task: parse resume (Claude Haiku via tool-use) + generate 5-7 questions (Claude Sonnet) → stored in `questions` table
5. Candidate records video answers per question (MediaRecorder API) or types text fallback
6. Candidate submits → FastAPI background pipeline: Whisper transcription → Claude Sonnet evaluation per answer → `aggregator.py` computes weighted scores → `evaluations` row created, `processing_status = "done"`
7. Recruiter visits `/jobs/:id/results` → ranked candidates with scores, strengths/weaknesses, per-question breakdown

### Frontend Routes
| Path | Page | Auth |
|------|------|------|
| `/` | LandingPage | public |
| `/login` | LoginPage | public |
| `/register` | RegisterPage | public |
| `/dashboard` | DashboardPage | recruiter |
| `/jobs` | JobsPage | recruiter |
| `/jobs/:id` | JobDetailPage | recruiter |
| `/jobs/:id/results` | RecruiterResultsPage | recruiter |
| `/interview/:token` | CandidateInterviewPage | public (token-based) |
| `/admin` | AdminDashboardPage | admin role only |

### FastAPI Routes (`/api/v1/...`)
| Router | Key Endpoints |
|--------|--------------|
| `auth.py` | `GET /auth/me` |
| `jobs.py` | `GET/POST /jobs`, `GET/PATCH/DELETE /jobs/{id}`, `POST /jobs/{id}/invitations`, `GET /jobs/{id}/interviews` |
| `interviews.py` | `GET /interview/{token}`, `POST /interview/{token}/start`, `POST /interview/{token}/resume`, `GET /interview/{token}/questions`, `POST /interview/{token}/responses/{qid}/video`, `POST /interview/{token}/responses/{qid}/text`, `POST /interview/{token}/submit` |
| `candidates.py` | `GET /jobs/{id}/results`, `GET /interviews/{id}/detail` |
| `admin.py` | `GET /admin/stats` (admin role only) |

## Environment

Copy `.env.example` to `.env`. Key variables:
- `SUPABASE_JWT_SECRET` — from `supabase start` output
- `SUPABASE_ANON_KEY` — used by frontend (`VITE_SUPABASE_ANON_KEY`)
- `SUPABASE_SERVICE_ROLE_KEY` — used by seed.py
- `ANTHROPIC_API_KEY` — real Claude calls (Sonnet + Haiku)
- `OPENAI_API_KEY` — Whisper transcription
- MinIO: `R2_ENDPOINT_URL=http://localhost:9000`, `R2_ACCESS_KEY_ID=minioadmin`, `R2_SECRET_ACCESS_KEY=minioadmin`, `R2_BUCKET=hring`

## Conventions

- **Frontend**: TypeScript everywhere (`.tsx`/`.ts`), no `.jsx` or `.js` source files. TanStack Query replaces `useEffect+setState` for server data. Supabase SDK for auth — not localStorage JWT. `useAuth()` from `AuthContext.tsx` returns `{ user, profile, isLoading, logout }`.
- **Backend**: Python snake_case throughout. SQLAlchemy models in `app/models/`, Pydantic schemas in `app/schemas/`, business logic in `app/services/`. All routers registered with prefix `/api/v1` in `app/main.py`.
- Tailwind v4: no `tailwind.config.js` — configured via `@tailwindcss/vite` plugin.
- Scoring weights: technical 0.4, communication 0.3, experience 0.3 — see `app/scoring/config.py`.
- **Do not** reference Prisma, MongoDB, Redis, or the old Node.js backend — they have been removed.
