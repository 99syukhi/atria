-- Atria part 4: more than one study, and exams linked to a course.
-- Only adds things. Safe to run more than once.

create table if not exists public.studies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  -- credits for the whole study, if you know them. Otherwise Atria adds up the courses.
  credits real check (credits > 0 and credits <= 10000),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index if not exists studies_user on public.studies (user_id);
alter table public.studies enable row level security;
revoke all on public.studies from anon;
grant select, insert, update, delete on public.studies to authenticated;

-- A course without a study belongs to your first one.
alter table public.subjects add column if not exists study_id uuid;
alter table public.tasks add column if not exists subject_id uuid;
create index if not exists subjects_study on public.subjects (study_id);
create index if not exists tasks_subject on public.tasks (subject_id);

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'studies' and policyname = 'own rows') then
    create policy "own rows" on public.studies for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
  end if;
  -- Deleting a study keeps its courses, and deleting a course keeps its exams in the planner.
  if not exists (select 1 from pg_constraint where conname = 'subjects_study_fk') then
    alter table public.subjects add constraint subjects_study_fk
      foreign key (study_id, user_id) references public.studies (id, user_id) on delete set null (study_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'tasks_subject_fk') then
    alter table public.tasks add constraint tasks_subject_fk
      foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id);
  end if;
end $$;
