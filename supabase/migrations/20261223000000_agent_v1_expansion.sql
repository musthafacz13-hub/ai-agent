-- =============================================================================
-- Alder AI Agent V1 — Agent Architecture Expansion Migration
-- File: supabase/migrations/20261223000000_agent_v1_expansion.sql
--
-- Scope & safety:
--   - Preserves existing core tables: profiles, user_settings, conversations, messages.
--   - Does NOT drop, rename, recreate, or alter any column on existing tables.
--   - Adds ONLY minimal idempotent UNIQUE constraints on existing tables if missing,
--     so PostgreSQL can enforce composite ownership foreign keys from the 5 new tables.
--   - Creates 5 new V1 Agent tables:
--       1. public.agent_runs
--       2. public.tool_executions
--       3. public.message_sources
--       4. public.user_memories
--       5. public.user_provider_settings
--   - Strictly NO API keys, tokens, or secrets stored in any table.
--   - Enforces PostgreSQL 15+ column-scoped ON DELETE SET NULL (col) on nullable
--     composite foreign keys (Supabase runs PostgreSQL 17).
--   - Strict Row Level Security (RLS) scoped strictly TO authenticated using
--     (select auth.uid()). Remember: Supabase Anonymous Sign-In users execute
--     under the authenticated role with a valid auth.uid() — NOT the anon role.
--   - Idempotent: safe to re-run without destroying data.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Ensure Prerequisite Composite UNIQUE Constraints & Shared Trigger Function
--    (No columns added/removed/renamed; safe if constraints already exist.)
-- -----------------------------------------------------------------------------

DO $$
BEGIN
  -- Ensure public.conversations has UNIQUE (id, user_id) for composite FKs
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint con
    WHERE con.conrelid = 'public.conversations'::regclass
      AND con.contype IN ('u', 'p')
      AND (
        SELECT array_agg(att.attname::text ORDER BY u.ord)
        FROM unnest(con.conkey) WITH ORDINALITY AS u(attnum, ord)
        JOIN pg_attribute att
          ON att.attrelid = con.conrelid AND att.attnum = u.attnum
      ) = ARRAY['id', 'user_id']::text[]
  ) THEN
    ALTER TABLE public.conversations
      ADD CONSTRAINT conversations_id_user_id_key UNIQUE (id, user_id);
  END IF;

  -- Ensure public.messages has UNIQUE (id, user_id) for user_memories composite FK
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint con
    WHERE con.conrelid = 'public.messages'::regclass
      AND con.contype IN ('u', 'p')
      AND (
        SELECT array_agg(att.attname::text ORDER BY u.ord)
        FROM unnest(con.conkey) WITH ORDINALITY AS u(attnum, ord)
        JOIN pg_attribute att
          ON att.attrelid = con.conrelid AND att.attnum = u.attnum
      ) = ARRAY['id', 'user_id']::text[]
  ) THEN
    ALTER TABLE public.messages
      ADD CONSTRAINT messages_id_user_id_key UNIQUE (id, user_id);
  END IF;

  -- Ensure public.messages has UNIQUE (id, conversation_id, user_id) for
  -- agent_runs and message_sources composite FKs
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint con
    WHERE con.conrelid = 'public.messages'::regclass
      AND con.contype IN ('u', 'p')
      AND (
        SELECT array_agg(att.attname::text ORDER BY u.ord)
        FROM unnest(con.conkey) WITH ORDINALITY AS u(attnum, ord)
        JOIN pg_attribute att
          ON att.attrelid = con.conrelid AND att.attnum = u.attnum
      ) = ARRAY['id', 'conversation_id', 'user_id']::text[]
  ) THEN
    ALTER TABLE public.messages
      ADD CONSTRAINT messages_id_conversation_user_id_key UNIQUE (id, conversation_id, user_id);
  END IF;
END;
$$;

-- Reuse shared handle_updated_at() function (idempotent definition matching V1 core)
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. Tables & Referential Integrity
-- -----------------------------------------------------------------------------

-- 1.1 public.agent_runs
CREATE TABLE IF NOT EXISTS public.agent_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL,
  trigger_message_id UUID,
  assistant_message_id UUID,
  provider_id TEXT NOT NULL,
  model_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  error_code TEXT,
  error_message TEXT,
  usage JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT agent_runs_id_user_id_key
    UNIQUE (id, user_id),
  CONSTRAINT agent_runs_provider_id_check
    CHECK (provider_id IN ('groq', 'openrouter')),
  CONSTRAINT agent_runs_model_id_length_check
    CHECK (char_length(btrim(model_id)) BETWEEN 1 AND 200),
  CONSTRAINT agent_runs_status_check
    CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
  CONSTRAINT agent_runs_error_code_length_check
    CHECK (error_code IS NULL OR char_length(error_code) <= 100),
  CONSTRAINT agent_runs_error_message_length_check
    CHECK (error_message IS NULL OR char_length(error_message) <= 2000),
  CONSTRAINT agent_runs_usage_object_check
    CHECK (jsonb_typeof(usage) = 'object'),
  CONSTRAINT agent_runs_completed_after_started_check
    CHECK (completed_at IS NULL OR completed_at >= started_at),
  CONSTRAINT agent_runs_distinct_messages_check
    CHECK (
      trigger_message_id IS NULL
      OR assistant_message_id IS NULL
      OR trigger_message_id <> assistant_message_id
    ),

  -- Enforce conversation ownership at the database level
  CONSTRAINT agent_runs_conversation_owner_fkey
    FOREIGN KEY (conversation_id, user_id)
    REFERENCES public.conversations(id, user_id)
    ON DELETE CASCADE,

  -- Enforce trigger/assistant messages belong to the exact same conversation & owner.
  -- Column-scoped ON DELETE SET NULL (PG 15+) nulls only the message ID when a
  -- message is deleted, preserving NOT NULL conversation_id / user_id and run history.
  CONSTRAINT agent_runs_trigger_message_owner_fkey
    FOREIGN KEY (trigger_message_id, conversation_id, user_id)
    REFERENCES public.messages(id, conversation_id, user_id)
    ON DELETE SET NULL (trigger_message_id),
  CONSTRAINT agent_runs_assistant_message_owner_fkey
    FOREIGN KEY (assistant_message_id, conversation_id, user_id)
    REFERENCES public.messages(id, conversation_id, user_id)
    ON DELETE SET NULL (assistant_message_id)
);

-- 1.2 public.tool_executions
CREATE TABLE IF NOT EXISTS public.tool_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_run_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tool_name TEXT NOT NULL,
  tool_call_id TEXT NOT NULL,
  input JSONB NOT NULL DEFAULT '{}'::jsonb,
  output JSONB,
  status TEXT NOT NULL DEFAULT 'pending',
  error_code TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Prevent duplicate tool-call records within the same agent run
  CONSTRAINT tool_executions_run_tool_call_key
    UNIQUE (agent_run_id, tool_call_id),
  CONSTRAINT tool_executions_tool_name_length_check
    CHECK (char_length(btrim(tool_name)) BETWEEN 1 AND 128),
  CONSTRAINT tool_executions_tool_call_id_length_check
    CHECK (char_length(btrim(tool_call_id)) BETWEEN 1 AND 255),
  CONSTRAINT tool_executions_input_object_check
    CHECK (jsonb_typeof(input) = 'object'),
  CONSTRAINT tool_executions_output_object_check
    CHECK (output IS NULL OR jsonb_typeof(output) = 'object'),
  CONSTRAINT tool_executions_status_check
    CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),
  CONSTRAINT tool_executions_error_code_length_check
    CHECK (error_code IS NULL OR char_length(error_code) <= 100),
  CONSTRAINT tool_executions_finished_after_started_check
    CHECK (finished_at IS NULL OR finished_at >= started_at),

  -- Enforce tool execution owner matches its parent agent_run owner
  CONSTRAINT tool_executions_agent_run_owner_fkey
    FOREIGN KEY (agent_run_id, user_id)
    REFERENCES public.agent_runs(id, user_id)
    ON DELETE CASCADE
);

-- 1.3 public.message_sources
CREATE TABLE IF NOT EXISTS public.message_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL,
  conversation_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  domain TEXT NOT NULL,
  snippet TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  retrieved_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT message_sources_message_position_key
    UNIQUE (message_id, position),
  CONSTRAINT message_sources_message_url_key
    UNIQUE (message_id, url),
  CONSTRAINT message_sources_title_length_check
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 500),
  CONSTRAINT message_sources_url_check
    CHECK (char_length(btrim(url)) BETWEEN 1 AND 2048 AND url ~* '^https?://'),
  CONSTRAINT message_sources_domain_length_check
    CHECK (char_length(btrim(domain)) BETWEEN 1 AND 255),
  CONSTRAINT message_sources_snippet_length_check
    CHECK (snippet IS NULL OR char_length(snippet) <= 4000),
  CONSTRAINT message_sources_position_non_negative_check
    CHECK (position >= 0),

  -- Enforce ownership against both conversation and message
  CONSTRAINT message_sources_conversation_owner_fkey
    FOREIGN KEY (conversation_id, user_id)
    REFERENCES public.conversations(id, user_id)
    ON DELETE CASCADE,
  CONSTRAINT message_sources_message_owner_fkey
    FOREIGN KEY (message_id, conversation_id, user_id)
    REFERENCES public.messages(id, conversation_id, user_id)
    ON DELETE CASCADE
);

-- 1.4 public.user_memories
CREATE TABLE IF NOT EXISTS public.user_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'fact',
  source_message_id UUID,
  importance SMALLINT NOT NULL DEFAULT 3,
  status TEXT NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT user_memories_content_length_check
    CHECK (char_length(btrim(content)) BETWEEN 1 AND 4000),
  CONSTRAINT user_memories_category_check
    CHECK (category IN ('preference', 'fact', 'project', 'instruction', 'context', 'other')),
  CONSTRAINT user_memories_importance_check
    CHECK (importance BETWEEN 1 AND 5),
  CONSTRAINT user_memories_status_check
    CHECK (status IN ('active', 'archived', 'deleted')),
  CONSTRAINT user_memories_metadata_object_check
    CHECK (jsonb_typeof(metadata) = 'object'),

  -- Ensure source message (when linked) belongs to the same user.
  -- Preserves memory row if the originating message is later deleted.
  CONSTRAINT user_memories_source_message_owner_fkey
    FOREIGN KEY (source_message_id, user_id)
    REFERENCES public.messages(id, user_id)
    ON DELETE SET NULL (source_message_id)
);

-- 1.5 public.user_provider_settings (NO API keys or credentials stored here)
CREATE TABLE IF NOT EXISTS public.user_provider_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  default_provider_id TEXT,
  default_model_id TEXT,
  fallback_provider_id TEXT,
  fallback_model_id TEXT,
  web_search_enabled BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT user_provider_settings_default_provider_check
    CHECK (default_provider_id IS NULL OR default_provider_id IN ('groq', 'openrouter')),
  CONSTRAINT user_provider_settings_default_model_length_check
    CHECK (default_model_id IS NULL OR char_length(btrim(default_model_id)) BETWEEN 1 AND 200),
  CONSTRAINT user_provider_settings_fallback_provider_check
    CHECK (fallback_provider_id IS NULL OR fallback_provider_id IN ('groq', 'openrouter')),
  CONSTRAINT user_provider_settings_fallback_model_length_check
    CHECK (fallback_model_id IS NULL OR char_length(btrim(fallback_model_id)) BETWEEN 1 AND 200),
  CONSTRAINT user_provider_settings_default_pair_check
    CHECK (default_model_id IS NULL OR default_provider_id IS NOT NULL),
  CONSTRAINT user_provider_settings_fallback_pair_check
    CHECK (fallback_model_id IS NULL OR fallback_provider_id IS NOT NULL)
);

-- -----------------------------------------------------------------------------
-- 2. Indexes for Runs, Tools, Sources, Memories & RLS Ownership Checks
-- -----------------------------------------------------------------------------

-- agent_runs indexes
CREATE INDEX IF NOT EXISTS agent_runs_user_created_at_idx
  ON public.agent_runs (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS agent_runs_conversation_created_at_idx
  ON public.agent_runs (conversation_id, created_at DESC);

CREATE INDEX IF NOT EXISTS agent_runs_user_status_created_at_idx
  ON public.agent_runs (user_id, status, created_at DESC)
  WHERE status IN ('pending', 'running', 'failed');

CREATE INDEX IF NOT EXISTS agent_runs_trigger_message_id_idx
  ON public.agent_runs (trigger_message_id)
  WHERE trigger_message_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS agent_runs_assistant_message_id_idx
  ON public.agent_runs (assistant_message_id)
  WHERE assistant_message_id IS NOT NULL;

-- tool_executions indexes
CREATE INDEX IF NOT EXISTS tool_executions_run_started_at_idx
  ON public.tool_executions (agent_run_id, started_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS tool_executions_user_created_at_idx
  ON public.tool_executions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS tool_executions_user_tool_name_idx
  ON public.tool_executions (user_id, tool_name, created_at DESC);

CREATE INDEX IF NOT EXISTS tool_executions_user_status_idx
  ON public.tool_executions (user_id, status, created_at DESC)
  WHERE status IN ('pending', 'running', 'failed');

-- message_sources indexes
CREATE INDEX IF NOT EXISTS message_sources_message_position_idx
  ON public.message_sources (message_id, position ASC);

CREATE INDEX IF NOT EXISTS message_sources_conversation_retrieved_at_idx
  ON public.message_sources (conversation_id, retrieved_at DESC);

CREATE INDEX IF NOT EXISTS message_sources_user_domain_idx
  ON public.message_sources (user_id, domain);

-- user_memories indexes
CREATE INDEX IF NOT EXISTS user_memories_user_active_rank_idx
  ON public.user_memories (user_id, importance DESC, updated_at DESC)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS user_memories_user_category_status_idx
  ON public.user_memories (user_id, category, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS user_memories_source_message_id_idx
  ON public.user_memories (source_message_id)
  WHERE source_message_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 3. updated_at Triggers
-- -----------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'set_user_memories_updated_at'
      AND tgrelid = 'public.user_memories'::regclass
  ) THEN
    CREATE TRIGGER set_user_memories_updated_at
      BEFORE UPDATE ON public.user_memories
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_updated_at();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'set_user_provider_settings_updated_at'
      AND tgrelid = 'public.user_provider_settings'::regclass
  ) THEN
    CREATE TRIGGER set_user_provider_settings_updated_at
      BEFORE UPDATE ON public.user_provider_settings
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_updated_at();
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. Privileges & Row Level Security (RLS)
-- -----------------------------------------------------------------------------

-- Deny unauthenticated PostgreSQL anon & PUBLIC access explicitly.
-- Note: Supabase Anonymous Sign-Ins receive the authenticated role + auth.uid().
REVOKE ALL ON TABLE public.agent_runs FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.tool_executions FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.message_sources FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.user_memories FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.user_provider_settings FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.agent_runs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tool_executions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.message_sources TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_memories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_provider_settings TO authenticated;

ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tool_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_provider_settings ENABLE ROW LEVEL SECURITY;

-- 4.1 agent_runs policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'agent_runs' AND policyname = 'agent_runs_select_own'
  ) THEN
    CREATE POLICY agent_runs_select_own
      ON public.agent_runs FOR SELECT
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = agent_runs.conversation_id
            AND c.user_id = (select auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'agent_runs' AND policyname = 'agent_runs_insert_own'
  ) THEN
    CREATE POLICY agent_runs_insert_own
      ON public.agent_runs FOR INSERT
      TO authenticated
      WITH CHECK (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = agent_runs.conversation_id
            AND c.user_id = (select auth.uid())
        )
        AND (
          trigger_message_id IS NULL
          OR EXISTS (
            SELECT 1 FROM public.messages m
            WHERE m.id = agent_runs.trigger_message_id
              AND m.conversation_id = agent_runs.conversation_id
              AND m.user_id = (select auth.uid())
          )
        )
        AND (
          assistant_message_id IS NULL
          OR EXISTS (
            SELECT 1 FROM public.messages m
            WHERE m.id = agent_runs.assistant_message_id
              AND m.conversation_id = agent_runs.conversation_id
              AND m.user_id = (select auth.uid())
          )
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'agent_runs' AND policyname = 'agent_runs_update_own'
  ) THEN
    CREATE POLICY agent_runs_update_own
      ON public.agent_runs FOR UPDATE
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = agent_runs.conversation_id
            AND c.user_id = (select auth.uid())
        )
      )
      WITH CHECK (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = agent_runs.conversation_id
            AND c.user_id = (select auth.uid())
        )
        AND (
          trigger_message_id IS NULL
          OR EXISTS (
            SELECT 1 FROM public.messages m
            WHERE m.id = agent_runs.trigger_message_id
              AND m.conversation_id = agent_runs.conversation_id
              AND m.user_id = (select auth.uid())
          )
        )
        AND (
          assistant_message_id IS NULL
          OR EXISTS (
            SELECT 1 FROM public.messages m
            WHERE m.id = agent_runs.assistant_message_id
              AND m.conversation_id = agent_runs.conversation_id
              AND m.user_id = (select auth.uid())
          )
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'agent_runs' AND policyname = 'agent_runs_delete_own'
  ) THEN
    CREATE POLICY agent_runs_delete_own
      ON public.agent_runs FOR DELETE
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = agent_runs.conversation_id
            AND c.user_id = (select auth.uid())
        )
      );
  END IF;
END;
$$;

-- 4.2 tool_executions policies (must belong to owner of parent agent_run)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'tool_executions' AND policyname = 'tool_executions_select_own'
  ) THEN
    CREATE POLICY tool_executions_select_own
      ON public.tool_executions FOR SELECT
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.agent_runs ar
          WHERE ar.id = tool_executions.agent_run_id
            AND ar.user_id = (select auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'tool_executions' AND policyname = 'tool_executions_insert_own'
  ) THEN
    CREATE POLICY tool_executions_insert_own
      ON public.tool_executions FOR INSERT
      TO authenticated
      WITH CHECK (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.agent_runs ar
          WHERE ar.id = tool_executions.agent_run_id
            AND ar.user_id = (select auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'tool_executions' AND policyname = 'tool_executions_update_own'
  ) THEN
    CREATE POLICY tool_executions_update_own
      ON public.tool_executions FOR UPDATE
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.agent_runs ar
          WHERE ar.id = tool_executions.agent_run_id
            AND ar.user_id = (select auth.uid())
        )
      )
      WITH CHECK (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.agent_runs ar
          WHERE ar.id = tool_executions.agent_run_id
            AND ar.user_id = (select auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'tool_executions' AND policyname = 'tool_executions_delete_own'
  ) THEN
    CREATE POLICY tool_executions_delete_own
      ON public.tool_executions FOR DELETE
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.agent_runs ar
          WHERE ar.id = tool_executions.agent_run_id
            AND ar.user_id = (select auth.uid())
        )
      );
  END IF;
END;
$$;

-- 4.3 message_sources policies (must belong to owner of both conversation & message)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'message_sources' AND policyname = 'message_sources_select_own'
  ) THEN
    CREATE POLICY message_sources_select_own
      ON public.message_sources FOR SELECT
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.messages m
          WHERE m.id = message_sources.message_id
            AND m.conversation_id = message_sources.conversation_id
            AND m.user_id = (select auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'message_sources' AND policyname = 'message_sources_insert_own'
  ) THEN
    CREATE POLICY message_sources_insert_own
      ON public.message_sources FOR INSERT
      TO authenticated
      WITH CHECK (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.messages m
          WHERE m.id = message_sources.message_id
            AND m.conversation_id = message_sources.conversation_id
            AND m.user_id = (select auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'message_sources' AND policyname = 'message_sources_update_own'
  ) THEN
    CREATE POLICY message_sources_update_own
      ON public.message_sources FOR UPDATE
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.messages m
          WHERE m.id = message_sources.message_id
            AND m.conversation_id = message_sources.conversation_id
            AND m.user_id = (select auth.uid())
        )
      )
      WITH CHECK (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.messages m
          WHERE m.id = message_sources.message_id
            AND m.conversation_id = message_sources.conversation_id
            AND m.user_id = (select auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'message_sources' AND policyname = 'message_sources_delete_own'
  ) THEN
    CREATE POLICY message_sources_delete_own
      ON public.message_sources FOR DELETE
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.messages m
          WHERE m.id = message_sources.message_id
            AND m.conversation_id = message_sources.conversation_id
            AND m.user_id = (select auth.uid())
        )
      );
  END IF;
END;
$$;

-- 4.4 user_memories policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_memories' AND policyname = 'user_memories_select_own'
  ) THEN
    CREATE POLICY user_memories_select_own
      ON public.user_memories FOR SELECT
      TO authenticated
      USING (user_id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_memories' AND policyname = 'user_memories_insert_own'
  ) THEN
    CREATE POLICY user_memories_insert_own
      ON public.user_memories FOR INSERT
      TO authenticated
      WITH CHECK (
        user_id = (select auth.uid())
        AND (
          source_message_id IS NULL
          OR EXISTS (
            SELECT 1 FROM public.messages m
            WHERE m.id = user_memories.source_message_id
              AND m.user_id = (select auth.uid())
          )
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_memories' AND policyname = 'user_memories_update_own'
  ) THEN
    CREATE POLICY user_memories_update_own
      ON public.user_memories FOR UPDATE
      TO authenticated
      USING (user_id = (select auth.uid()))
      WITH CHECK (
        user_id = (select auth.uid())
        AND (
          source_message_id IS NULL
          OR EXISTS (
            SELECT 1 FROM public.messages m
            WHERE m.id = user_memories.source_message_id
              AND m.user_id = (select auth.uid())
          )
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_memories' AND policyname = 'user_memories_delete_own'
  ) THEN
    CREATE POLICY user_memories_delete_own
      ON public.user_memories FOR DELETE
      TO authenticated
      USING (user_id = (select auth.uid()));
  END IF;
END;
$$;

-- 4.5 user_provider_settings policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_provider_settings' AND policyname = 'user_provider_settings_select_own'
  ) THEN
    CREATE POLICY user_provider_settings_select_own
      ON public.user_provider_settings FOR SELECT
      TO authenticated
      USING (user_id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_provider_settings' AND policyname = 'user_provider_settings_insert_own'
  ) THEN
    CREATE POLICY user_provider_settings_insert_own
      ON public.user_provider_settings FOR INSERT
      TO authenticated
      WITH CHECK (user_id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_provider_settings' AND policyname = 'user_provider_settings_update_own'
  ) THEN
    CREATE POLICY user_provider_settings_update_own
      ON public.user_provider_settings FOR UPDATE
      TO authenticated
      USING (user_id = (select auth.uid()))
      WITH CHECK (user_id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_provider_settings' AND policyname = 'user_provider_settings_delete_own'
  ) THEN
    CREATE POLICY user_provider_settings_delete_own
      ON public.user_provider_settings FOR DELETE
      TO authenticated
      USING (user_id = (select auth.uid()));
  END IF;
END;
$$;

COMMIT;
