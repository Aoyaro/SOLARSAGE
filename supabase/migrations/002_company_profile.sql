-- SolarSage PV Studio: company letterhead details for proposals (logo, contacts, KRA PIN, bank).
-- Run once after 001_workspace.sql: SQL Editor > New query > paste > Run. Safe to run again.
alter table public.companies add column if not exists profile jsonb not null default '{}'::jsonb;
grant update (name, profile) on public.companies to authenticated;  -- the "admin renames company" policy limits this to admins
