# Deploying HRing — Railway (backend) + Cloudflare Pages (frontend) + R2 (storage)

This is the stack: **Supabase** (DB + auth, already cloud) · **Cloudflare R2**
(file storage) · **Railway** (FastAPI backend, always-on) · **Cloudflare Pages**
(React static site).

> Order matters because of URL/CORS chicken-and-egg. Follow top to bottom.

## 0. Prerequisites

- The repo is on **GitHub** and these deploy-readiness commits are pushed
  (Railway + Pages build from Git, so unpushed changes won't deploy):
  - `frontend/src/services/api.ts` → API base URL via `VITE_API_URL`
  - `frontend/public/_redirects` → SPA routing
  - `ai-service/Dockerfile` → binds to `$PORT`
- Accounts: [Railway](https://railway.app), [Cloudflare](https://dash.cloudflare.com), existing Supabase project.

## 1. Gather Supabase values (already provisioned)

From supabase.com → your project:
- **Settings → API**: `SUPABASE_URL`, `anon` key (`VITE_SUPABASE_ANON_KEY`),
  `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`), **JWT Secret** (`SUPABASE_JWT_SECRET`).
- **Settings → Database → Session pooler** (port 5432): `DATABASE_URL`.

## 2. Cloudflare R2 (storage)

1. Cloudflare dashboard → **R2** → **Create bucket** → name it `hring`. Keep
   public access **disabled** (the app serves files via presigned URLs).
2. **R2 → Manage R2 API Tokens → Create API Token** → permission **Object Read &
   Write**, scoped to the `hring` bucket. Copy:
   - Access Key ID → `R2_ACCESS_KEY_ID`
   - Secret Access Key → `R2_SECRET_ACCESS_KEY`
   - The **S3 API endpoint** shown (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`)
     → `R2_ENDPOINT_URL`
3. `R2_BUCKET=hring`. (`R2_PUBLIC_URL` not needed — leave unset.)

## 3. Railway (backend)

1. Railway → **New Project → Deploy from GitHub repo** → pick the HRing repo.
2. **Settings → Root Directory** = `ai-service` (so it uses `ai-service/Dockerfile`).
   Builder = Dockerfile (auto-detected).
3. **Variables** — add all of these:
   ```
   DATABASE_URL, SUPABASE_URL, SUPABASE_JWT_SECRET, SUPABASE_SERVICE_ROLE_KEY,
   ANTHROPIC_API_KEY, GROQ_API_KEY, OPENAI_API_KEY,
   R2_ENDPOINT_URL, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET,
   SMTP_HOST=smtp.gmail.com, SMTP_PORT=587, SMTP_USER, SMTP_PASSWORD,
   SMTP_FROM, SMTP_FROM_NAME=HRing
   ```
   Leave `FRONTEND_URL` for step 5. (`SENTRY_DSN` optional.) Also set
   `PORT=8000` explicitly — the Dockerfile binds to `${PORT:-8000}`, and a fixed
   value makes the domain's target port predictable (avoids "Application failed
   to respond").
4. **Settings → Deploy → Health Check Path** = `/health` (Railway waits for a 200
   before marking the deploy live).
5. **Settings → Networking → Generate Domain** → if it asks for a port, enter
   `8000` (matches `PORT` above). Copy the URL, e.g.
   `https://hring-api.up.railway.app`. This is your backend URL.
5. **Run migrations** (one-time). Easiest: from your machine, point Alembic at the
   prod Supabase DB (reachable from anywhere):
   ```bash
   cd ai-service
   DATABASE_URL="<prod DATABASE_URL>" alembic upgrade head
   ```
   (Alternative: paste `supabase/migrations/*.sql` + `alembic/versions/*` SQL into
   the Supabase SQL editor.)
6. Verify: open `https://hring-api.up.railway.app/health` → `{"status":"ok"}`.

## 4. Cloudflare Pages (frontend)

1. Cloudflare → **Workers & Pages → Create → Pages → Connect to Git** → pick the repo.
2. Build settings:
   - **Root directory**: `frontend`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. **Environment variables** (Production):
   ```
   VITE_SUPABASE_URL       = https://<ref>.supabase.co
   VITE_SUPABASE_ANON_KEY  = <anon key>
   VITE_API_URL            = https://hring-api.up.railway.app/api    ← Railway URL + /api
   NODE_VERSION            = 20
   ```
   (`NODE_VERSION=20` matters — Vite 8 needs Node 20+.)
4. **Save and Deploy** → you get `https://hring-frontend.pages.dev` (or your custom domain).

## 5. Wire CORS + auth back together

1. **Railway** → set `FRONTEND_URL = https://hring-frontend.pages.dev` → redeploy.
   (The backend CORS allowlist reads this; without it the browser blocks API calls.)
2. **Supabase → Authentication → URL Configuration** → set **Site URL** to the Pages
   URL and add it to **Redirect URLs** (so email confirmation / password reset links
   point at production).

## 6. Smoke test

1. Open the Pages URL → register / log in.
2. Create a job → generate an invite link → open it in an incognito window.
3. Upload a résumé, record/answer a question, submit.
4. Confirm: questions generate, the video lands in R2, the result evaluates, the
   recruiter results page shows scores.

## Notes

- **No cold starts** on Railway (that's why it's the backend host). Pages + R2 +
  Supabase free tiers cover the rest.
- **Costs**: Railway Hobby ~$5/mo (usage-based). Everything else free-tier.
- **Redeploys**: push to `main` → Railway and Pages auto-build.
- **CORS errors** after deploy almost always mean `FRONTEND_URL` (Railway) or
  `VITE_API_URL` (Pages) is wrong — check those first.
