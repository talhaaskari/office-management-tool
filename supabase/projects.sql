-- Peace Staff — Projects (run once in Supabase → SQL Editor)
--
-- Projects are SEPARATE: each project has its OWN team, and a Project
-- Manager has a different team per project. A project links its members
-- in project_members; tasks can optionally point at a project through
-- tasks.project_id (the old free-text tasks.project column stays as-is).
--
-- Run order: schema.sql (fresh install) already includes all of this.
-- On the live project, run ONLY this file — after the deploy, so the app
-- (which tolerates the tables not existing yet) picks them up live.

-- 1) projects
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  status text not null default 'active' check (status in ('active', 'paused', 'done')),
  deadline date,
  pm_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 2) project members: each project's OWN team
create table if not exists project_members (
  project_id uuid not null references projects(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- 3) tasks can optionally belong to a project
alter table tasks add column if not exists project_id uuid references projects(id) on delete set null;

-- ─────────────────────────────────────────────────────────────
-- helpers (same as gamification.sql / leave-requests.sql — safe to re-run)
-- ─────────────────────────────────────────────────────────────
create or replace function public.has_profile()
returns boolean language sql stable security definer as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_project_member(p_id uuid)
returns boolean language sql stable security definer as $$
  select exists (select 1 from public.project_members where project_id = p_id and user_id = auth.uid());
$$;

create or replace function public.is_project_pm(p_id uuid)
returns boolean language sql stable security definer as $$
  select exists (select 1 from public.projects where id = p_id and pm_id = auth.uid());
$$;

-- ─────────────────────────────────────────────────────────────
-- Row Level Security: a project is visible only to its own people —
-- the admin, the project's PM, and its members. Only the admin creates
-- or deletes projects; the PM manages their own project's team.
-- ─────────────────────────────────────────────────────────────
alter table projects enable row level security;
alter table project_members enable row level security;

drop policy if exists "projects read" on projects;
create policy "projects read" on projects
  for select to authenticated
  using (public.is_admin() or public.is_project_pm(id) or public.is_project_member(id));

drop policy if exists "projects create admin" on projects;
create policy "projects create admin" on projects
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "projects update admin or pm" on projects;
create policy "projects update admin or pm" on projects
  for update to authenticated
  using (public.is_admin() or public.is_project_pm(id))
  with check (public.is_admin() or public.is_project_pm(id));

drop policy if exists "projects delete admin" on projects;
create policy "projects delete admin" on projects
  for delete to authenticated
  using (public.is_admin());

drop policy if exists "project members read" on project_members;
create policy "project members read" on project_members
  for select to authenticated
  using (public.is_admin() or public.is_project_pm(project_id) or public.is_project_member(project_id));

drop policy if exists "project members add admin or pm" on project_members;
create policy "project members add admin or pm" on project_members
  for insert to authenticated
  with check (public.is_admin() or public.is_project_pm(project_id));

drop policy if exists "project members remove admin or pm" on project_members;
create policy "project members remove admin or pm" on project_members
  for delete to authenticated
  using (public.is_admin() or public.is_project_pm(project_id));

-- ─────────────────────────────────────────────────────────────
-- Realtime: add both tables to the supabase_realtime publication
-- (same pattern as Taleem's enable-realtime.sql — safe to re-run:
-- tables already in the publication are skipped).
-- ─────────────────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array['projects', 'project_members'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
      raise notice 'Added % to realtime.', t;
    else
      raise notice '% is already in realtime.', t;
    end if;
  end loop;
end $$;

-- Verify: should show the 2 tables, their 7 policies, and row counts (0 on first run)
select table_name from information_schema.tables
where table_name in ('projects', 'project_members');

select policyname, cmd from pg_policies
where tablename in ('projects', 'project_members')
order by tablename, policyname;

select 'projects' as table_name, count(*) as rows from projects
union all
select 'project_members', count(*) from project_members;

select column_name from information_schema.columns
where table_name = 'tasks' and column_name = 'project_id';
