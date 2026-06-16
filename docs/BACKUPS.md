# Backups & disaster recovery

## Where the data lives

| Data | Storage | Authoritative source |
|---|---|---|
| Recruiter / candidate accounts | Supabase `auth.users` | Supabase project |
| Application tables (`jobs`, `interviews`, `candidates`, `evaluations`, …) | Supabase Postgres `public.*` | Supabase project |
| Resume PDFs, video answers | Cloudflare R2 (or MinIO in dev) | R2 bucket |

There's no separate "app DB" — Postgres in Supabase is the only one.

## Postgres backups (Supabase managed)

Supabase backs the database up automatically. The retention and cadence depend on the project tier:

| Tier | Daily snapshots | PITR (point-in-time recovery) |
|---|---|---|
| Free | 7 days, daily | not available |
| Pro | 14 days, daily | optional add-on |
| Team / Enterprise | longer | included |

**How to restore**: Supabase Dashboard → Database → **Backups** → pick a date → restore. This creates a new project / database — it does *not* in-place restore the live DB. Plan for a small DNS / config flip if you have to use it.

### Self-managed dump (recommended weekly even on free tier)

Run this against the Supabase pooler URL (the same `DATABASE_URL` the app uses):

```bash
pg_dump "$DATABASE_URL" \
  --no-owner --no-privileges \
  --format=custom \
  --file="hring-$(date +%F).dump"
```

Restore later with:

```bash
pg_restore --no-owner --no-privileges --dbname="$NEW_DATABASE_URL" hring-YYYY-MM-DD.dump
```

Cron this on any always-on host (a tiny VPS or a GitHub Actions schedule) and ship the dumps to R2 / S3 / Backblaze. Keep at least the last 7 daily + 4 weekly + 3 monthly.

## R2 / object storage

Resume PDFs and video answers are write-once. R2 has built-in versioning — enable it in the bucket settings so accidental deletes can be rolled back for ~30 days.

For full disaster recovery, replicate the bucket to a second region or to S3 / Backblaze using `rclone sync` on a weekly schedule.

## Drill, don't hope

Quarterly: restore the most recent dump into a throwaway Supabase project, run the app against it, and confirm logins + job listings work. A backup you've never restored is not a backup.
