-- ─────────────────────────────────────────────────────────────
-- Peace Staff — Custom theme colors (admin-only, global)
-- Paste into Supabase Dashboard → SQL Editor → New query → Run
--
-- Adds two columns to workspace_settings for the admin's custom
-- Primary + Accent colors (#rrggbb). When theme_accent = 'custom'
-- the portal derives its whole accent palette from these two values.
-- Picking a preset accent clears them back to null.
--
-- SAFE TO RE-RUN: `if not exists` guards both columns.
-- UNTIL THIS RUNS: presets (Cobalt/Indigo/Emerald/Rose) and dark/light
-- keep working exactly as before. Only "Apply custom colors" in
-- Branding & Theme fails, with a message telling the admin to run
-- this file first — nothing crashes.
-- ─────────────────────────────────────────────────────────────

alter table workspace_settings
  add column if not exists theme_custom_primary text; -- e.g. '#3b82f6'

alter table workspace_settings
  add column if not exists theme_custom_accent text; -- e.g. '#6366f1'

-- verify
select column_name, data_type
from information_schema.columns
where table_name = 'workspace_settings'
  and column_name in ('theme_custom_primary', 'theme_custom_accent');
