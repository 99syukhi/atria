-- Atria part 5: credits (EC) per exam, report or other part.
-- Only adds things. Safe to run more than once.
alter table public.course_parts add column if not exists credits real check (credits between 0 and 1000);
