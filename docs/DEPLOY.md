# Deploying HRing to Render (free tier)

## Prerequisites

- Supabase project (see [BACKUPS.md](BACKUPS.md) for the data model that lives there)
- Cloudflare R2 bucket (or any S3-compatible store with public-read disabled)
- Render account
- Gmail account with an App Password (for invitation / submission emails). Leave blank to disable email.

## Steps

1. **Push to GitHub.** Render reads from a Git remote, so the repo must be on GitHub.

2. **New Blueprint** in Render: New + → Blueprint → connect your GitHub repo. It picks up `render.yaml` and proposes two services: `hring-api` and `hring-frontend`.

3. **Fill in secrets** on each service. The Blueprint marks every secret as `sync: false`, so Render won't deploy until they're set:
   - **hring-api**: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`, the four `R2_*` vars, `FRONTEND_URL` (your Render frontend URL), `SMTP_USER`/`SMTP_PASSWORD`/`SMTP_FROM`. Optional: `SENTRY_DSN`.
   - **hring-frontend**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Optional: `VITE_SENTRY_DSN`.

4. **Hit Apply.** Render builds both Dockerfiles, deploys the API to `https://hring-api.onrender.com` and the static site to `https://hring-frontend.onrender.com`.

5. **Wire CORS.** Set `FRONTEND_URL` on the API service to the frontend's URL (Render shows it after the first deploy). Redeploy.

6. **Run migrations.** From the Render shell on `hring-api`:
   ```bash
   alembic upgrade head
   ```
   Or apply the SQL by hand in Supabase's SQL editor (`supabase/migrations/*.sql` + `ai-service/alembic/versions/*.py`).

## Free-tier caveats

Render free instances sleep after ~15 minutes of inactivity. First request after sleep takes ~30s while the container cold-starts.

**Cron-warmer workaround**: schedule a free hourly cron (or use UptimeRobot) to GET `https://hring-api.onrender.com/health` every 10 minutes during business hours.

## Monitoring

If you set `SENTRY_DSN` on the API and `VITE_SENTRY_DSN` on the frontend, errors automatically ship to Sentry. The SDK no-ops without the DSN, so leaving them blank is fine.

`/health` returns 200 and is the Render health check — don't break it.
