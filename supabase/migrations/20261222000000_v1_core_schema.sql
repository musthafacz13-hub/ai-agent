-- =============================================================================
-- Alder AI Agent V1 — Core Supabase Schema Migration
-- File: supabase/migrations/20261222000000_v1_core_schema.sql
--
-- Design goals:
--   - Non-destructive & idempotent (safe to run once or re-run without dropping data)
--   - Supports Supabase Anonymous Sign-Ins (authenticated role + auth.uid())
--   - Zero public or anon table access; strict per-user RLS on every table
--   - Database-enforced owner matching between conversations and messages
--   - Aligned with existing frontend types (lib/types.ts, lib/config.ts):
--       * messages.status: 'pending' | 'completed' | 'failed'
--           (frontend mapping: streaming -> pending, complete -> completed, error -> failed)
--       * messages.metadata (JSONB object) preserves modelId and error details
--       * conversations.model_id preserves active conversation model
--       * conversations.is_pinned & is_archived added for V1
--       * user_settings.theme defaults to 'system'
--       * user_settings.reduce_motion included
-- =============================================================================

BEGIN;

-- Ensure UUID generation helper is available (enabled by default in Supabase).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tables & Referential Integrity
-- -----------------------------------------------------------------------------

-- 1.1 profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.2 conversations
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  model_id TEXT,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT conversations_title_length_check
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  CONSTRAINT conversations_id_user_id_key
    UNIQUE (id, user_id)
);

-- 1.3 messages
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'completed',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT messages_role_check
    CHECK (role IN ('user', 'assistant')),
  CONSTRAINT messages_status_check
    CHECK (status IN ('pending', 'completed', 'failed')),
  CONSTRAINT messages_metadata_object_check
    CHECK (jsonb_typeof(metadata) = 'object'),
  -- Guarantees at the database level that a message's user_id ALWAYS matches
  -- the owner of its parent conversation, and cascades deletes automatically.
  CONSTRAINT messages_conversation_owner_fkey
    FOREIGN KEY (conversation_id, user_id)
    REFERENCES public.conversations(id, user_id)
    ON DELETE CASCADE
);

-- 1.4 user_settings
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'system',
  font_scale TEXT NOT NULL DEFAULT 'default',
  language TEXT NOT NULL DEFAULT 'English',
  enter_to_send BOOLEAN NOT NULL DEFAULT true,
  reduce_motion BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT user_settings_theme_check
    CHECK (theme IN ('light', 'dark', 'system')),
  CONSTRAINT user_settings_font_scale_check
    CHECK (font_scale IN ('compact', 'default', 'comfortable')),
  CONSTRAINT user_settings_language_check
    CHECK (language IN ('English', 'Spanish', 'French', 'German', 'Japanese'))
);

-- -----------------------------------------------------------------------------
-- 2. Indexes for Conversation Lookup, Message Ordering & RLS Performance
-- -----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS conversations_user_updated_at_idx
  ON public.conversations (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS conversations_user_active_pinned_idx
  ON public.conversations (user_id, is_pinned DESC, updated_at DESC)
  WHERE is_archived = false;

CREATE INDEX IF NOT EXISTS conversations_user_archived_idx
  ON public.conversations (user_id, updated_at DESC)
  WHERE is_archived = true;

CREATE INDEX IF NOT EXISTS messages_conversation_created_at_idx
  ON public.messages (conversation_id, created_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS messages_user_id_idx
  ON public.messages (user_id);

-- -----------------------------------------------------------------------------
-- 3. Automation Triggers (updated_at & parent conversation activity timestamp)
-- -----------------------------------------------------------------------------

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

CREATE OR REPLACE FUNCTION public.touch_conversation_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  UPDATE public.conversations
  SET updated_at = now()
  WHERE id = NEW.conversation_id
    AND user_id = NEW.user_id;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'set_profiles_updated_at'
      AND tgrelid = 'public.profiles'::regclass
  ) THEN
    CREATE TRIGGER set_profiles_updated_at
      BEFORE UPDATE ON public.profiles
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_updated_at();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'set_conversations_updated_at'
      AND tgrelid = 'public.conversations'::regclass
  ) THEN
    CREATE TRIGGER set_conversations_updated_at
      BEFORE UPDATE ON public.conversations
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_updated_at();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'set_user_settings_updated_at'
      AND tgrelid = 'public.user_settings'::regclass
  ) THEN
    CREATE TRIGGER set_user_settings_updated_at
      BEFORE UPDATE ON public.user_settings
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_updated_at();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'touch_conversation_on_message_insert'
      AND tgrelid = 'public.messages'::regclass
  ) THEN
    CREATE TRIGGER touch_conversation_on_message_insert
      AFTER INSERT ON public.messages
      FOR EACH ROW
      EXECUTE FUNCTION public.touch_conversation_updated_at();
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. Privileges & Row Level Security (RLS)
-- -----------------------------------------------------------------------------

-- Lock down unauthenticated (anon) access explicitly; Supabase Anonymous
-- Sign-Ins use the authenticated role with a real auth.uid().
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.conversations FROM anon;
REVOKE ALL ON TABLE public.messages FROM anon;
REVOKE ALL ON TABLE public.user_settings FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.conversations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_settings TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- profiles policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_select_own'
  ) THEN
    CREATE POLICY profiles_select_own
      ON public.profiles FOR SELECT
      TO authenticated
      USING (id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_insert_own'
  ) THEN
    CREATE POLICY profiles_insert_own
      ON public.profiles FOR INSERT
      TO authenticated
      WITH CHECK (id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_update_own'
  ) THEN
    CREATE POLICY profiles_update_own
      ON public.profiles FOR UPDATE
      TO authenticated
      USING (id = (select auth.uid()))
      WITH CHECK (id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_delete_own'
  ) THEN
    CREATE POLICY profiles_delete_own
      ON public.profiles FOR DELETE
      TO authenticated
      USING (id = (select auth.uid()));
  END IF;
END;
$$;

-- conversations policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'conversations' AND policyname = 'conversations_select_own'
  ) THEN
    CREATE POLICY conversations_select_own
      ON public.conversations FOR SELECT
      TO authenticated
      USING (user_id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'conversations' AND policyname = 'conversations_insert_own'
  ) THEN
    CREATE POLICY conversations_insert_own
      ON public.conversations FOR INSERT
      TO authenticated
      WITH CHECK (user_id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'conversations' AND policyname = 'conversations_update_own'
  ) THEN
    CREATE POLICY conversations_update_own
      ON public.conversations FOR UPDATE
      TO authenticated
      USING (user_id = (select auth.uid()))
      WITH CHECK (user_id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'conversations' AND policyname = 'conversations_delete_own'
  ) THEN
    CREATE POLICY conversations_delete_own
      ON public.conversations FOR DELETE
      TO authenticated
      USING (user_id = (select auth.uid()));
  END IF;
END;
$$;

-- messages policies (verify both message.user_id and parent conversation ownership)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'messages' AND policyname = 'messages_select_own'
  ) THEN
    CREATE POLICY messages_select_own
      ON public.messages FOR SELECT
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = messages.conversation_id
            AND c.user_id = (select auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'messages' AND policyname = 'messages_insert_own'
  ) THEN
    CREATE POLICY messages_insert_own
      ON public.messages FOR INSERT
      TO authenticated
      WITH CHECK (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = messages.conversation_id
            AND c.user_id = (select auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'messages' AND policyname = 'messages_update_own'
  ) THEN
    CREATE POLICY messages_update_own
      ON public.messages FOR UPDATE
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = messages.conversation_id
            AND c.user_id = (select auth.uid())
        )
      )
      WITH CHECK (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = messages.conversation_id
            AND c.user_id = (select auth.uid())
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'messages' AND policyname = 'messages_delete_own'
  ) THEN
    CREATE POLICY messages_delete_own
      ON public.messages FOR DELETE
      TO authenticated
      USING (
        user_id = (select auth.uid())
        AND EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = messages.conversation_id
            AND c.user_id = (select auth.uid())
        )
      );
  END IF;
END;
$$;

-- user_settings policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_settings' AND policyname = 'user_settings_select_own'
  ) THEN
    CREATE POLICY user_settings_select_own
      ON public.user_settings FOR SELECT
      TO authenticated
      USING (user_id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_settings' AND policyname = 'user_settings_insert_own'
  ) THEN
    CREATE POLICY user_settings_insert_own
      ON public.user_settings FOR INSERT
      TO authenticated
      WITH CHECK (user_id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_settings' AND policyname = 'user_settings_update_own'
  ) THEN
    CREATE POLICY user_settings_update_own
      ON public.user_settings FOR UPDATE
      TO authenticated
      USING (user_id = (select auth.uid()))
      WITH CHECK (user_id = (select auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_settings' AND policyname = 'user_settings_delete_own'
  ) THEN
    CREATE POLICY user_settings_delete_own
      ON public.user_settings FOR DELETE
      TO authenticated
      USING (user_id = (select auth.uid()));
  END IF;
END;
$$;

COMMIT;
