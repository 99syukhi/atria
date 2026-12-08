-- Atria part 2: rich notes, projects and grades.
-- Only adds things. Safe to run more than once.

alter table public.notes add column if not exists doc jsonb check (pg_column_size(doc) < 2000000);

-- Grades can go up to 10, 20, 100 or whatever a school uses.
alter table public.profiles add column if not exists grade_max real not null default 10 check (grade_max between 1 and 1000);
alter table public.profiles add column if not exists grade_pass real not null default 5.5 check (grade_pass between 0 and 1000);

-- A project is a note with a status and a deadline.
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 300),
  body text not null default '' check (char_length(body) <= 100000),
  doc jsonb check (pg_column_size(doc) < 2000000),
  space text not null default 'general' check (space in ('school', 'work', 'general')),
  status text not null default 'active' check (status in ('active', 'paused', 'done')),
  due date,
  version int not null default 1,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null,
  label text not null default '' check (char_length(label) <= 120),
  value real not null check (value between 0 and 1000),
  weight real not null default 1 check (weight > 0 and weight <= 100),
  day date not null,
  created_at timestamptz not null default now(),
  -- a grade can only belong to a subject of the same person
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete cascade
);

create index if not exists projects_user on public.projects (user_id);
create index if not exists subjects_user on public.subjects (user_id);
create index if not exists grades_user on public.grades (user_id);
create index if not exists grades_subject on public.grades (subject_id);

alter table public.projects enable row level security;
alter table public.subjects enable row level security;
alter table public.grades enable row level security;
revoke all on public.projects, public.subjects, public.grades from anon;
grant select, insert, update, delete on public.projects, public.subjects, public.grades to authenticated;

do $$
declare t text;
begin
  foreach t in array array['projects', 'subjects', 'grades'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'own rows') then
      execute format(
        'create policy "own rows" on public.%I for all to authenticated
           using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    end if;
  end loop;
end $$;
