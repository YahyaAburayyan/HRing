# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Project Is

HRing is an AI-powered interviewing platform. Recruiters create job openings and invite candidates; the AI service generates tailored interview questions, evaluates responses, and scores candidates. The system uses Claude (via the `anthropic` Python SDK) in the AI service for all intelligence tasks.

## Development Commands

### Start Everything (Recommended)
```bash
docker compose up --build
```
Services: frontend (5173), backend API (3000), AI service (8000), PostgreSQL (5432), MongoDB (27017), Redis (6379), MinIO (9000/9001).

### First-Time Database Setup
```bash
docker compose exec backend npx prisma migrate dev --name init
docker compose exec backend node prisma/seed.js
```
Seed creates `admin@hring.com` and `recruiter@hring.com` (both password: `password123`).

### Local Development (Outside Docker)
```bash
# Backend
cd backend && npm run dev        # nodemon, port 3000

# Frontend  
cd frontend && npm run dev       # Vite HMR, port 5173

# AI service
cd ai-service && uvicorn app.main:app --reload --port 8000
```

### Linting & Formatting
```bash
# Backend
cd backend && npm run lint       # ESLint
cd backend && npm run format     # Prettier

# Frontend
cd frontend && npm run lint      # ESLint

# AI service
cd ai-service && ruff check .    # Python linting
```

### Tests
```bash
cd backend && npm test           # Jest (--passWithNoTests, no tests yet)
```

### Database CLI
```bash
docker compose exec backend npx prisma studio      # GUI at localhost:5555
docker compose exec backend npx prisma migrate dev # Apply new migrations
```

## Architecture

### Three Services

**`/frontend`** — React 19 + Vite 8 SPA, JavaScript (no TypeScript). Tailwind v4 via `@tailwindcss/vite` (no `tailwind.config.js`). React Router v7. Axios client in `src/services/api.js` auto-attaches JWT from localStorage and redirects to `/login` on 401. Vite proxies `/api/*` → `http://localhost:3000`.

**`/backend`** — Node.js 20 + Express 4, JavaScript. Uses Prisma for PostgreSQL and Mongoose for MongoDB. JWT auth (bcryptjs for hashing, jsonwebtoken). Structure: `src/controllers/`, `src/routes/`, `src/middleware/`, `src/services/` — all currently empty placeholders ready to be filled in.

**`/ai-service`** — Python 3.11 + FastAPI. Uses the Anthropic SDK. When `ANTHROPIC_API_KEY=mock-key-for-development`, endpoints return hardcoded mock data. All 4 AI endpoints are currently mocked with `TODO` comments; real Claude calls go here.

### Data Layer

- **PostgreSQL** via Prisma — structured data: `User`, `JobOpening`, `InterviewConfig`, `Interview`, `Evaluation`. Schema at `backend/prisma/schema.prisma`.
- **MongoDB** via Mongoose — unstructured/document data (no models defined yet).
- **Redis** via ioredis — caching/sessions (not yet used).
- **MinIO** — S3-compatible file storage for resumes (AWS SDK v3 installed, not yet wired up).

### Key Data Flow
1. Recruiter creates a `JobOpening` → backend stores in PostgreSQL
2. Backend calls AI service `POST /api/ai/generate-questions` with job description
3. Candidate receives invite link with unique `Interview.token`
4. Candidate answers via `/interview/:token` page
5. Backend calls AI service `POST /api/ai/evaluate-response` per answer
6. Results stored in `Evaluation` model and shown at `/results/:interviewId`

### Frontend Routes
| Path | Page | Notes |
|------|------|-------|
| `/login` | LoginPage | JWT token stored in localStorage |
| `/dashboard` | DashboardPage | Main recruiter view |
| `/jobs` | JobsPage | Job opening list |
| `/jobs/:id` | JobDetailPage | Job + candidates |
| `/interview/:token` | InterviewPage | Candidate-facing |
| `/results/:interviewId` | CandidateResultsPage | Post-interview |

### CI Pipeline
GitHub Actions (`.github/workflows/ci.yml`) runs on every push/PR to `main`: ESLint + Prettier + Jest for backend, Ruff for AI service, Vite build for frontend, Docker build for all three.

## Environment

Copy `.env.example` to `.env` — the defaults connect to Docker Compose services without changes. Set a real `ANTHROPIC_API_KEY` to enable live AI; leave it as `mock-key-for-development` to use mock responses.

## Conventions

- Backend uses CommonJS (`require`/`module.exports`), not ESM — ESLint config enforces this.
- Backend Prettier: 100-char line width, 2-space indent, trailing commas (ES5), semicolons required.
- No TypeScript anywhere — all `.js` and `.jsx`.
- Prisma enums: `Role` (RECRUITER, MANAGER, ADMIN), `JobStatus` (DRAFT, ACTIVE, CLOSED, EXPIRED), `InterviewStatus` (NOT_STARTED, IN_PROGRESS, SUBMITTED, EXPIRED, EVALUATED).
