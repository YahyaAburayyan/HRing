# HRing — AI Interviewing System

HRing is an AI-powered hiring platform that automates the technical interview pipeline. Recruiters create job openings, configure async interview parameters, and share unique candidate links. Candidates complete interviews on their own schedule, answering AI-generated questions tailored to the role. Claude then evaluates each response across technical depth, communication, and soft skills — giving hiring teams a structured, bias-reduced signal before any human review.

---

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (v24+)
- [Node.js](https://nodejs.org/) v20+ (for local development outside Docker)
- [Python](https://www.python.org/) 3.11+ (for local AI service development)
- Git

---

## Quick Start

```bash
git clone https://github.com/YahyaAburayyan/HRing.git
cd hring

# Copy the example env file and adjust if needed
cp .env.example .env

# Build images and start all services
docker compose up --build
```

Everything starts in dependency order. The backend waits for healthy postgres, mongodb, and redis containers before starting.

---

## Accessing Services

| Service         | URL                              | Notes                        |
|-----------------|----------------------------------|------------------------------|
| Frontend        | http://localhost:5173            | React + Vite dev server      |
| Backend API     | http://localhost:3000            | Express REST API             |
| Backend Health  | http://localhost:3000/health     | Returns `{ status: "ok" }`   |
| AI Service      | http://localhost:8000            | FastAPI                      |
| AI Service Docs | http://localhost:8000/docs       | Swagger UI (auto-generated)  |
| MinIO Console   | http://localhost:9001            | Object storage UI            |
| PostgreSQL      | localhost:5432                   | User: `hring`, DB: `hring_db`|
| MongoDB         | localhost:27017                  | User: `hring`, DB: `hring`   |
| Redis           | localhost:6379                   |                              |

---

## Database Migrations

Migrations are managed by Prisma. Run these from the `backend/` directory (or via `docker compose exec`):

```bash
# Run inside the backend container
docker compose exec backend npx prisma migrate dev --name <migration-name>

# Or locally (requires DATABASE_URL pointing to localhost:5432)
cd backend
npm run db:migrate
```

---

## Seeding the Database

The seed script creates two users and one sample job opening:

| Email                  | Password     | Role      |
|------------------------|--------------|-----------|
| admin@hring.com        | password123  | ADMIN     |
| recruiter@hring.com    | password123  | RECRUITER |

```bash
# Run inside the backend container
docker compose exec backend node prisma/seed.js

# Or locally
cd backend
npm run db:seed
```

---

## Project Structure

```
hring/
├── frontend/               # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── pages/          # Route-level page components
│   │   ├── services/       # Axios API client
│   │   └── App.jsx         # React Router config
│   └── Dockerfile
│
├── backend/                # Node.js + Express REST API
│   ├── src/
│   │   └── index.js        # Server entry point
│   ├── prisma/
│   │   ├── schema.prisma   # Database schema (PostgreSQL)
│   │   └── seed.js         # Seed data
│   └── Dockerfile
│
├── ai-service/             # Python FastAPI AI service
│   ├── app/
│   │   ├── main.py         # FastAPI app entry point
│   │   ├── config.py       # Environment config
│   │   ├── routers/        # API route handlers
│   │   └── models/         # Pydantic request/response schemas
│   └── Dockerfile
│
├── docker-compose.yml      # All services wired together
├── .env                    # Local environment variables (git-ignored)
├── .env.example            # Example env file (committed)
└── README.md
```

---

## Team

| Name | Role |
|------|------|
| Yahia Aburayyan | Full-stack & AI integration |

---

## Development Notes

- **Mock AI mode**: if `ANTHROPIC_API_KEY` is set to `mock-key-for-development`, the AI service returns realistic hardcoded responses so the rest of the stack can be developed without a real Anthropic API key.
- **Hot reload**: the frontend Vite dev server supports HMR; restart the backend container after backend code changes (or run `npm run dev` locally with nodemon).
- **Prisma Studio**: run `docker compose exec backend npx prisma studio` to browse the database at http://localhost:5555.
