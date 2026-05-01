-- HRing application tables
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query)

-- Enums
create type user_role as enum ('recruiter', 'admin');
create type job_status as enum ('draft', 'active', 'closed');
create type interview_status as enum ('not_started', 'in_progress', 'submitted', 'expired', 'failed');
create type processing_status as enum ('pending', 'done', 'failed');

-- profiles (linked to auth.users via trigger)
create table if not exists public.profiles (
  id          uuid primary key,
  full_name   text not null default '',
  role        user_role not null default 'recruiter',
  created_at  timestamptz default now()
);

-- candidates
create table if not exists public.candidates (
  id           uuid primary key default gen_random_uuid(),
  full_name    text not null,
  email        text not null,
  resume_url   text,
  parsed_resume jsonb,
  created_at   timestamptz default now()
);

-- jobs
create table if not exists public.jobs (
  id              uuid primary key default gen_random_uuid(),
  recruiter_id    uuid not null references public.profiles(id),
  title           text not null,
  description     text not null,
  required_skills text[] not null default '{}',
  deadline        timestamptz,
  status          job_status not null default 'draft',
  created_at      timestamptz default now()
);

-- interviews
create table if not exists public.interviews (
  id                  uuid primary key default gen_random_uuid(),
  job_id              uuid not null references public.jobs(id),
  candidate_id        uuid references public.candidates(id),
  invitation_token    text not null unique,
  status              interview_status not null default 'not_started',
  processing_status   processing_status not null default 'pending',
  consent_accepted_at timestamptz,
  started_at          timestamptz,
  submitted_at        timestamptz
);

-- questions
create table if not exists public.questions (
  id               uuid primary key default gen_random_uuid(),
  interview_id     uuid not null references public.interviews(id),
  "order"          integer not null,
  text             text not null,
  type             text not null,
  expected_signals jsonb not null default '[]'
);

-- responses
create table if not exists public.responses (
  id              uuid primary key default gen_random_uuid(),
  question_id     uuid not null references public.questions(id),
  video_url       text,
  transcript      text,
  text_answer     text,
  submitted_at    timestamptz default now(),
  relevance_score text,
  clarity_score   text,
  depth_score     text,
  evidence        text,
  justification   text
);

-- evaluations
create table if not exists public.evaluations (
  id                      uuid primary key default gen_random_uuid(),
  interview_id            uuid not null unique references public.interviews(id),
  technical_score         float,
  communication_score     float,
  experience_score        float,
  overall_score           float,
  summary                 text,
  strengths               text[] not null default '{}',
  weaknesses              text[] not null default '{}',
  per_question_breakdown  jsonb not null default '{}',
  created_at              timestamptz default now()
);

-- Index for fast candidate ranking
create index if not exists idx_evaluations_overall_score
  on public.evaluations(interview_id, overall_score desc);

-- Tell Alembic this migration is already applied
create table if not exists public.alembic_version (
  version_num text not null primary key
);
insert into public.alembic_version (version_num) values ('fdc0dcdae5ed') on conflict do nothing;
