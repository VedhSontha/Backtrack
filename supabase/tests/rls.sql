-- Row-level security check. Runs inside a transaction and rolls back, leaving no data.
-- Each assertion raises NOTICE 'PASS: ...' or an exception 'FAIL: ...'.
begin;

insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-b@test.local');

-- act as user A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
insert into public.subjects (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'A subject');
insert into public.stacks (slug, subject_id, title, snapshot) values ('a-stack-rls', '00000000-0000-0000-0000-0000000000c1', 'A stack', '{}');

do $$ begin
  if (select count(*) from public.subjects) = 1 then raise notice 'PASS: owner sees own subject';
  else raise exception 'FAIL: owner cannot see own subject'; end if;
end $$;

-- act as user B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
do $$ begin
  if (select count(*) from public.subjects) = 0 then raise notice 'PASS: user B cannot see user A subjects';
  else raise exception 'FAIL: user B can see user A subjects'; end if;
  if (select count(*) from public.stacks where slug = 'a-stack-rls') = 1 then raise notice 'PASS: user B can read published stack';
  else raise exception 'FAIL: user B cannot read published stack'; end if;
end $$;
do $$ begin
  update public.stacks set title = 'hijacked' where slug = 'a-stack-rls';
  if (select title from public.stacks where slug = 'a-stack-rls') = 'A stack' then raise notice 'PASS: user B cannot edit user A stack';
  else raise exception 'FAIL: user B edited user A stack'; end if;
end $$;

-- act as a logged-out visitor
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ begin
  if (select count(*) from public.subjects) = 0 then raise notice 'PASS: anon cannot see subjects';
  else raise exception 'FAIL: anon can see subjects'; end if;
  if (select count(*) from public.stacks where slug = 'a-stack-rls') = 1 then raise notice 'PASS: anon can read published stack';
  else raise exception 'FAIL: anon cannot read published stack'; end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
do $$ begin
  if (select count(*) from public.ai_cache) = 0 then raise notice 'PASS: ai_cache hidden from users';
  else raise exception 'FAIL: ai_cache visible to users'; end if;
end $$;

-- v3: AI usage is server-only; pilot runs are visible only to the pilot's organiser.
do $$ begin
  begin
    insert into public.ai_usage (user_id, day, count) values ('00000000-0000-0000-0000-00000000000a', current_date, 0);
    raise exception 'FAIL: user can write ai_usage';
  exception when insufficient_privilege then raise notice 'PASS: user cannot write ai_usage';
  end;
  begin
    perform public.bump_ai_usage('00000000-0000-0000-0000-00000000000a');
    raise exception 'FAIL: user can call bump_ai_usage';
  exception when insufficient_privilege then raise notice 'PASS: user cannot call bump_ai_usage';
  end;
end $$;
insert into public.maps (id, subject_id, title) values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c1', 'A map');
insert into public.pilots (id, map_id, title, code) values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000d1', 'Pilot', 'RLSCODE1');
reset role;
insert into public.pilot_runs (pilot_id, participant_label, user_id) values ('00000000-0000-0000-0000-0000000000e1', 'P1', '00000000-0000-0000-0000-00000000000b');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
do $$ begin
  if (select count(*) from public.pilot_runs) = 1 then raise notice 'PASS: organiser sees pilot runs';
  else raise exception 'FAIL: organiser cannot see pilot runs'; end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
do $$ begin
  if (select count(*) from public.pilot_runs) = 0 then raise notice 'PASS: participant cannot read pilot runs directly';
  else raise exception 'FAIL: participant can read pilot runs'; end if;
  if (select count(*) from public.pilots) = 0 then raise notice 'PASS: participant cannot read pilot answer keys';
  else raise exception 'FAIL: participant can read pilots'; end if;
end $$;

rollback;
