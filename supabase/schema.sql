-- Atria database. Paste this whole file into Supabase > SQL Editor and press Run.
-- Safe to run more than once: it never deletes your data.

create table if not exists public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  focus_min int not null default 25 check (focus_min between 1 and 180),
  short_min int not null default 5 check (short_min between 1 and 60),
  long_min int not null default 15 check (long_min between 1 and 90),
  sound boolean not null default true,
  appearance text not null default 'auto' check (appearance in ('auto', 'light', 'dark')),
  timer jsonb check (pg_column_size(timer) < 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  details text not null default '' check (char_length(details) <= 5000),
  space text not null default 'general' check (space in ('school', 'work', 'general')),
  kind text not null default 'task' check (kind in ('task', 'assignment', 'exam', 'meeting')),
  day date,
  time time,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 300),
  body text not null default '' check (char_length(body) <= 100000),
  space text not null default 'general' check (space in ('school', 'work', 'general')),
  important boolean not null default false,
  version int not null default 1,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  url text not null check (url ~* '^https?://' and char_length(url) <= 2000),
  space text not null default 'general' check (space in ('school', 'work', 'general')),
  important boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  plant int not null default 0 check (plant between 0 and 3),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.habit_logs (
  habit_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  primary key (habit_id, day),
  -- a check-in can only belong to a habit of the same person
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  minutes int not null check (minutes between 1 and 180),
  label text not null default '' check (char_length(label) <= 300),
  space text not null default 'general' check (space in ('school', 'work', 'general')),
  ended_at timestamptz not null default now()
);

create index if not exists tasks_user on public.tasks (user_id, day);
create index if not exists notes_user on public.notes (user_id);
create index if not exists links_user on public.links (user_id);
create index if not exists habits_user on public.habits (user_id);
create index if not exists habit_logs_user on public.habit_logs (user_id, day);
create index if not exists focus_sessions_user on public.focus_sessions (user_id, ended_at);

-- Privacy: every table is locked, and each person can only reach their own rows.
do $$
declare t text;
begin
  foreach t in array array['profiles','tasks','notes','links','habits','habit_logs','focus_sessions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Lets a signed-in person delete their own account. Their rows go with it.
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
