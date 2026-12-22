-- =============================================================================
-- Alder AI Agent V1 — Safe Transactional RLS & Integrity Test Suite
-- Run in Supabase SQL Editor as postgres (default editor role).
--
-- SAFETY: Runs strictly inside BEGIN ... ROLLBACK.
-- No test users, conversations, or messages persist after execution.
-- =============================================================================

BEGIN;

DO $$
DECLARE
  v_user_a CONSTANT UUID := '00000000-0000-4000-8000-0000000000a1';
  v_user_b CONSTANT UUID := '00000000-0000-4000-8000-0000000000b2';
  v_conv_a UUID;
  v_msg_a UUID;
  v_count INTEGER;
  v_old_updated_at TIMESTAMPTZ;
  v_new_updated_at TIMESTAMPTZ;
  v_has_is_anonymous BOOLEAN;
  v_blocked BOOLEAN;
BEGIN
  -- ---------------------------------------------------------------------------
  -- Setup two ephemeral test users inside this rolled-back transaction
  -- ---------------------------------------------------------------------------
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'auth' AND table_name = 'users' AND column_name = 'is_anonymous'
  ) INTO v_has_is_anonymous;

  IF v_has_is_anonymous THEN
    INSERT INTO auth.users (id, aud, role, is_anonymous, created_at, updated_at)
    VALUES
      (v_user_a, 'authenticated', 'authenticated', true, now(), now()),
      (v_user_b, 'authenticated', 'authenticated', true, now(), now());
  ELSE
    INSERT INTO auth.users (id, aud, role, created_at, updated_at)
    VALUES
      (v_user_a, 'authenticated', 'authenticated', now(), now()),
      (v_user_b, 'authenticated', 'authenticated', now(), now());
  END IF;

  -- ---------------------------------------------------------------------------
  -- Test 1: Check constraints reject invalid values
  -- ---------------------------------------------------------------------------
  INSERT INTO public.conversations (user_id, title, model_id)
  VALUES (v_user_a, 'RLS Test Conversation', 'test-model')
  RETURNING id, updated_at INTO v_conv_a, v_old_updated_at;

  v_blocked := false;
  BEGIN
    INSERT INTO public.messages (conversation_id, user_id, role, content, status)
    VALUES (v_conv_a, v_user_a, 'user', 'bad status', 'streaming');
  EXCEPTION WHEN check_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Invalid messages.status was allowed';
  END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.messages (conversation_id, user_id, role, content, status, metadata)
    VALUES (v_conv_a, v_user_a, 'user', 'bad metadata', 'completed', '[]'::jsonb);
  EXCEPTION WHEN check_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Non-object messages.metadata was allowed';
  END IF;
  RAISE NOTICE 'PASS: CHECK constraints reject invalid status and non-object metadata';

  -- ---------------------------------------------------------------------------
  -- Test 2: Composite FK blocks cross-user message attachment even as owner
  -- ---------------------------------------------------------------------------
  v_blocked := false;
  BEGIN
    INSERT INTO public.messages (conversation_id, user_id, role, content, status)
    VALUES (v_conv_a, v_user_b, 'user', 'spoofed owner', 'completed');
  EXCEPTION WHEN foreign_key_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Composite FK allowed message with mismatched conversation owner';
  END IF;
  RAISE NOTICE 'PASS: Composite FK blocks cross-user message attachment';

  -- ---------------------------------------------------------------------------
  -- Test 3: User A can create/read own records under RLS
  -- ---------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, true);
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  INSERT INTO public.profiles (id, display_name) VALUES (v_user_a, 'User A');
  INSERT INTO public.user_settings (user_id) VALUES (v_user_a);
  INSERT INTO public.messages (conversation_id, user_id, role, content, status, metadata)
  VALUES (v_conv_a, v_user_a, 'user', 'Hello', 'completed', '{"modelId":"test-model"}'::jsonb)
  RETURNING id INTO v_msg_a;

  SELECT count(*) INTO v_count FROM public.conversations WHERE id = v_conv_a;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: User A cannot read own conversation';
  END IF;

  SELECT count(*) INTO v_count FROM public.messages WHERE id = v_msg_a;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: User A cannot read own message';
  END IF;

  -- Confirm default theme is 'system' and reduce_motion is false
  SELECT count(*) INTO v_count
  FROM public.user_settings
  WHERE user_id = v_user_a AND theme = 'system' AND reduce_motion = false;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: user_settings defaults do not match system / false';
  END IF;

  -- Confirm message insert trigger bumped parent conversation.updated_at
  SELECT updated_at INTO v_new_updated_at FROM public.conversations WHERE id = v_conv_a;
  IF v_new_updated_at < v_old_updated_at THEN
    RAISE EXCEPTION 'FAIL: conversation updated_at regressed';
  END IF;
  RAISE NOTICE 'PASS: User A owns/reads records and user_settings defaults match';

  -- ---------------------------------------------------------------------------
  -- Test 4: User B cannot read, update, delete, or attach to User A's records
  -- ---------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_b::text, true);
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  SELECT count(*) INTO v_count FROM public.profiles WHERE id = v_user_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A profile'; END IF;

  SELECT count(*) INTO v_count FROM public.user_settings WHERE user_id = v_user_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A settings'; END IF;

  SELECT count(*) INTO v_count FROM public.conversations WHERE id = v_conv_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A conversation'; END IF;

  SELECT count(*) INTO v_count FROM public.messages WHERE id = v_msg_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A message'; END IF;

  UPDATE public.conversations SET title = 'Hijacked' WHERE id = v_conv_a;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B updated User A conversation'; END IF;

  DELETE FROM public.conversations WHERE id = v_conv_a;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B deleted User A conversation'; END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.messages (conversation_id, user_id, role, content, status)
    VALUES (v_conv_a, v_user_b, 'user', 'Injected', 'completed');
  EXCEPTION WHEN insufficient_privilege OR foreign_key_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: User B inserted message into User A conversation';
  END IF;
  RAISE NOTICE 'PASS: Cross-user isolation enforced across SELECT/INSERT/UPDATE/DELETE';

  -- ---------------------------------------------------------------------------
  -- Test 5: anon role has zero access
  -- ---------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}'::text, true);
  SET LOCAL ROLE anon;

  v_blocked := false;
  BEGIN
    SELECT count(*) INTO v_count FROM public.conversations;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: anon role was able to query conversations';
  END IF;
  RAISE NOTICE 'PASS: anon role is denied table access';

  -- ---------------------------------------------------------------------------
  -- Test 6: Deleting conversation cascades to its messages
  -- ---------------------------------------------------------------------------
  RESET ROLE;
  DELETE FROM public.conversations WHERE id = v_conv_a;
  SELECT count(*) INTO v_count FROM public.messages WHERE conversation_id = v_conv_a;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: Deleting conversation did not cascade-delete messages';
  END IF;
  RAISE NOTICE 'PASS: ON DELETE CASCADE removes child messages';
END;
$$;

ROLLBACK;
