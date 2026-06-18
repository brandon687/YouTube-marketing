-- Auto Mate Drive — Shorts Dashboard schema
-- Run this in the Supabase SQL editor, then set SUPABASE_URL + SUPABASE_SECRET_KEY.
-- The app works without this (local JSON file); this is only for remote persistence.

create extension if not exists "pgcrypto";

-- The pipeline: every Short as it moves idea -> posted.
create table if not exists shorts (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  hook          text default '',
  format        text default 'pov',      -- pov | vs | detail | ownership | scene | trend | story
  status        text default 'idea',     -- idea | scripted | filmed | edited | scheduled | posted
  subject       text default '2026 BMW M4 Comp xDrive',
  hashtags      text default '',
  notes         text default '',
  url           text default '',
  scheduled_for timestamptz,
  posted_at     timestamptz,
  views         integer default 0,
  likes         integer default 0,
  comments      integer default 0,
  shares        integer default 0,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- Reusable proven hooks.
create table if not exists hooks (
  id          uuid primary key default gen_random_uuid(),
  text        text not null,
  category    text default '',
  rating      text default 'ok',          -- winner | ok | flop
  notes       text default '',
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- Channel growth over time.
create table if not exists snapshots (
  id           uuid primary key default gen_random_uuid(),
  captured_at  timestamptz default now(),
  subscribers  integer default 0,
  total_views  integer default 0,
  note         text default '',
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

create index if not exists shorts_status_idx on shorts (status);
create index if not exists shorts_created_idx on shorts (created_at desc);
create index if not exists snapshots_captured_idx on snapshots (captured_at);
