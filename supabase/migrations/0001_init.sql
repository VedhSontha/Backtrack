-- Backtrack schema. Every user-owned table is locked to its owner with row-level security.
-- Shared stacks are the only rows anyone (including logged-out visitors) can read.

create extension if not exists pgcrypto;

-- profiles ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default 'Student',
  lang text not null default 'en' check (lang in ('en','hi')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- subjects & topics ------------------------------------------------------
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(name) between 1 and 80),
  color text not null default '#5fb37a',
  icon text not null default 'book',
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists subjects_user on public.subjects(user_id);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  subject_id uuid not null references public.subjects on delete cascade,
  title text not null check (length(title) between 1 and 160),
  status text not null default 'not_started' check (status in ('not_started','in_progress','done')),
  position int not null default 0,
  notes text not null default '',
  node_id text,
  created_at timestamptz not null default now()
);
create index if not exists topics_subject on public.topics(subject_id);

-- materials & maps -------------------------------------------------------
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  subject_id uuid not null references public.subjects on delete cascade,
  filename text not null,
  storage_path text,
  text text not null,
  pages int not null default 0,
  content_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists materials_subject on public.materials(subject_id);

create table if not exists public.maps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  subject_id uuid not null references public.subjects on delete cascade,
  title text not null,
  nodes jsonb not null default '[]'::jsonb,
  links jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists maps_subject on public.maps(subject_id);

create table if not exists public.mastery (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  map_id uuid not null references public.maps on delete cascade,
  node_id text not null,
  state text not null check (state in ('untested','green','amber','gap')),
  updated_at timestamptz not null default now(),
  unique (user_id, map_id, node_id)
);
create index if not exists mastery_map on public.mastery(map_id);

-- memory -----------------------------------------------------------------
create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('misconception','strength','preference','session')),
  map_id uuid references public.maps on delete cascade,
  node_id text,
  text text not null,
  weight int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists memories_user on public.memories(user_id);

-- planner ----------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  subject_id uuid references public.subjects on delete set null,
  kind text not null check (kind in ('exam','quiz','deadline')),
  title text not null,
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists events_user_time on public.events(user_id, starts_at);

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  due_date date,
  subject_id uuid references public.subjects on delete set null,
  topic_id uuid references public.topics on delete set null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists todos_user on public.todos(user_id);

-- sharing ----------------------------------------------------------------
create table if not exists public.stacks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  slug text not null unique,
  subject_id uuid not null references public.subjects on delete cascade,
  title text not null,
  description text not null default '',
  tags text[] not null default '{}',
  snapshot jsonb not null,
  copies int not null default 0,
  author_name text not null default 'Student',
  created_at timestamptz not null default now(),
  unique (subject_id)
);

-- teacher & AI features ----------------------------------------------------
create table if not exists public.class_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  map_id uuid references public.maps on delete cascade,
  node_id text,
  question text not null,
  answers jsonb not null,
  result jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.flaw_rounds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  map_id uuid not null references public.maps on delete cascade,
  node_id text not null,
  problem text not null,
  steps jsonb not null,
  flaw_ids text[] not null,
  fixes jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  count int not null default 0,
  primary key (user_id, day)
);

create table if not exists public.ai_cache (
  key text primary key,
  value jsonb not null,
  expires_at timestamptz not null
);

-- row-level security ---------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.materials enable row level security;
alter table public.maps enable row level security;
alter table public.mastery enable row level security;
alter table public.memories enable row level security;
alter table public.events enable row level security;
alter table public.todos enable row level security;
alter table public.stacks enable row level security;
alter table public.class_answers enable row level security;
alter table public.flaw_rounds enable row level security;
alter table public.ai_usage enable row level security;
alter table public.ai_cache enable row level security; -- no policies: server (service role) only

drop policy if exists own_profile on public.profiles;
create policy own_profile on public.profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['subjects','topics','materials','maps','mastery','memories','events','todos','class_answers','flaw_rounds','ai_usage']
  loop
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- flaw_rounds: the browser must never read the planted answers. Only the server (service role) reads them.
drop policy if exists own_rows on public.flaw_rounds;

drop policy if exists stacks_public_read on public.stacks;
create policy stacks_public_read on public.stacks for select to anon, authenticated using (true);
drop policy if exists stacks_owner_write on public.stacks;
create policy stacks_owner_write on public.stacks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- copying a stack bumps a public counter without giving write access
create or replace function public.increment_stack_copies(p_slug text)
returns void language sql security definer set search_path = public as $$
  update public.stacks set copies = copies + 1 where slug = p_slug;
$$;
revoke all on function public.increment_stack_copies(text) from public;
grant execute on function public.increment_stack_copies(text) to authenticated;

-- storage: private bucket, files under {user_id}/...
insert into storage.buckets (id, name, public) values ('materials', 'materials', false)
  on conflict (id) do nothing;
drop policy if exists materials_own on storage.objects;
create policy materials_own on storage.objects for all to authenticated
  using (bucket_id = 'materials' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'materials' and (storage.foldername(name))[1] = auth.uid()::text);

-- every new auth user (email or anonymous guest) gets a profile row
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), case when new.is_anonymous then 'Guest' else 'Student' end))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
