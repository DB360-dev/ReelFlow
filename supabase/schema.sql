-- ReelFlow schema
-- Run this in the Supabase SQL editor (Project → SQL Editor → New query).
-- Every table is scoped to auth.uid() via Row Level Security, so one
-- user's videos, channels, and keys are never visible to another user.

-- ---------- channels ----------
create table if not exists channels (
  id text not null,                  -- slug, e.g. "techpulse"
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  color text not null default 'var(--amber)',
  youtube_channel_id text,           -- YouTube channel ID for n8n sync
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table channels enable row level security;

create policy "Users manage their own channels"
  on channels for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- videos ----------
create table if not exists videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_id text not null,
  channel text,
  niche text,
  topic text,
  status text not null default 'topic'
    check (status in ('topic','scripting','voiceover','footage','editing','thumbnail','scheduled','published','blocked')),
  script text,
  voice_file text,
  footage_urls text[] not null default '{}',
  video_file text,
  thumbnail_file text,
  yt_title text,
  yt_description text,
  yt_tags text[] not null default '{}',
  yt_video_id text,
  scheduled_date date,
  views_48h integer,
  ctr numeric(5,2),
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, topic_id)
);

alter table videos enable row level security;

create policy "Users manage their own videos"
  on videos for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- api_keys ----------
-- One row per user. For production, prefer encrypting these at rest
-- (e.g. Supabase Vault) rather than storing them as plain text columns.
create table if not exists api_keys (
  user_id uuid primary key references auth.users (id) on delete cascade,
  openai_api_key text,
  elevenlabs_api_key text,
  youtube_api_key text,
  stock_footage_api_key text,
  updated_at timestamptz not null default now()
);

alter table api_keys enable row level security;

create policy "Users manage their own API keys"
  on api_keys for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- indexes ----------
create index if not exists videos_user_id_idx on videos (user_id);
create index if not exists videos_status_idx on videos (user_id, status);
create index if not exists channels_user_id_idx on channels (user_id);

-- ---------- new user bootstrap ----------
-- Creates an empty api_keys row when someone registers.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.api_keys (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- migrations for existing projects ----------
-- Safe to re-run if you already created tables with the old schema.
alter table channels drop constraint if exists channels_pkey;
alter table channels add column if not exists youtube_channel_id text;
alter table channels add column if not exists last_synced_at timestamptz;
alter table channels add column if not exists created_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'channels_user_id_id_pkey'
  ) then
    alter table channels add constraint channels_user_id_id_pkey primary key (user_id, id);
  end if;
exception
  when others then null;
end $$;

-- ---------- api_keys migrations ----------
-- Add Gemini key column (replaces ElevenLabs, which is no longer used).
alter table api_keys add column if not exists gemini_api_key text;

-- Track which AI provider the user prefers: 'openai' or 'gemini'.
-- Your n8n workflow should read this field to decide which key to use.
alter table api_keys add column if not exists ai_provider text not null default 'openai';


-- ---------- 2026-07-21: idea status + hook/angle columns ----------
alter table videos add column if not exists hook text;
alter table videos add column if not exists angle text;

-- Add 'idea' to the status check constraint
alter table videos drop constraint if exists videos_status_check;
alter table videos add constraint videos_status_check
  check (status in ('idea','approved','topic','scripting','voiceover','footage','editing','thumbnail','scheduled','published','blocked'));
