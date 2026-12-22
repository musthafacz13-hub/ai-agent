-- =============================================================================
-- Alder AI Agent V1 — Core Tables Authenticated Privilege Hardening
-- File: supabase/migrations/20261222091500_v1_core_authenticated_privilege_hardening.sql
--
-- STATUS: Prepared locally; NOT executed against live Supabase from this workspace.
--
-- Purpose:
--   Restricts the PostgreSQL `authenticated` role on the four V1 core tables
--   (profiles, user_settings, conversations, messages) strictly to the required
--   application CRUD privileges (SELECT, INSERT, UPDATE, DELETE), removing
--   unnecessary privileges such as TRUNCATE, REFERENCES, and TRIGGER.
--
-- Scope & safety:
--   - Does NOT modify schemas, columns, constraints, indexes, triggers, or RLS policies.
--   - Does NOT alter privileges for unrelated roles or tables.
--   - Wrapped in BEGIN ... COMMIT so revoke and grant apply atomically.
--   - Note: Supabase Anonymous Sign-Ins execute under the `authenticated` role
--     with a valid auth.uid() and retain full RLS-scoped CRUD access.
-- =============================================================================

BEGIN;

REVOKE ALL PRIVILEGES ON TABLE
  public.profiles,
  public.user_settings,
  public.conversations,
  public.messages
FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.user_settings,
  public.conversations,
  public.messages
TO authenticated;

COMMIT;
