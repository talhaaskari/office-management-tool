-- ─────────────────────────────────────────────────────────────
-- Peace Staff — staff ID numbers for ID cards (start at 1000)
-- Paste into Supabase Dashboard → SQL Editor → New query → Run
-- ─────────────────────────────────────────────────────────────
-- One integer column on profiles: the member's staff ID number.
-- The app assigns it the first time a member opens "My ID Card":
--   * if the member already has one, it is kept as-is;
--   * otherwise the next number = highest existing staff_id + 1,
--     minimum 1000 — so the first new card is PS-1000.
-- The unique index stops two members ever getting the same number
-- (the app retries with the next number on a clash).
-- Until this file has run, the portal still shows a computed ID in
-- the card preview, but it is NOT saved — the member gets a fresh
-- number on the next visit. Nothing else breaks.

alter table profiles
  add column if not exists staff_id integer;

create unique index if not exists profiles_staff_id_unique
  on profiles (staff_id);
