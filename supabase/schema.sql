-- ─────────────────────────────────────────────────────────────
-- Peace Staff portal — Supabase schema (v1)
-- Paste this into Supabase Dashboard → SQL Editor → New query → Run
-- ─────────────────────────────────────────────────────────────

-- 1) profiles: one row per staff member, linked to Supabase Auth
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  title text not null default 'Staff',
  role text not null default 'staff' check (role in ('admin', 'core', 'staff')),
  email text not null,
  phone text, -- phone / WhatsApp, optional (admin-editable; see staff-details.sql)
  permissions jsonb, -- null = use role preset; object = per-member overrides
  must_change_password boolean not null default false,
  created_at timestamptz not null default now()
);

-- 1a) employee verifications: minimal PUBLIC table for QR ID-card
-- checks (see employee-verification.sql). PRIVACY: ONLY id, name,
-- title, staff_id, photo_url, status, updated_at — NO email, NO
-- phone, NO role, NO other profile fields. A trigger on profiles
-- keeps it in sync: new profile → active row; edit → name/title/
-- staff_id refresh; delete → row kept, status flips to 'inactive'.
create table if not exists employee_verifications (
  id uuid primary key,
  name text not null,
  title text not null default 'Staff',
  staff_id integer,
  photo_url text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  updated_at timestamptz not null default now()
);

-- Anyone (signed out or signed in) may READ this table — that is
-- the point of the public verify page. Deliberately NO write
-- policies: only the SECURITY DEFINER sync trigger below (and the
-- dashboard / service role) can write to it.
alter table employee_verifications enable row level security;

drop policy if exists "employee verifications public read" on employee_verifications;
create policy "employee verifications public read" on employee_verifications
  for select to anon, authenticated
  using (true);

create or replace function public.sync_employee_verification()
returns trigger language plpgsql security definer as $$
begin
  if (tg_op = 'DELETE') then
    -- keep the row, mark the person as no longer employed
    update public.employee_verifications
      set status = 'inactive', updated_at = now()
      where id = old.id;
    return old;
  end if;

  -- INSERT or UPDATE: upsert name/title/staff_id, keep existing status
  -- (profiles has no status column) and leave photo_url untouched.
  insert into public.employee_verifications (id, name, title, staff_id, status, updated_at)
  values (
    new.id,
    coalesce(new.name, 'Staff'),
    coalesce(new.title, 'Staff'),
    new.staff_id,
    'active',
    now()
  )
  on conflict (id) do update set
    name = excluded.name,
    title = excluded.title,
    staff_id = excluded.staff_id,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists sync_employee_verification on profiles;
create trigger sync_employee_verification
  after insert or update or delete on profiles
  for each row execute function public.sync_employee_verification();

-- Backfill: no-op on a fresh install (profiles is empty here);
-- the trigger above mirrors the seed admin insert below.
insert into employee_verifications (id, name, title, staff_id, status, updated_at)
select id, name, title, staff_id, 'active', now() from profiles
on conflict (id) do update set
  name = excluded.name,
  title = excluded.title,
  staff_id = excluded.staff_id,
  status = 'active',
  updated_at = now();

-- 2) tasks
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  project text not null,
  title text not null,
  detail text not null default '',
  assignee_id uuid references profiles(id) on delete set null,
  priority text not null default 'Medium',
  status text not null default 'todo',
  progress int not null default 0 check (progress between 0 and 100),
  due_date date,
  created_at timestamptz not null default now()
);

-- 3) task notes
create table if not exists task_notes (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  text text not null,
  created_at timestamptz not null default now()
);

-- 4) announcements
create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references profiles(id) on delete set null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- 5) announcement read receipts (per user)
create table if not exists announcement_reads (
  announcement_id uuid not null references announcements(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

-- 6) suggestions (anonymous by design — no user link stored)
create table if not exists suggestions (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  text text not null,
  created_at timestamptz not null default now()
);

-- 7) daily reports
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  date date not null,
  work text not null,
  blockers text not null default '',
  created_at timestamptz not null default now()
);

-- 8) projects: each project has its OWN team, and a Project Manager has
-- a different team per project (see project_members below)
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  status text not null default 'active' check (status in ('active', 'paused', 'done')),
  deadline date,
  pm_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 9) project members: each project's OWN team
create table if not exists project_members (
  project_id uuid not null references projects(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- tasks can optionally belong to a project (free-text tasks.project stays)
alter table tasks add column if not exists project_id uuid references projects(id) on delete set null;

-- ─────────────────────────────────────────────────────────────
-- Helpers: SECURITY DEFINER so RLS policies can check membership
-- without tripping over RLS themselves.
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
-- Row Level Security: this is an internal trusted portal.
-- Any signed-in staff member can read/write; the app's own
-- permission system (roles + per-member toggles) gates the UI.
-- ─────────────────────────────────────────────────────────────
alter table profiles enable row level security;
alter table tasks enable row level security;
alter table task_notes enable row level security;
alter table announcements enable row level security;
alter table announcement_reads enable row level security;
alter table suggestions enable row level security;
alter table reports enable row level security;
alter table projects enable row level security;
alter table project_members enable row level security;

drop policy if exists "staff full access" on profiles;
drop policy if exists "staff full access" on tasks;
drop policy if exists "staff full access" on task_notes;
drop policy if exists "staff full access" on announcements;
drop policy if exists "staff full access" on announcement_reads;
drop policy if exists "staff full access" on suggestions;
drop policy if exists "staff full access" on reports;

create policy "staff full access" on profiles          for all to authenticated using (true) with check (true);
create policy "staff full access" on tasks             for all to authenticated using (true) with check (true);
create policy "staff full access" on task_notes        for all to authenticated using (true) with check (true);
create policy "staff full access" on announcements    for all to authenticated using (true) with check (true);
create policy "staff full access" on announcement_reads for all to authenticated using (true) with check (true);
create policy "staff full access" on suggestions       for all to authenticated using (true) with check (true);
create policy "staff full access" on reports           for all to authenticated using (true) with check (true);

-- Projects are visible only to their own people — the admin, the
-- project's PM, and its members. Only the admin creates or deletes
-- projects; the PM manages their own project's team.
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
-- Realtime: projects + project_members join the supabase_realtime
-- publication so the app's live channel sees their changes.
-- Safe to re-run: tables already in the publication are skipped.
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

-- ─────────────────────────────────────────────────────────────
-- Example: seed the first admin profile. Create the user first in
-- Dashboard → Authentication → Users → "Add user" (check
-- "Auto Confirm user"), then run this, replacing the values.
-- Repeat the insert for each team member.
-- ─────────────────────────────────────────────────────────────
insert into profiles (id, name, title, role, email)
select id, 'Your Name', 'Administrator', 'admin', email from auth.users where email = 'admin@company.internal'
on conflict (id) do update set name = excluded.name, title = excluded.title, role = excluded.role;

-- Verify: all 9 tables exist, projects tables have their 7 policies,
-- and tasks carries project_id
select table_name from information_schema.tables
where table_name in ('profiles', 'tasks', 'task_notes', 'announcements', 'announcement_reads', 'suggestions', 'reports', 'projects', 'project_members')
order by table_name;

select policyname, cmd from pg_policies
where tablename in ('projects', 'project_members')
order by tablename, policyname;

select 'projects' as table_name, count(*) as rows from projects
union all
select 'project_members', count(*) from project_members;

select column_name from information_schema.columns
where table_name = 'tasks' and column_name = 'project_id';

-- Verify: employee_verifications exists with its public-read policy
select table_name from information_schema.tables
where table_name = 'employee_verifications';

select policyname, cmd, roles from pg_policies
where tablename = 'employee_verifications';

select 'employee_verifications' as table_name, count(*) as rows from employee_verifications;
