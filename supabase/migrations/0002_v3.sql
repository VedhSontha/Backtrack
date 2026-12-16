-- Backtrack v3: server-only AI usage, retention reviews, pilot mode.
-- Safe to run more than once.

-- 1. AI usage is server-only (students must not be able to reset their own daily count).
drop policy if exists own_rows on public.ai_usage;

create or replace function public.bump_ai_usage(p_user uuid)
returns int
language sql
security definer
set search_path = public
as $$
  insert into public.ai_usage (user_id, day, count)
  values (p_user, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set count = public.ai_usage.count + 1
  returning count;
$$;
revoke all on function public.bump_ai_usage(uuid) from public, anon, authenticated;
grant execute on function public.bump_ai_usage(uuid) to service_role;

-- 2. Retention reviews (spaced checks on understood concepts).
alter table public.mastery add column if not exists review_due timestamptz;
alter table public.mastery add column if not exists review_step int not null default 0;
create index if not exists mastery_review_due on public.mastery (user_id, review_due);

-- 3. Pilot mode: an organiser runs a small before/after study with anonymous participants.
create table if not exists public.pilots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  map_id uuid not null references public.maps on delete cascade,
  title text not null,
  code text not null unique,
  test_a jsonb not null default '[]'::jsonb,
  test_b jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft','open','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.pilot_runs (
  id uuid primary key default gen_random_uuid(),
  pilot_id uuid not null references public.pilots on delete cascade,
  participant_label text not null,
  user_id uuid not null references auth.users on delete cascade,
  participant_map_id uuid references public.maps on delete set null,
  stage text not null default 'pre' check (stage in ('pre','diagnose','lesson','teach','post','feedback','done')),
  target_node text,
  pre jsonb,
  post jsonb,
  root_node text,
  root_name text,
  confident_misconceptions jsonb not null default '[]'::jsonb,
  feedback jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (pilot_id, participant_label),
  unique (pilot_id, user_id)
);

alter table public.pilots enable row level security;
alter table public.pilot_runs enable row level security;

drop policy if exists own_rows on public.pilots;
create policy own_rows on public.pilots for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Organisers can read the runs of their own pilots. Participants have no direct access:
-- every participant read/write goes through server actions that check the pilot code.
drop policy if exists organiser_reads on public.pilot_runs;
create policy organiser_reads on public.pilot_runs for select to authenticated
  using (exists (select 1 from public.pilots p where p.id = pilot_id and p.user_id = auth.uid()));
