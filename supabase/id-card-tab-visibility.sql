-- ─────────────────────────────────────────────────────────────
-- Peace Staff — ID-card tab visibility (admin-controlled)
-- Paste into Supabase Dashboard → SQL Editor → New query → Run
-- ─────────────────────────────────────────────────────────────
-- One column on the single workspace_settings row: whether the
-- "My ID Card" tab is shown in the sidebar at all. Default
-- (null/false) = hidden from everyone, staff and admin alike.
-- The admin turns it on with the "Show ID Card Tab" button in
-- Branding & Theme. The app reads it with the rest of the
-- branding row and syncs it live to every device.
-- Until this file has run, the tab stays hidden and the admin
-- panel says plainly that this file is missing — nothing breaks.

alter table workspace_settings
  add column if not exists id_card_tab_visible boolean default false;
