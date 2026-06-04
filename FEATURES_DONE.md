# HRing — Features Done

> Read this with `TODO.md` and `CLAUDE.md` at the start of any session. This file = what already works. `TODO.md` = what's left.
> Last verified: 2026-06-03 (against `main` @ commit 673aeed).

HRing is an AI interviewing platform: recruiters post jobs → invite candidates by link → AI generates tailored questions, transcribes video answers, evaluates them, and produces ranked scorecards. Stack: React 19 + Vite + TS frontend, FastAPI (Python 3.11) backend, Supabase (auth + Postgres), MinIO/R2 storage.

## End-to-End Flows That Work

### Candidate interview flow (`frontend/src/pages/CandidateInterviewPage.tsx`)
Full state machine, all screens wired to the backend:
- **init** → loads interview by token, routes by state
- **expired** / **already-submitted** → guard screens
- **consent** → name, email, privacy checkbox → `POST /interview/{token}/start` (creates Candidate)
- **system-check** → camera/mic test via `getUserMedia`, 5s preview, can skip to text-only
- **resume-upload** → drag-drop PDF/DOCX, ≤5MB, validated → `POST /interview/{token}/resume`
- **question-loading** → polls `GET /interview/{token}/questions` every 3s while the background task generates them
- **recording** → per-question; video via MediaRecorder (webm/vp9) with preview + timer, OR text fallback; can switch modes mid-interview → `POST .../responses/{qid}/video` or `/text`
- **submitted** → confirmation; final `POST /interview/{token}/submit` kicks off the evaluation pipeline
- **error** → fallback screen

### AI pipeline (background tasks in `ai-service/app/routers/interviews.py`)
1. **Resume parse** — `services/resume_parser.py`: extracts PDF/DOCX text → Claude Haiku (tool use) → structured resume. Groq llama-3.3-70b fallback. Stored on Candidate. **OCR fallback** — image-only/scanned PDFs (pdfplumber yields <100 chars) are rasterized with `pdf2image` (poppler) and read via `pytesseract`, so scans parse instead of dead-ending into generic questions.
2. **Question generation** — `services/question_generator.py`: Claude Sonnet 4.6 generates 5–7 tailored questions (technical/behavioral/situational). **Resume-grounded** — references the candidate's real employers, roles, skills; matches depth to seniority. Static `FALLBACK_QUESTIONS` set if generation fails.
3. **Transcription** — `services/transcriber.py`: downloads video from MinIO → Groq hosted Whisper (`whisper-large-v3-turbo`, free, OpenAI-compatible API) when `GROQ_API_KEY` is set, else falls back to OpenAI Whisper-1 → transcript saved on Response. Cloud-based (no local torch/ffmpeg) so it runs on the Render free tier.
4. **Evaluation** — `services/evaluator.py`: Claude Sonnet 4.6 scores each answer on relevance/clarity/depth (0–10) with evidence quote + justification. **Contextual** — uses resume + job description + expected signals; judges depth relative to seniority.
5. **Aggregation** — `services/aggregator.py`: pure-Python (no LLM). technical = avg depth of technical Qs, communication = avg clarity, experience = avg relevance of behavioral Qs. Overall = 0.4·tech + 0.3·comm + 0.3·exp (weights in `app/scoring/config.py`).
6. **Heuristic summary** — `generate_summary()`: 1-sentence assessment + up to 3 strengths (depth ≥ 7.5 with evidence) + up to 2 weaknesses (relevance < 5). No LLM call.

### Recruiter flows (all pages wired to backend)
- **DashboardPage** — recent jobs, candidate count, active-job count
- **JobsPage** — create/list/filter jobs (status + title search)
- **JobDetailPage** — job detail, generate unique invitation links, list candidate interviews
- **RecruiterResultsPage** — candidates ranked by overall score with summaries, strengths/weaknesses, per-question breakdown
- **AdminDashboardPage** — system-wide stats + interview funnel (admin role only)

## Backend API (all registered in `app/main.py`, prefix `/api/v1`)

| Router | Endpoints | Status |
|--------|-----------|--------|
| `auth.py` | `GET /auth/me` | ✅ |
| `jobs.py` | `GET/POST /jobs`, `GET/PATCH/DELETE /jobs/{id}`, `POST /jobs/{id}/invitations`, `GET /jobs/{id}/interviews` | ✅ |
| `interviews.py` | `GET /interview/{token}`, `/start`, `/resume`, `/questions`, `/responses/{qid}/video`, `/responses/{qid}/text`, `/submit` | ✅ |
| `candidates.py` | `GET /jobs/{id}/results`, `GET /interviews/{id}/detail` | ✅ |
| `admin.py` | `GET /admin/stats` (admin only) | ✅ |

## Data Models (`app/models/`, all live, 7 tables)
`Profile`, `Job`, `Interview`, `Candidate`, `Question`, `Response`, `Evaluation` — all implemented and used. Alembic migration creates all tables; Supabase trigger auto-creates `Profile` on signup.

## Infrastructure
- **Auth** — Supabase GoTrue + JWT verification (JWKS caching for cloud ES256; HS256 fallback for self-hosted), role-based (recruiter/admin).
- **Storage** — `services/storage.py` boto3 → MinIO (S3-compatible, R2 in prod). Resumes + videos, signed URLs for recruiter access.
- **LLM abstraction** — `services/llm_client.py`: uses Groq (free, llama-3.3-70b) when `GROQ_API_KEY` set, else Anthropic Claude; converts tool-use formats across providers.
- **Docker** — `docker-compose.yml` runs frontend (5173), backend (8000), MinIO (9000/9001); passes AI keys through; runs migrations on boot; healthchecks.
- **Frontend API client** — `frontend/src/services/api.ts`: typed axios, auto-attaches Supabase JWT, redirects to `/login` on 401.
- **Email (transactional)** — `services/emailer.py` sends via Gmail SMTP (`aiosmtplib`, STARTTLS). Gracefully disabled (logs-and-skips) when `SMTP_USER`/`SMTP_PASSWORD` are unset. Currently wired: a **submission-confirmation** email to the candidate, fired as a background task from `POST /interview/{token}/submit`.

## Notable Recent Work
- `00cf48e` — heuristic candidate summary + resume-grounded question generation
- `32fc3b4` — contextual answer evaluation (resume + job context)
- `2ad904f` — pass `GROQ_API_KEY` to Docker; fixed score display (0–10 scale)
- `9beda1a` — Groq as free AI-provider fallback
