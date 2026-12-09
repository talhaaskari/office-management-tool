-- ─────────────────────────────────────────────────────────────
-- Peace Staff — Staff phone numbers on profiles
-- Paste into Supabase Dashboard → SQL Editor → New query → Run
--
-- Adds `phone` to profiles so the admin can store/edit a member's
-- phone/WhatsApp from Staff Management → Edit. (Until now the phone
-- was only collected on the approval request — pending_approvals —
-- and never carried onto the profile.)
--
-- SAFE TO RE-RUN: `if not exists` guard.
-- UNTIL THIS RUNS: editing name, job title and role still works —
-- the app saves those and shows a plain warning that the phone
-- wasn't stored. Nothing crashes.
-- ─────────────────────────────────────────────────────────────

alter table profiles
  add column if not exists phone text; -- phone / WhatsApp, optional

-- verify
select column_name, data_type
from information_schema.columns
where table_name = 'profiles' and column_name = 'phone';
