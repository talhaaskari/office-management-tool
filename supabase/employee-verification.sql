-- ─────────────────────────────────────────────────────────────
-- Peace Staff — Public QR employee verification
-- Paste into Supabase Dashboard → SQL Editor → New query → Run
--
-- Adds a minimal PUBLIC table (`employee_verifications`) that the
-- ID-card QR verify page reads. Scanning a card opens the verify
-- page, which looks the id up here and shows name / title /
-- staff ID / photo and whether the person is still employed.
--
-- PRIVACY: this table holds ONLY id, name, title, staff_id,
-- photo_url, status and updated_at. NO email, NO phone, NO role,
-- NO permissions, NO other profile fields — ever. The sync
-- trigger below copies name/title/staff_id only; photo_url stays
-- NULL unless set separately (profiles has no photo column).
-- Staff ID is public-safe: it is printed on the card itself.
--
-- A trigger on profiles keeps the table in sync automatically:
-- new profile → active row; profile edited → name/title refresh;
-- profile deleted → row KEPT but status flips to 'inactive', so
-- the verify page can say "No longer employed" instead of
-- "not found".
--
-- Run order: INDEPENDENT of projects.sql / theme-colors.sql /
-- staff-details.sql — it touches only profiles + its own table,
-- so it can run before or after any of them, in any order.
-- schema.sql (fresh install) already includes all of this.
--
-- SAFE TO RE-RUN: `if not exists` / `drop ... if exists` /
-- `create or replace` guards throughout; the backfill upserts.
-- UNTIL THIS RUNS: the verify page shows "Verification
-- unavailable" — the rest of the portal works exactly as before.
-- Nothing crashes.
-- ─────────────────────────────────────────────────────────────

-- 1) the public table: id matches profiles.id one-to-one
create table if not exists employee_verifications (
  id uuid primary key,
  name text not null,
  title text not null default 'Staff',
  staff_id integer,
  photo_url text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  updated_at timestamptz not null default now()
);

-- Migration for installs that ran an older version of this file:
-- add the staff_id column (safe to re-run).
alter table employee_verifications
  add column if not exists staff_id integer;

-- ─────────────────────────────────────────────────────────────
-- Row Level Security: anyone (signed out or signed in) may READ
-- this table — that is the whole point of the public verify page.
-- There are deliberately NO write policies for anon or
-- authenticated: only the SECURITY DEFINER sync trigger below
-- (and the dashboard / service role) can write to it.
-- ─────────────────────────────────────────────────────────────
alter table employee_verifications enable row level security;

drop policy if exists "employee verifications public read" on employee_verifications;
create policy "employee verifications public read" on employee_verifications
  for select to anon, authenticated
  using (true);

-- ─────────────────────────────────────────────────────────────
-- Sync trigger: mirror profiles into employee_verifications.
-- SECURITY DEFINER so it writes past the table's RLS (which has
-- no write policies by design).
-- ─────────────────────────────────────────────────────────────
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

  -- INSERT or UPDATE: upsert name/title/staff_id, keep existing
  -- status (profiles has no status column, so nothing here can
  -- signal a status change) and leave photo_url untouched.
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

-- ─────────────────────────────────────────────────────────────
-- Backfill: one active row per existing profile.
-- Safe to re-run: on conflict it refreshes name/title/staff_id
-- and re-activates the row.
-- ─────────────────────────────────────────────────────────────
insert into employee_verifications (id, name, title, staff_id, status, updated_at)
select id, name, title, staff_id, 'active', now() from profiles
on conflict (id) do update set
  name = excluded.name,
  title = excluded.title,
  staff_id = excluded.staff_id,
  status = 'active',
  updated_at = now();

-- Verify: table + its 7 columns only, the 1 public-read policy,
-- the trigger, and one row per profile
select table_name from information_schema.tables
where table_name = 'employee_verifications';

select column_name, data_type from information_schema.columns
where table_name = 'employee_verifications'
order by ordinal_position;

select policyname, cmd, roles from pg_policies
where tablename = 'employee_verifications';

select trigger_name, event_manipulation, action_timing
from information_schema.triggers
where event_object_table = 'profiles'
  and trigger_name = 'sync_employee_verification';

select 'employee_verifications' as table_name, count(*) as rows from employee_verifications
union all
select 'profiles', count(*) from profiles;
