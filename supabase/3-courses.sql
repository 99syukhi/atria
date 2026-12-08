-- Atria part 3: courses with blocks, parts, resits and credits.
-- Only adds things, and copies grades you already had. Safe to run more than once.

-- term: "Semester 1". rule: what it takes to pass. state: are all parts known, or added along the way?
alter table public.subjects add column if not exists term text not null default '' check (char_length(term) <= 60);
alter table public.subjects add column if not exists credits real check (credits between 0 and 1000);
alter table public.subjects add column if not exists rule text not null default 'average' check (rule in ('each', 'average', 'minimum', 'blocks'));
alter table public.subjects add column if not exists min_part real check (min_part between 0 and 1000);
alter table public.subjects add column if not exists state text not null default 'ongoing' check (state in ('planned', 'ongoing', 'finished'));

create table if not exists public.course_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null,
  name text not null check (char_length(name) between 1 and 80),
  weight real not null default 1 check (weight > 0 and weight <= 1000),
  position int not null default 0,
  created_at timestamptz not null default now(),
  unique (id, subject_id, user_id),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete cascade
);

-- An exam, report, product... attempts is a list like [{"v": 4.8, "day": "2026-12-01"}, {"v": 6, "day": "2027-01-15"}]
create table if not exists public.course_parts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null,
  block_id uuid,
  name text not null check (char_length(name) between 1 and 120),
  kind text not null default 'number' check (kind in ('number', 'passfail')),
  weight real not null default 1 check (weight > 0 and weight <= 1000),
  position int not null default 0,
  attempts jsonb not null default '[]' check (jsonb_typeof(attempts) = 'array' and pg_column_size(attempts) < 8000),
  created_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete cascade,
  foreign key (block_id, subject_id, user_id) references public.course_blocks (id, subject_id, user_id) on delete cascade
);

create index if not exists course_blocks_user on public.course_blocks (user_id);
create index if not exists course_blocks_subject on public.course_blocks (subject_id);
create index if not exists course_parts_user on public.course_parts (user_id);
create index if not exists course_parts_subject on public.course_parts (subject_id);
create index if not exists course_parts_block on public.course_parts (block_id);

alter table public.course_blocks enable row level security;
alter table public.course_parts enable row level security;
revoke all on public.course_blocks, public.course_parts from anon;
grant select, insert, update, delete on public.course_blocks, public.course_parts to authenticated;

do $$
declare t text;
begin
  foreach t in array array['course_blocks', 'course_parts'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'own rows') then
      execute format(
        'create policy "own rows" on public.%I for all to authenticated
           using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    end if;
  end loop;
end $$;

insert into public.course_parts (id, user_id, subject_id, name, weight, attempts, created_at)
select id, user_id, subject_id, coalesce(nullif(label, ''), 'Grade'), weight, jsonb_build_array(jsonb_build_object('v', value, 'day', day)), created_at
from public.grades
on conflict (id) do nothing;
