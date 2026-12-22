-- =============================================================================
-- Alder AI Agent V1 — Complete Read-Only Database Verification Script
-- File: supabase/verify_agent_v1.sql
--
-- Inspects all 9 expected public tables:
--   Core (4):  profiles, user_settings, conversations, messages
--   Agent (5): agent_runs, tool_executions, message_sources,
--              user_memories, user_provider_settings
--
-- Makes NO changes to schema or data.
-- =============================================================================

-- 1. Confirm all 9 expected tables exist and RLS is enabled
WITH expected_tables(table_name) AS (
  VALUES
    ('profiles'),
    ('user_settings'),
    ('conversations'),
    ('messages'),
    ('agent_runs'),
    ('tool_executions'),
    ('message_sources'),
    ('user_memories'),
    ('user_provider_settings')
)
SELECT
  e.table_name,
  (c.oid IS NOT NULL) AS exists_in_public,
  COALESCE(c.relrowsecurity, false) AS rls_enabled,
  COALESCE(c.relforcerowsecurity, false) AS rls_forced
FROM expected_tables e
LEFT JOIN pg_namespace n ON n.nspname = 'public'
LEFT JOIN pg_class c ON c.relnamespace = n.oid AND c.relname = e.table_name
ORDER BY e.table_name;

-- 2. Columns, data types, nullability, and defaults for all 9 tables
SELECT
  table_name,
  ordinal_position,
  column_name,
  data_type,
  udt_name,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (
    'profiles', 'user_settings', 'conversations', 'messages',
    'agent_runs', 'tool_executions', 'message_sources',
    'user_memories', 'user_provider_settings'
  )
ORDER BY table_name, ordinal_position;

-- 3. Primary keys
SELECT
  tc.table_name,
  tc.constraint_name,
  pg_get_constraintdef(con.oid) AS definition
FROM information_schema.table_constraints tc
JOIN pg_constraint con
  ON con.conname = tc.constraint_name
JOIN pg_namespace n
  ON n.oid = con.connamespace
 AND n.nspname = tc.table_schema
WHERE tc.table_schema = 'public'
  AND tc.constraint_type = 'PRIMARY KEY'
  AND tc.table_name IN (
    'profiles', 'user_settings', 'conversations', 'messages',
    'agent_runs', 'tool_executions', 'message_sources',
    'user_memories', 'user_provider_settings'
  )
ORDER BY tc.table_name, tc.constraint_name;

-- 4. Foreign keys (including composite ownership FKs & ON DELETE actions)
SELECT
  tc.table_name,
  tc.constraint_name,
  pg_get_constraintdef(con.oid) AS definition
FROM information_schema.table_constraints tc
JOIN pg_constraint con
  ON con.conname = tc.constraint_name
JOIN pg_namespace n
  ON n.oid = con.connamespace
 AND n.nspname = tc.table_schema
WHERE tc.table_schema = 'public'
  AND tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name IN (
    'profiles', 'user_settings', 'conversations', 'messages',
    'agent_runs', 'tool_executions', 'message_sources',
    'user_memories', 'user_provider_settings'
  )
ORDER BY tc.table_name, tc.constraint_name;

-- 5. Unique constraints (including composite FK targets & duplicate tool-call guard)
SELECT
  tc.table_name,
  tc.constraint_name,
  pg_get_constraintdef(con.oid) AS definition
FROM information_schema.table_constraints tc
JOIN pg_constraint con
  ON con.conname = tc.constraint_name
JOIN pg_namespace n
  ON n.oid = con.connamespace
 AND n.nspname = tc.table_schema
WHERE tc.table_schema = 'public'
  AND tc.constraint_type = 'UNIQUE'
  AND tc.table_name IN (
    'profiles', 'user_settings', 'conversations', 'messages',
    'agent_runs', 'tool_executions', 'message_sources',
    'user_memories', 'user_provider_settings'
  )
ORDER BY tc.table_name, tc.constraint_name;

-- 6. CHECK constraints (status, category, JSONB, URL, length, and range checks)
SELECT
  tc.table_name,
  tc.constraint_name,
  pg_get_constraintdef(con.oid) AS definition
FROM information_schema.table_constraints tc
JOIN pg_constraint con
  ON con.conname = tc.constraint_name
JOIN pg_namespace n
  ON n.oid = con.connamespace
 AND n.nspname = tc.table_schema
WHERE tc.table_schema = 'public'
  AND tc.constraint_type = 'CHECK'
  AND tc.table_name IN (
    'profiles', 'user_settings', 'conversations', 'messages',
    'agent_runs', 'tool_executions', 'message_sources',
    'user_memories', 'user_provider_settings'
  )
ORDER BY tc.table_name, tc.constraint_name;

-- 7. Indexes across all 9 tables
SELECT
  tablename AS table_name,
  indexname AS index_name,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN (
    'profiles', 'user_settings', 'conversations', 'messages',
    'agent_runs', 'tool_executions', 'message_sources',
    'user_memories', 'user_provider_settings'
  )
ORDER BY tablename, indexname;

-- 8. RLS policies (expect 4 policies per table, all scoped TO authenticated)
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
  AND tablename IN (
    'profiles', 'user_settings', 'conversations', 'messages',
    'agent_runs', 'tool_executions', 'message_sources',
    'user_memories', 'user_provider_settings'
  )
ORDER BY tablename, cmd, policyname;

-- 9. Policy count summary per table (expect 4 each)
SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  COUNT(p.policyname) AS policy_count
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN pg_policies p
  ON p.schemaname = 'public'
 AND p.tablename = c.relname
WHERE n.nspname = 'public'
  AND c.relname IN (
    'profiles', 'user_settings', 'conversations', 'messages',
    'agent_runs', 'tool_executions', 'message_sources',
    'user_memories', 'user_provider_settings'
  )
GROUP BY c.relname, c.relrowsecurity
ORDER BY c.relname;

-- 10. Role table grants (verify zero privileges for anon/PUBLIC; CRUD for authenticated)
SELECT
  table_name,
  grantee,
  string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN (
    'profiles', 'user_settings', 'conversations', 'messages',
    'agent_runs', 'tool_executions', 'message_sources',
    'user_memories', 'user_provider_settings'
  )
  AND grantee IN ('anon', 'authenticated', 'PUBLIC')
GROUP BY table_name, grantee
ORDER BY table_name, grantee;

-- 11. Triggers across all 9 tables
SELECT
  event_object_table AS table_name,
  trigger_name,
  action_timing,
  event_manipulation,
  action_statement
FROM information_schema.triggers
WHERE trigger_schema = 'public'
  AND event_object_table IN (
    'profiles', 'user_settings', 'conversations', 'messages',
    'agent_runs', 'tool_executions', 'message_sources',
    'user_memories', 'user_provider_settings'
  )
ORDER BY event_object_table, trigger_name;
