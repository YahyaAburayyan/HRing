-- Enable Row Level Security on job_questions.
--
-- All other application tables already have RLS enabled.
-- job_questions was created later via Alembic and was missed.
--
-- No policies are added: RLS with no policies = deny all PostgREST access via
-- the anon / authenticated keys exposed in the frontend bundle.
-- FastAPI uses the service-role key (bypassrls privilege) so the backend is
-- unaffected.
--
-- Run in: Supabase Dashboard → SQL Editor → New query

ALTER TABLE public.job_questions ENABLE ROW LEVEL SECURITY;
