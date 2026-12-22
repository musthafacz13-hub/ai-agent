-- =============================================================================
-- Alder AI Agent V1 — Read-Only Database Verification Script
-- Run in Supabase SQL Editor after executing the V1 migration.
-- Makes NO changes to schema or data.
-- =============================================================================

-- 1. Confirm all 4 core tables exist and RLS is enabled
SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('profiles', 'conversations', 'messages', 'user_settings')
ORDER BY c.relname;

-- 2. Confirm columns, data types, nullability, and defaults
SELECT
  table_name,
  ordinal_position,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('profiles', 'conversations', 'messages', 'user_settings')
ORDER BY table_name, ordinal_position;

-- 3. Confirm primary keys, unique constraints, foreign keys, and check constraints
SELECT
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  pg_get_constraintdef(con.oid) AS definition
FROM information_schema.table_constraints tc
JOIN pg_constraint con
  ON con.conname = tc.constraint_name
JOIN pg_namespace n
  ON n.oid = con.connamespace
 AND n.nspname = tc.table_schema
WHERE tc.table_schema = 'public'
  AND tc.table_name IN ('profiles', 'conversations', 'messages', 'user_settings')
ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name;

-- 4. Confirm RLS policies (expect 4 policies per table, all scoped to authenticated)
SELECT
  tablename AS table_name,
  policyname AS policy_name,
  permissive,
  roles,
  cmd,
  qual AS using_expr,
  with_check AS with_check_expr
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'conversations', 'messages', 'user_settings')
ORDER BY tablename, cmd, policyname;

-- 5. Confirm zero privileges granted to anon or public on the 4 tables
SELECT
  table_name,
  grantee,
  string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('profiles', 'conversations', 'messages', 'user_settings')
  AND grantee IN ('anon', 'authenticated', 'PUBLIC')
GROUP BY table_name, grantee
ORDER BY table_name, grantee;

-- 6. Confirm indexes exist
SELECT
  tablename AS table_name,
  indexname AS index_name,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'conversations', 'messages', 'user_settings')
ORDER BY tablename, indexname;

-- 7. Confirm triggers exist
SELECT
  event_object_table AS table_name,
  trigger_name,
  action_timing,
  event_manipulation,
  action_statement
FROM information_schema.triggers
WHERE trigger_schema = 'public'
  AND event_object_table IN ('profiles', 'conversations', 'messages', 'user_settings')
ORDER BY event_object_table, trigger_name;
