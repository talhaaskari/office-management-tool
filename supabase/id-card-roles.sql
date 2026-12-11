-- ─────────────────────────────────────────────────────────────
-- Peace Staff — ID-card live roles (admin-controlled)
-- Paste into Supabase Dashboard → SQL Editor → New query → Run
-- ─────────────────────────────────────────────────────────────
-- One column on the single workspace_settings row: which of the 10
-- ID-card roles are live in "Make Your Card" (comma-separated job
-- keys, e.g. 'developer,hr'). Default (null/empty) = Developer only.
-- The app reads it with the rest of the branding row and syncs it
-- live to every device; the admin toggles it in Branding & Theme.
-- Running this file makes the setting apply for everyone. Until then,
-- the admin's choice is kept on their own device only (localStorage)
-- and the admin panel says so plainly — nothing breaks and no error
-- is shown.

alter table workspace_settings
  add column if not exists id_card_roles_live text;
