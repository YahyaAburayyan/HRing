# HRing MVP — 8-Week Execution Plan (v3 — Final)

**Team:** 3 developers (students) · **Timeline:** 8 weeks · **Goal:** Working demo with text + video AI interviews

---

## Stack (Locked)

| Layer | Choice | Why |
|---|---|---|
| **Frontend** | Vite + React + TypeScript | No Server/Client component confusion, fast dev server |
| **Styling** | Tailwind + shadcn/ui | Copy-paste components, no design work needed |
| **Frontend host** | Cloudflare Pages | Generous free tier, no sleep, pairs with R2 |
| **Backend** | FastAPI (Python 3.11+) | Best AI ecosystem, no serverless timeouts, matches spec |
| **ORM** | SQLAlchemy + Alembic | Mature, well-documented |
| **Database** | Supabase Postgres | Hosted Postgres + integrated auth |
| **Auth** | Supabase Auth | Drop-in, saves ~6 hours, password reset + email verification free |
| **File Storage** | Cloudflare R2 | 10 GB free, no egress fees — critical for video |
| **LLM** | Anthropic Claude API | Sonnet for evaluation, Haiku for parsing |
| **Speech-to-Text** | OpenAI Whisper API | $0.006/min, ~95% accuracy, easy SDK |
| **Email (Week 8)** | Resend (free tier) | Optional, manual trigger |
| **Backend host** | Railway (~$5/mo) | No sleep, fast deploys, good logs |
| **Repo** | Single GitHub repo | `frontend/` + `backend/` folders |

**One repo, two services, three SaaS dependencies (Supabase, R2, Anthropic).** Self-hostable later via Docker Compose.

---

## 1. MVP Definition

### ✅ IN SCOPE
1. **Recruiter auth** — register, login (Supabase Auth)
2. **Admin auth** — same system, `role=admin` in profiles table, read-only system stats dashboard
3. **Job creation** — title, description, required skills, deadline
4. **Tokenized invitation links** — recruiter generates, copies, shares manually
5. **Candidate flow (anonymous, no login)** — name + email + consent + resume upload + interview
6. **Resume upload** — PDF/DOCX, stored in R2
7. **AI question generation** — 5–7 questions tailored to JD + parsed resume
8. **Video interview** — webcam + mic recording per question, re-record allowed
9. **Speech-to-text** — Whisper transcribes after submission
10. **AI evaluation pipeline** — per-answer scoring + overall weighted score
11. **Recruiter dashboard** — ranked candidate list with drill-down detail page
12. **Score explainability** — sub-scores (technical / communication / experience) + per-question justifications + video playback + transcript
13. **Admin stats dashboard** — total recruiters, total jobs, total interviews by status, average completion time, average score
14. **Deadline enforcement** — interviews expire after deadline
15. **Deployed live demo** — public URLs

### ❌ OUT OF SCOPE
- Email automation beyond a single Week 8 invitation template (manual link sharing is fine)
- Recruiter custom questions (all AI-generated for MVP)
- Score weight adjustment UI (defaults live in code)
- Side-by-side candidate comparison
- Export to PDF/Excel
- Filter/sort UI beyond default sort by overall score
- Per-question timers (only overall deadline)
- Skip-question warnings, pause/resume mid-interview
- Multi-language, Arabic localization
- ATS integrations, mobile native apps
- Activity logs UI, user management UI for admin
- Backups beyond what hosted DB provides

### Three Actors
1. **Candidate** — anonymous, accesses via tokenized URL, provides info + completes interview, no account
2. **Recruiter** — authenticated, manages jobs and reviews candidates
3. **HRing Admin** — authenticated (role=admin), read-only system-wide stats

---

## 2. System Breakdown

| Module | Owner | Responsibility |
|---|---|---|
| **Frontend (Recruiter app)** | Dev A | Auth pages, job CRUD, candidate dashboards, charts |
| **Frontend (Candidate flow)** | Dev A | Token-gated public routes, consent, upload, video recording, submission |
| **Frontend (Admin dashboard)** | Dev A | Stats display only, ~1 day of work |
| **Backend API** | Dev B | FastAPI routes, JWT verification, job/candidate CRUD, file uploads, deadline enforcement |
| **Database** | Dev B | SQLAlchemy models, Alembic migrations, profiles table |
| **AI Pipeline** | Dev C | Resume parsing, question generation, transcription orchestration, evaluation, aggregation |
| **Storage Integration** | Dev B | R2 upload/signed-URL generation for resumes and videos |
| **Deployment** | Whole team | Cloudflare Pages (FE), Railway (BE), Supabase (DB+Auth), R2 (storage) |

---

## 3. Architecture (Lean)

```
┌─────────────────────────────────────────┐
│  Browser (Recruiter, Candidate, Admin)  │
└─────────────────┬───────────────────────┘
                  │ HTTPS
                  ▼
┌─────────────────────────────────────────┐
│  React SPA (Vite) — Cloudflare Pages    │
│  └─ Supabase JS client (auth only)      │
└──────┬─────────────────────────┬────────┘
       │ REST + Supabase JWT     │ Auth API
       ▼                         ▼
┌─────────────────────┐    ┌──────────────────────┐
│  FastAPI — Railway  │    │  Supabase            │
│  ├─ Verify JWT      │◄───┤  ├─ auth.users       │
│  ├─ Job/Candidate   │    │  └─ Postgres DB      │
│  ├─ AI pipeline     │    └──────────────────────┘
│  └─ R2 signed URLs  │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────────────────────────┐
│ Anthropic Claude API                    │
│ OpenAI Whisper API                      │
│ Cloudflare R2                           │
└─────────────────────────────────────────┘
```

**Auth flow:** Frontend talks directly to Supabase Auth for signup/login. Supabase issues a JWT. Frontend includes that JWT on every request to FastAPI. FastAPI verifies the JWT signature using Supabase's public keys (JWKS), extracts the user ID, and uses it for authorization checks.

---

## 4. AI / NLP Strategy

Four steps. Three are LLM calls, one is plain code.

### Step 1 — Resume Parsing (Haiku)
- **Tools:** `pdfplumber` for PDF, `python-docx` for DOCX
- **Input:** Extracted text
- **Output:** JSON `{ name, email, skills[], experience[], education[], summary }`
- **Reliability:** Pydantic validation, retry once on failure

### Step 2 — Question Generation (Sonnet)
- **Input:** Job description, required skills, parsed resume
- **Output:** 5–7 questions with `{ text, type, expected_signals[] }`
- **Trick:** `expected_signals` becomes the rubric for Step 3 — generator and evaluator stay aligned

### Step 3 — Per-Response Evaluation (Sonnet, called once per answer)
- **Input:** Question text, expected signals, candidate's transcript
- **Output:** `{ relevance: 0–10, clarity: 0–10, depth: 0–10, evidence, justification }`
- **Why per-answer:** Parallelizable, debuggable, gives the explainability the spec calls out

### Step 4 — Aggregation (deterministic Python, NOT an LLM call)
```python
technical_score     = mean(depth across technical questions)      * 10
communication_score = mean(clarity across all questions)          * 10
experience_score    = mean(relevance across behavioral questions) * 10

overall = 0.4 * technical + 0.3 * communication + 0.3 * experience
```
Weights live in `app/scoring/config.py`.

### Cost
~$0.20 per complete interview (parse + 6 questions + 6 evaluations + transcription). 100 demo interviews ≈ $20. Set hard spend caps on each platform.

---

## 5. Database Schema

Seven tables in your `public` schema. Supabase manages `auth.users` separately.

```
profiles
  id (FK → auth.users.id), full_name, role (recruiter | admin), created_at

jobs
  id, recruiter_id (FK → profiles.id), title, description, required_skills[],
  deadline, status (draft | active | closed), created_at

candidates
  id, full_name, email, resume_url (R2 key), parsed_resume (jsonb), created_at

interviews
  id, job_id → jobs, candidate_id → candidates (nullable until candidate registers),
  invitation_token (unique), status (not_started | in_progress | submitted | expired | failed),
  consent_accepted_at, started_at, submitted_at,
  processing_status (pending | done | failed)

questions
  id, interview_id → interviews, order, text, type, expected_signals (jsonb)

responses
  id, question_id → questions, video_url (R2 key, nullable), transcript (text, nullable),
  text_answer (text, nullable, accessibility fallback), submitted_at

evaluations
  id, interview_id → interviews (unique), technical_score, communication_score,
  experience_score, overall_score, summary, strengths[], weaknesses[],
  per_question_breakdown (jsonb), created_at
```

UUIDs everywhere. JSONB for AI outputs. Index on `(job_id, overall_score DESC)` for fast ranking queries.

**Note on the profiles table:** Supabase Auth stores email + password hash in `auth.users`. We mirror that with our `profiles` table for custom fields (role, full_name). A trigger creates a `profiles` row automatically when `auth.users` gets a new entry — Supabase docs cover this exact pattern.

---

## 6. Week-by-Week Execution Plan

### Week 1 — Foundations

**Goal:** Both services running locally and deployed. Auth works. Empty dashboard visible.

**Day 1 — Repo + Backend skeleton**
- Create GitHub monorepo: `hring/` with `frontend/`, `backend/`, root `README.md`, `docker-compose.yml`
- In `backend/`: scaffold FastAPI
  - `pip install fastapi uvicorn sqlalchemy alembic psycopg2-binary python-dotenv "pydantic[email]" python-jose[cryptography] httpx`
  - Create `main.py` with `/health` endpoint returning `{"status": "ok"}`
  - Create `requirements.txt`
- Create Supabase project (free tier). Save these in `backend/.env`:
  - `DATABASE_URL` (Supabase connection string, transaction mode for Alembic)
  - `SUPABASE_URL`
  - `SUPABASE_JWT_SECRET` (from Supabase Settings → API)
- Initialize Alembic: `alembic init alembic`, configure to read from `.env`
- Verify: `uvicorn main:app --reload` runs, `curl localhost:8000/health` works

**Day 2 — Frontend skeleton + connection**
- In `frontend/`: `npm create vite@latest . -- --template react-ts`
- Install: Tailwind (run init), shadcn/ui (run init), axios, react-router-dom, zustand, @tanstack/react-query, @supabase/supabase-js
- Create `src/lib/supabase.ts` — Supabase client with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Create `src/api/client.ts` — axios instance pointed at `http://localhost:8000`, with interceptor that pulls Supabase session JWT and attaches it as `Authorization: Bearer <token>`
- Configure CORS in FastAPI (allow `http://localhost:5173`)
- Build a minimal `App.tsx` that calls `/health` and displays the response
- Verify: both services running, frontend shows "ok" from backend

**Day 3 — Database schema**
- Define SQLAlchemy models in `backend/app/models/`:
  - `profile.py` (FK to `auth.users`, fields: `id`, `full_name`, `role`, `created_at`)
  - `job.py`, `candidate.py`, `interview.py`, `question.py`, `response.py`, `evaluation.py`
- Use UUIDs for all primary keys
- Use `JSONB` columns for `parsed_resume`, `expected_signals`, `per_question_breakdown`
- Generate first migration: `alembic revision --autogenerate -m "initial schema"`
- Apply: `alembic upgrade head`
- In Supabase SQL editor, add a trigger that creates a `profiles` row when `auth.users` gets a new entry (default `role='recruiter'`):
  ```sql
  create function public.handle_new_user() returns trigger as $$
  begin
    insert into public.profiles (id, full_name, role)
    values (new.id, new.raw_user_meta_data->>'full_name', 'recruiter');
    return new;
  end;
  $$ language plpgsql security definer;

  create trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user();
  ```
- Verify in Supabase dashboard that all tables exist

**Day 4 — Authentication**
- **Frontend:**
  - Build `Login.tsx` and `Register.tsx` with shadcn `<Form>`
  - Register calls `supabase.auth.signUp({ email, password, options: { data: { full_name } } })`
  - Login calls `supabase.auth.signInWithPassword({ email, password })`
  - Logout calls `supabase.auth.signOut()`
  - Build `<ProtectedRoute>` wrapper using `supabase.auth.getSession()` — redirect to `/login` if no session
  - Listen to auth state changes with `supabase.auth.onAuthStateChange()` (handles tab refreshes, expirations)
- **Backend:**
  - Write a FastAPI dependency `get_current_user(authorization: str = Header())`
  - Verifies the JWT against `SUPABASE_JWT_SECRET` using `python-jose`
  - Extracts user ID from `sub` claim
  - Loads `profiles` row for that ID, returns it
  - Use as `Depends(get_current_user)` on protected routes
- Manually flip one user to `role='admin'` in Supabase dashboard for testing
- Verify: register, log in, hit a protected endpoint, see authenticated state, log out

**Day 5 — Deployment + cleanup**
- Push to GitHub (main branch)
- Deploy frontend to Cloudflare Pages:
  - Connect repo, root directory `frontend/`, build command `npm run build`, output `dist/`
  - Set env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`
- Deploy backend to Railway:
  - Connect repo, root directory `backend/`, set start command `uvicorn main:app --host 0.0.0.0 --port $PORT`
  - Set env vars from `.env`
- Update CORS in FastAPI to include the Cloudflare Pages URL
- Verify full register/login flow on production
- Write `README.md`: how to run locally, env vars needed, deploy steps

**Deliverable:** Deployed app at `hring.pages.dev` (or custom domain). Recruiter can register, log in, see empty dashboard. Both services healthy. **Demo-able.**

---

### Week 2 — Job Management

**Goal:** Recruiter creates and manages jobs, generates candidate invitation links.

**Day 1 — Backend: Job CRUD**
- Create `backend/app/schemas/job.py` — Pydantic schemas (`JobCreate`, `JobRead`, `JobUpdate`)
- Create `backend/app/api/jobs.py` with endpoints:
  - `POST /jobs` — create
  - `GET /jobs` — list current user's jobs
  - `GET /jobs/{id}` — get one
  - `PATCH /jobs/{id}` — update (title, description, skills, deadline, status)
  - `DELETE /jobs/{id}` — soft-delete (status to `deleted`)
- All endpoints use `Depends(get_current_user)` and check `current_user.id == job.recruiter_id`
- Test with FastAPI's auto-generated `/docs`

**Day 2 — Frontend: Job list & creation**
- Create `pages/Dashboard.tsx` — lists jobs in shadcn `<Table>` with status pills
- Create `pages/JobCreate.tsx` — form with title, description (textarea ~500 chars), required skills (tag input), deadline (shadcn `<Calendar>` + `<Popover>`)
- Use TanStack Query for fetching/caching
- On submit: `POST /jobs`, redirect to `/jobs/{id}`

**Day 3 — Frontend: Job detail & edit**
- Create `pages/JobDetail.tsx` showing job info, status, deadline countdown
- Add "Edit" button (inline edit or `/jobs/{id}/edit`)
- Add "Close Job" button — `PATCH` status to `closed`
- Empty state: "No candidates yet — generate an invitation link below"

**Day 4 — Invitation generation**
- Backend: `POST /jobs/{id}/invitations`:
  - Creates new `interview` row, `status='not_started'`, `candidate_id=NULL`
  - Generates secure token (`secrets.token_urlsafe(32)`)
  - Stores in `interview.invitation_token`
  - Returns `{ token, url: "https://hring.pages.dev/interview/{token}" }`
- Frontend: "Generate Invitation Link" button on `JobDetail.tsx`
- On click: call endpoint, show modal with URL + "Copy to Clipboard"
- List all generated invitations on `JobDetail.tsx`

**Day 5 — Polish + integration test**
- Add loading skeletons everywhere
- Add error toasts (sonner)
- Add navigation: header with logo, user menu, logout
- Manual E2E: register → create job → generate link → copy → verify URL format
- Push, verify on production

**Deliverable:** Recruiter creates jobs, generates shareable URLs. Links 404 because candidate flow doesn't exist yet. **Demo-able recruiter side.**

---

### Week 3 — Candidate Flow (Hardcoded Questions)

**Goal:** End-to-end candidate experience. Token-gated, resume upload, hardcoded text questions, submission.

**Day 1 — Backend: Token validation + candidate creation**
- `GET /interview/{token}` — public endpoint (no auth required):
  - Look up interview by token
  - If not found → 404
  - If expired → return interview with `status='expired'`
  - If found → return interview info: job title, description excerpt, status, candidate (if any)
- `POST /interview/{token}/start` — public endpoint:
  - Accept `{ full_name, email, consent_accepted: true }`
  - Create `candidate` row, link to interview, set `consent_accepted_at = now()`
  - Update interview status to `in_progress`
  - Return interview with candidate info

**Day 2 — Backend: Resume upload + storage**
- Set up Cloudflare R2 bucket. Save credentials in `.env` (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`)
- Install `boto3` (R2 is S3-compatible)
- `POST /interview/{token}/resume`:
  - Accept multipart upload
  - Validate: PDF or DOCX only, max 5 MB
  - Generate key: `resumes/{candidate_id}/{uuid}.pdf`
  - Upload to R2
  - Save R2 key in `candidate.resume_url`
- Helper `generate_signed_url(key, expires_in=3600)` for later viewing

**Day 3 — Frontend: Public interview entry flow**
- Create `pages/CandidateInterview.tsx` mounted at `/interview/:token` (no auth wrapper)
- On mount: fetch interview info, branch on status:
  - `not_started` → welcome + consent screen
  - `in_progress` → continue from next unanswered question
  - `submitted` → "Thanks, your interview has been submitted"
  - `expired` → "This link has expired"
- Welcome screen: job title + description, name + email inputs, privacy consent checkbox linking to `/privacy` static page, "Continue" button → calls `/start`

**Day 4 — Frontend: Resume upload + question UI**
- Resume upload step: `react-dropzone`, accept PDF/DOCX, show file name + upload progress, "Continue to Interview" after success
- Question UI:
  - Backend inserts 5 hardcoded questions when candidate uploads resume (placeholder until Week 4)
  - One question per screen, large textarea, character count
  - "Previous" / "Next" buttons, progress indicator "Question 3 of 5"
  - Auto-save answer on every "Next" via `POST /interview/{token}/responses`

**Day 5 — Submission flow + status states**
- After last question: "Review your answers" screen showing all Q&A
- "Submit Interview" → `POST /interview/{token}/submit` (sets status `submitted`, `submitted_at = now()`)
- Submission confirmation page
- Test deadline enforcement: manually set job deadline in past, verify candidate sees "expired"
- Recruiter side: update `JobDetail.tsx` candidates table (name + email + status only, no scores yet)
- Manual E2E: generate link → open incognito → upload resume → answer 5 questions → submit → verify recruiter sees candidate

**Deliverable:** A candidate can complete a full text-based interview from a link. Hardcoded questions for now. Recruiter sees who submitted. **Demo-able full loop with mock content.**

---

### Week 4 — AI Pipeline I (Resume Parsing + Question Generation)

**Goal:** Replace hardcoded questions with AI-generated ones tailored to each candidate.

**Day 1 — Resume text extraction**
- `app/ai/resume_parser.py`:
  - Function `extract_text(file_bytes, mime_type) -> str`
  - PDF: `pdfplumber.open(BytesIO(file_bytes))`, concat page text
  - DOCX: `python-docx.Document(BytesIO(file_bytes))`, concat paragraph text
  - Fallback: if extracted text < 200 chars, mark as failed and surface to candidate

**Day 2 — Claude resume-parsing prompt**
- `app/ai/resume_extractor.py` using Anthropic Python SDK
- Define Pydantic schema `ParsedResume`
- Use Claude tool-use with the schema as the tool definition (guarantees JSON conformance)
- Retry once on parse failure with explicit "fix the JSON" instruction
- After resume upload: kick off background task (FastAPI `BackgroundTasks`) → save result in `candidate.parsed_resume`

**Day 3 — Question generation prompt**
- `app/ai/question_generator.py`
- Prompt: takes JD + parsed resume, returns 5–7 questions as JSON
- Schema: `{ text, type: "technical"|"behavioral"|"situational", expected_signals: [str] }`
- Triggered when candidate clicks "Start Interview" (after consent + resume parse)
- Show loading state in UI: "Preparing your interview..."
- Store generated questions in `questions` table with `expected_signals`

**Day 4 — Wire it together**
- Replace hardcoded question insertion (Week 3 Day 4) with AI generation
- Add timeout handling: if generation takes >30s, fall back to a generic question set so candidate isn't stuck
- Verify: each candidate gets unique questions tailored to their resume

**Day 5 — Edge cases + testing**
- Test with 5 different fake resumes (different roles: dev, designer, marketer, finance, fresh grad)
- Verify questions are reasonable for each
- Handle: empty resume, corrupt PDF, non-English resume (gracefully degrade)
- Add admin-side logging for failed parses (later visible in admin dashboard)

**Deliverable:** Each candidate gets unique AI-generated questions. **The wow moment of the demo.**

---

### Week 5 — Video Recording + Storage

**Goal:** Replace text answers with video answers using browser MediaRecorder.

**Day 1 — Pre-interview system check**
- Create `pages/CandidateSystemCheck.tsx`
- Request camera + mic permissions via `navigator.mediaDevices.getUserMedia({video: true, audio: true})`
- Show live preview in a small `<video>` element
- "Test Recording" button: record 5 seconds, play back, confirm "Looks good?"
- Block "Start Interview" until system check passes
- Browser compatibility note: test Chrome, Firefox, Safari early (Safari MediaRecorder is quirky)

**Day 2 — Recording UI per question**
- Replace textarea with video recording component
- Show question text + "Record Answer" button
- During recording: red dot indicator, elapsed timer (suggest target: 1–2 min/answer)
- "Stop" button ends recording, shows playback
- "Re-record" button discards and restarts
- "Submit & Next Question" button proceeds
- Store recording as Blob in component state until upload

**Day 3 — Chunked upload to R2**
- Backend: `POST /interview/{token}/responses/{question_id}/video` accepting multipart upload
- Frontend: upload Blob with progress indicator
- Generate R2 key: `videos/{interview_id}/{question_id}.webm`
- Save R2 key in `responses.video_url`
- Handle network failure: retry 3 times, then surface error and let candidate re-record

**Day 4 — Resilience**
- MediaRecorder `dataavailable` event with 5-second chunks (in case browser crashes mid-recording, partial data is preserved)
- Upload after recording stops, not during (simpler than streaming)
- If upload fails: keep Blob in IndexedDB so candidate can retry without re-recording
- Add "Skip this question" with confirmation modal (mark response as empty)

**Day 5 — Accessibility fallback + integration**
- Keep textarea fallback: if camera/mic blocked, candidate can type the answer (saved in `responses.text_answer`)
- Update submission flow: review screen shows video thumbnails + replay buttons
- E2E test full video flow on Chrome, Firefox, Safari
- Update recruiter dashboard placeholder to show "Video submitted" status

**Deliverable:** Candidate records video answers per question. Videos stored in R2. Text fallback works. **Most fragile week — be conservative.**

---

### Week 6 — Speech-to-Text + Evaluation Pipeline

**Goal:** Submitted videos get transcribed, evaluated, and scored.

**Day 1 — Whisper transcription**
- `app/ai/transcriber.py` using OpenAI SDK
- After interview submission, trigger background task per response: download from R2, send to Whisper, save text in `responses.transcript`
- Cost guard: skip if duration > 5 minutes (likely error)
- Update `interview.processing_status` to `pending`, then `done` after all transcribed

**Day 2 — Per-response evaluation (Claude Sonnet)**
- `app/ai/response_evaluator.py`
- Input: question text, expected signals, candidate transcript (or text fallback)
- Output schema: `{ relevance, clarity, depth, evidence, justification }`
- Run evaluations sequentially per response (parallelism is a bonus, not required)
- Store in `responses` (extend table with eval fields, or use a separate `analyses` table — pick one)

**Day 3 — Aggregation logic**
- `app/scoring/aggregator.py`
- Pure Python function: takes all evaluated responses for an interview, returns `Evaluation` row
- Computes technical/communication/experience sub-scores by question type
- Computes weighted overall
- Save to `evaluations` table
- Set `interview.processing_status = 'done'`

**Day 4 — Summary, strengths, weaknesses**
- One additional Claude call per interview: takes all responses + scores → produces summary, top 3 strengths, top 3 weaknesses
- Save to `evaluations.summary`, `strengths[]`, `weaknesses[]`

**Day 5 — Failure handling**
- If any step fails: set `processing_status = 'failed'`, log reason
- Recruiter dashboard shows "Processing failed — retry" button (manual retry endpoint)
- Test: submit 5 fake interviews, verify all reach `done` status with sensible scores

**Deliverable:** Submitted interview → 1–3 minutes later → full evaluation in DB. Recruiter still has no UI yet (next week). Verify via Supabase table view.

---

### Week 7 — Recruiter Results UX + Admin Dashboard

**Goal:** Recruiter sees ranked candidates and details. Admin sees system stats.

**Day 1 — Backend: Results endpoints**
- `GET /jobs/{id}/candidates` — returns ranked list with overall_score, sub-scores, processing_status
- `GET /candidates/{id}` — returns full detail: parsed resume, all responses (with signed video URLs + transcripts), evaluation
- `GET /admin/stats` — admin only (check `current_user.role == 'admin'`), returns: total recruiters, total jobs, total interviews by status, average completion time, average overall score

**Day 2 — Recruiter: Ranked candidates table**
- Update `JobDetail.tsx`: candidates table sorted by `overall_score DESC`
- Columns: name, overall, technical, communication, experience, status (processing pill), submitted_at
- Click row → `/candidates/{id}`

**Day 3 — Recruiter: Candidate detail page**
- Header: name, overall score, sub-scores as horizontal progress bars (no recharts needed, just CSS)
- Resume download link (signed URL)
- Per-question accordion: question text, video player (HTML5 `<video>` with signed URL), transcript, sub-scores, justification
- Strengths and weaknesses lists
- Use shadcn `<Accordion>`, `<Progress>`, `<Card>`

**Day 4 — Admin dashboard**
- Create `pages/AdminDashboard.tsx`, route guarded by `role === 'admin'`
- Stat cards: total recruiters, total jobs, total interviews, completion rate %, average overall score
- Recent activity table (last 10 interviews across all recruiters)
- One day's work — keep minimal

**Day 5 — Polish**
- Loading skeletons on detail page
- Error states when video fails to load
- Sort & basic filter on candidates table (by overall score, by status)
- Verify on production

**Deliverable:** Recruiter reviews ranked candidates, plays back videos, reads AI reasoning. Admin sees system health. **MVP is essentially complete.**

---

### Week 8 — Email + Polish + Testing + Demo Prep

**Goal:** Ready to demo. Edge cases handled. Documentation done.

**Day 1 — Email integration (Resend)**
- "Send Invitation" button on Job Detail (alternative to copy-link)
- Backend integrates Resend API, one template
- Optional: submission confirmation email to candidate
- Don't over-invest here — manual link sharing is the fallback

**Day 2 — Edge cases + error states**
- Failed AI processing: retry button, friendly messages
- Expired link: clear messaging
- Network errors: graceful retries, no white screens
- Empty states everywhere (no jobs, no candidates, no completed interviews)

**Day 3 — Mobile responsive + bug bash**
- Candidate flow especially needs to work on phones (people may interview on mobile)
- Full team plays both roles end-to-end on multiple devices
- File issues, fix critical ones

**Day 4 — Demo prep**
- Seed demo account: 3 jobs, 15 fake candidates with completed interviews across different score ranges
- Record 3-minute demo video as backup (live demo always risky)
- Production freeze EOD — only critical hotfixes after this point

**Day 5 — Documentation + presentation**
- README: setup, architecture, deployment, env vars
- Architecture diagram for the report
- Prepare slide deck: problem, solution, demo, architecture, future work
- Final dry run of presentation with full team

**Deliverable:** Production-ready demo, video backup, slide deck, complete documentation.

---

## 7. Task Distribution

| Role | Primary Areas |
|---|---|
| **Dev A — Frontend** | All React UI: recruiter dashboard, candidate flow, video recording, admin dashboard |
| **Dev B — Backend + Infra** | FastAPI endpoints, SQLAlchemy models, R2 integration, deployment, JWT verification |
| **Dev C — AI Pipeline** | Claude prompts, Whisper integration, scoring math, prompt iteration |

### Parallelism Strategy
- **Weeks 1–2:** Pair-program. Get conventions right.
- **Weeks 3–7:** Parallel tracks. Sync 3×/week (Mon/Wed/Fri, 30-min standup).
- **Week 8:** Reconverge. Pair on bugs and demo prep.

### Avoiding Bottlenecks
1. Define API contracts in Week 1 as Pydantic schemas + matching TypeScript types in a shared file
2. Mock the AI in Weeks 3–5 so frontend isn't blocked (Dev C delivers stub responses until Week 4)
3. Daily PR rule: every dev opens at least one PR per day, reviewed within 4 hours
4. Friday afternoons are integration time — merge, fix conflicts, deploy together

---

## 8. Risk Analysis

| # | Risk | Mitigation |
|---|---|---|
| 1 | **Video recording breaks on Safari** or specific devices | Test all three browsers in Week 5 Day 1. Document known issues. Text fallback always available. |
| 2 | **R2/Whisper/Claude cost overrun** | Set hard spend caps on each platform. Cache parsed resumes. Mock APIs in dev. |
| 3 | **LLM returns malformed JSON / hallucinations** | Pydantic validation + Claude tool-use. Retry once. Surface failures to recruiter. |
| 4 | **Scope creep** ("let's also add...") | Section 1 is the contract. New features go to Phase 2 doc. Re-read weekly. |
| 5 | **Resume parsing fails on weird PDFs** | If extracted text < 200 chars, fail gracefully and offer text-paste fallback. |
| 6 | **Demo-day outage** (Cloudflare/Railway/Supabase down) | Pre-recorded demo video. Pre-seeded demo account. Local-dev fallback. |
| 7 | **Supabase project auto-pauses after 7 days idle** | One team member logs into Supabase dashboard at least weekly. Set a recurring calendar reminder. Always check the day before any demo. |
| 8 | **Storage bloat from videos** | At ~50 MB/candidate, R2 free tier (10 GB) holds ~200 candidates. Plenty for demo. |

---

## 9. Definition of Done

The MVP is complete when **all** are true:

### Functional
- A recruiter can register, log in, create a job, and generate an invitation URL
- A candidate can open the URL (no login), accept consent, upload a PDF/DOCX resume, complete a video interview with AI-generated questions, and submit
- After submission, the system transcribes, evaluates, and scores within 5 minutes
- The recruiter sees a ranked list of candidates per job
- The recruiter can open a candidate detail page with overall score, three sub-scores, video playback, transcript, and per-question justifications
- An admin can log in and view system-wide stats
- Interview links expire correctly after the deadline

### Non-functional
- Deployed publicly (Cloudflare Pages + Railway)
- Page loads under 3 seconds on normal connection
- No critical bugs in the happy path
- Recruiters see only their own jobs/candidates
- Candidate tokens cannot be guessed or reused after submission

### Demo-readiness
- Seeded demo account with realistic jobs and 15+ candidates
- 3-minute backup demo video recorded
- README covers setup, architecture, local dev
- 10+ dry-run interviews completed and reviewed for sanity

---

## Closing Principles

1. **The MVP is the demo, not the product.** Proof, not perfection.
2. **Boring tech beats fancy tech.** FastAPI + React + Supabase will ship. Microservices won't.
3. **The AI is the differentiator. Everything else is plumbing.** Spend best brain on prompts and evaluation quality.
4. **Always demo with pre-seeded data.** Live recordings on demo day are a recipe for disaster.

Good luck. Build something that works, then make it better next semester.
