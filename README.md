# HRing — AI Interviewing System

HRing is an AI-powered hiring platform that automates the technical interview pipeline. Recruiters create job openings, configure async interview parameters, and share unique candidate links. Candidates complete interviews on their own schedule, answering AI-generated questions tailored to the role. Claude (Anthropic) then evaluates each response across technical depth, communication, and soft skills — giving hiring teams a structured, bias-reduced signal before any human review.

---

## Tech Stack

| Layer        | Technology                                      |
|--------------|-------------------------------------------------|
| Frontend     | React 18, Vite, Tailwind CSS v4, React Router   |
| Backend API  | Node.js 20, Express, Prisma ORM, JWT auth       |
| AI Service   | Python 3.11, FastAPI, Anthropic Claude API      |
| Databases    | PostgreSQL 16 (structured data), MongoDB 7 (unstructured), Redis 7 (cache/sessions) |
| File Storage | MinIO (S3-compatible, for resume uploads)       |
| CI/CD        | GitHub Actions                                  |
| Containers   | Docker + Docker Compose                         |

---

## What Is Currently Implemented

- **Infrastructure**: all 7 services wired in Docker Compose (postgres, mongodb, redis, minio, backend, ai-service, frontend) with healthchecks and named volumes
- **Backend**: Express server with helmet, CORS, rate limiting, `/health` endpoint, Prisma schema with 5 models (User, JobOpening, InterviewConfig, Interview, Evaluation), database seed with admin + recruiter users
- **AI Service**: FastAPI with 4 AI endpoints (`/parse-resume`, `/analyze-job`, `/generate-questions`, `/evaluate-response`) — all returning realistic mock data, ready to swap in real Claude API calls
- **Frontend**: React + Tailwind scaffold with React Router, 6 placeholder pages, and an Axios API client with JWT interceptor
- **CI**: GitHub Actions pipeline running ESLint, Prettier, Jest, and Docker image builds on every push to `main`

---

## Prerequisites

Install these before anything else:

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) v24+ — **required to run the full stack**
- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/) v20+ — only needed if working on backend/frontend outside Docker
- [Python](https://www.python.org/downloads/) 3.11+ — only needed if working on the AI service outside Docker

---

## First-Time Setup (Fresh Clone)

### 1. Clone the repo

```bash
git clone https://github.com/YahyaAburayyan/HRing.git
cd HRing
```

### 2. Create your local environment file

**Mac / Linux / Git Bash:**
```bash
cp .env.example .env
```

**Windows CMD:**
```cmd
copy .env.example .env
```

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
```

> The default `.env` values work out of the box with Docker. You do not need to change anything to get started.

### 3. Start all services

```bash
docker compose up --build
```

This pulls images, builds the three custom images (backend, ai-service, frontend), and starts everything. The first run takes a few minutes. Wait until you see all containers listed as healthy/started.

### 4. Run the database migration (first time only)

Open a second terminal in the `HRing` folder:

```bash
docker compose exec backend npx prisma migrate dev --name init
```

### 5. Seed the database (first time only)

```bash
docker compose exec backend node prisma/seed.js
```

This creates two users you can log in with:

| Email                 | Password    | Role      |
|-----------------------|-------------|-----------|
| admin@hring.com       | password123 | ADMIN     |
| recruiter@hring.com   | password123 | RECRUITER |

### 6. Open the app

| Service         | URL                           |
|-----------------|-------------------------------|
| Frontend        | http://localhost:5173         |
| Backend API     | http://localhost:3000         |
| Backend Health  | http://localhost:3000/health  |
| AI Service Docs | http://localhost:8000/docs    |
| MinIO Console   | http://localhost:9001         |

MinIO console credentials: `minioadmin` / `minioadmin`

---

## Pulling Updates (After a Teammate Pushes)

```bash
git pull origin main
docker compose up --build
```

If a teammate added a new database migration, also run:

```bash
docker compose exec backend npx prisma migrate dev
```

If new environment variables were added to `.env.example`, manually copy them into your `.env`.

---

## Stopping and Restarting

```bash
# Stop all containers (keeps data volumes)
docker compose down

# Stop and DELETE all data (full reset)
docker compose down -v

# Restart without rebuilding
docker compose up
```

---

## Project Structure

```
HRing/
├── frontend/                   # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── pages/              # Route-level page components
│   │   ├── services/api.js     # Axios client with JWT interceptor
│   │   └── App.jsx             # React Router setup
│   └── Dockerfile
│
├── backend/                    # Node.js + Express REST API
│   ├── src/index.js            # Server entry point
│   ├── prisma/
│   │   ├── schema.prisma       # PostgreSQL schema (Prisma ORM)
│   │   └── seed.js             # Dev seed data
│   └── Dockerfile
│
├── ai-service/                 # Python FastAPI — Claude AI integration
│   ├── app/
│   │   ├── main.py             # FastAPI entry point
│   │   ├── config.py           # Env config (reads ANTHROPIC_API_KEY)
│   │   ├── routers/ai_router.py# /parse-resume, /analyze-job, etc.
│   │   └── models/schemas.py   # Pydantic request/response models
│   └── Dockerfile
│
├── .github/workflows/ci.yml    # GitHub Actions CI pipeline
├── docker-compose.yml          # All 7 services wired together
├── .env                        # Your local env variables (git-ignored)
├── .env.example                # Env template (committed — edit to add new vars here)
└── README.md
```

---

## Development Notes

- **Mock AI mode**: `ANTHROPIC_API_KEY=mock-key-for-development` (the default) makes the AI service return hardcoded realistic responses. No real API key is needed for development.
- **AI Swagger UI**: visit http://localhost:8000/docs to browse and test all AI endpoints interactively in the browser.
- **Prisma Studio**: visual database browser — run `docker compose exec backend npx prisma studio` then open http://localhost:5555.
- **Hot reload**: the frontend supports HMR automatically. For backend changes outside Docker, run `npm run dev` in `backend/` with nodemon.
- **Adding a new env variable**: add it to `.env.example` with a placeholder value AND to your own `.env` with the real value. Never commit `.env`.

---

## Team

| Name | Role |
|------|------|
| Yahia Aburayyan | Full-stack & AI integration |

---

## CI Status

[![CI](https://github.com/YahyaAburayyan/HRing/actions/workflows/ci.yml/badge.svg)](https://github.com/YahyaAburayyan/HRing/actions/workflows/ci.yml)
