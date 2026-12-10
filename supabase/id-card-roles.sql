-- ─────────────────────────────────────────────────────────────
-- Peace Staff — ID-card live roles (admin-controlled)
-- Paste into Supabase Dashboard → SQL Editor → New query → Run
-- ─────────────────────────────────────────────────────────────
-- One column on the single workspace_settings row: which of the 10
-- ID-card roles are live in "Apna Card Banao" (comma-separated job
-- keys, e.g. 'developer,hr'). Default (null/empty) = Developer only.
-- The app reads it with the rest of the branding row and syncs it
-- live to every device; the admin toggles it in Branding & Theme.
-- Until this file has run, the portal keeps Developer-only and the
-- admin panel says plainly that this file is missing — nothing breaks.

alter table workspace_settings
  add column if not exists id_card_roles_live text;
