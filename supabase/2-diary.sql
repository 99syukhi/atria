-- Atria part 2: rich notes and diaries.
-- Only adds things. Safe to run more than once.

alter table public.notes add column if not exists doc jsonb check (pg_column_size(doc) < 2000000);

create table if not exists public.diaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  kind text not null default 'daily' check (kind in ('daily', 'gratitude', 'dreams', 'travel', 'reading', 'free')),
  cover text not null default 'clay' check (char_length(cover) <= 20),
  paper text not null default 'lined' check (paper in ('lined', 'dotted', 'grid', 'plain')),
  font text not null default 'caveat' check (char_length(font) <= 20),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  diary_id uuid not null,
  day date not null,
  title text not null default '' check (char_length(title) <= 300),
  body text not null default '' check (char_length(body) <= 100000),
  doc jsonb check (pg_column_size(doc) < 2000000),
  version int not null default 1,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  -- a page can only be in a diary of the same person
  foreign key (diary_id, user_id) references public.diaries (id, user_id) on delete cascade
);

create index if not exists diaries_user on public.diaries (user_id);
create index if not exists diary_entries_user on public.diary_entries (user_id);
create index if not exists diary_entries_diary on public.diary_entries (diary_id, day);

alter table public.diaries enable row level security;
alter table public.diary_entries enable row level security;
revoke all on public.diaries, public.diary_entries from anon;
grant select, insert, update, delete on public.diaries, public.diary_entries to authenticated;

do $$
declare t text;
begin
  foreach t in array array['diaries', 'diary_entries'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'own rows') then
      execute format(
        'create policy "own rows" on public.%I for all to authenticated
           using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    end if;
  end loop;
end $$;
