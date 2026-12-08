-- Atria part 6: classes and shifts that repeat, and the courtyard that grows.
-- Safe to run more than once. Keeps all your data.

-- Every class in a repeating series is its own row, tied together by series_id.
alter table public.tasks add column if not exists series_id uuid;
alter table public.tasks add column if not exists end_time time;
create index if not exists tasks_series on public.tasks (series_id);

-- What you've earned, with the day you got it: {"cat": "2026-12-08"}
alter table public.profiles add column if not exists treasures jsonb not null default '{}' check (jsonb_typeof(treasures) = 'object' and pg_column_size(treasures) < 4000);

-- All your focus minutes ever, without fetching every session.
create or replace function public.focus_total()
returns bigint language sql stable security invoker set search_path = ''
as $$ select coalesce(sum(minutes), 0)::bigint from public.focus_sessions where user_id = (select auth.uid()); $$;
revoke all on function public.focus_total() from public, anon;
grant execute on function public.focus_total() to authenticated;

-- Two new types next to task, assignment, exam and meeting.
alter table public.tasks drop constraint if exists tasks_kind_check;
alter table public.tasks add constraint tasks_kind_check check (kind in ('task', 'assignment', 'exam', 'meeting', 'class', 'shift'));
