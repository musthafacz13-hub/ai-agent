-- =============================================================================
-- Alder AI Agent V1 — Safe Transactional RLS & Integrity Test Suite
-- File: supabase/test_agent_v1_rls.sql
--
-- STATUS: Prepared locally; NOT executed against live Supabase from this workspace.
-- Execute in Supabase SQL Editor as postgres (default editor role) after applying
-- both 20261222000000_v1_core_schema.sql and 20261222010000_agent_v1_expansion.sql
-- (and privilege hardening migrations 20261222090710 / 20261222091500).
--
-- SAFETY: Executes strictly inside BEGIN ... ROLLBACK.
-- No test users, conversations, messages, runs, tools, sources, memories, or
-- provider settings persist after execution.
-- =============================================================================

BEGIN;

DO $$
DECLARE
  v_user_a CONSTANT UUID := '00000000-0000-4000-8000-0000000001a1';
  v_user_b CONSTANT UUID := '00000000-0000-4000-8000-0000000002b2';
  v_conv_a UUID;
  v_conv_b UUID;
  v_msg_user_a UUID;
  v_msg_asst_a UUID;
  v_msg_user_b UUID;
  v_run_a UUID;
  v_tool_a UUID;
  v_source_a UUID;
  v_memory_a UUID;
  v_count INTEGER;
  v_has_is_anonymous BOOLEAN;
  v_blocked BOOLEAN;
  v_chk_msg_id UUID;
BEGIN
  -- ---------------------------------------------------------------------------
  -- Setup: Create two ephemeral anonymous-like users inside rolled-back tx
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

  INSERT INTO public.conversations (user_id, title, model_id)
  VALUES (v_user_a, 'Agent Test Conv A', 'llama-3.3-70b-versatile')
  RETURNING id INTO v_conv_a;

  INSERT INTO public.conversations (user_id, title, model_id)
  VALUES (v_user_b, 'Agent Test Conv B', 'llama-3.3-70b-versatile')
  RETURNING id INTO v_conv_b;

  INSERT INTO public.messages (conversation_id, user_id, role, content, status)
  VALUES (v_conv_a, v_user_a, 'user', 'Search AI news', 'completed')
  RETURNING id INTO v_msg_user_a;

  INSERT INTO public.messages (conversation_id, user_id, role, content, status)
  VALUES (v_conv_a, v_user_a, 'assistant', 'Here are sources.', 'completed')
  RETURNING id INTO v_msg_asst_a;

  INSERT INTO public.messages (conversation_id, user_id, role, content, status)
  VALUES (v_conv_b, v_user_b, 'user', 'User B private message', 'completed')
  RETURNING id INTO v_msg_user_b;

  -- ---------------------------------------------------------------------------
  -- Test 1: User A can insert & read own rows across all 5 new tables under RLS
  -- ---------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_user_a::text, true);
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  INSERT INTO public.agent_runs (
    user_id, conversation_id, trigger_message_id, assistant_message_id,
    provider_id, model_id, status, usage
  )
  VALUES (
    v_user_a, v_conv_a, v_msg_user_a, v_msg_asst_a,
    'groq', 'llama-3.3-70b-versatile', 'completed', '{"prompt_tokens":12,"completion_tokens":34}'::jsonb
  )
  RETURNING id INTO v_run_a;

  INSERT INTO public.tool_executions (
    agent_run_id, user_id, tool_name, tool_call_id, input, output, status
  )
  VALUES (
    v_run_a, v_user_a, 'web_search', 'call_abc_123',
    '{"query":"AI news"}'::jsonb, '{"hits":2}'::jsonb, 'completed'
  )
  RETURNING id INTO v_tool_a;

  INSERT INTO public.message_sources (
    message_id, conversation_id, user_id, title, url, domain, snippet, position
  )
  VALUES (
    v_msg_asst_a, v_conv_a, v_user_a, 'Example Source',
    'https://example.com/article', 'example.com', 'Summary snippet', 0
  )
  RETURNING id INTO v_source_a;

  INSERT INTO public.user_memories (
    user_id, content, category, source_message_id, importance, status, metadata
  )
  VALUES (
    v_user_a, 'Prefers concise technical answers.', 'preference',
    v_msg_user_a, 4, 'active', '{"origin":"explicit"}'::jsonb
  )
  RETURNING id INTO v_memory_a;

  INSERT INTO public.user_provider_settings (
    user_id, default_provider_id, default_model_id, web_search_enabled
  )
  VALUES (v_user_a, 'groq', 'llama-3.3-70b-versatile', true);

  SELECT count(*) INTO v_count FROM public.agent_runs WHERE id = v_run_a;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL: User A cannot read own agent_run'; END IF;

  SELECT count(*) INTO v_count FROM public.tool_executions WHERE id = v_tool_a;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL: User A cannot read own tool_execution'; END IF;

  SELECT count(*) INTO v_count FROM public.message_sources WHERE id = v_source_a;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL: User A cannot read own message_source'; END IF;

  SELECT count(*) INTO v_count FROM public.user_memories WHERE id = v_memory_a;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL: User A cannot read own user_memory'; END IF;

  SELECT count(*) INTO v_count FROM public.user_provider_settings WHERE user_id = v_user_a;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL: User A cannot read own user_provider_settings'; END IF;

  RAISE NOTICE 'PASS: User A can create and read own records across all 5 new tables';

  -- ---------------------------------------------------------------------------
  -- Test 2: CHECK constraints and UNIQUE duplicate tool-call guard
  -- ---------------------------------------------------------------------------
  v_blocked := false;
  BEGIN
    INSERT INTO public.tool_executions (
      agent_run_id, user_id, tool_name, tool_call_id, status
    )
    VALUES (v_run_a, v_user_a, 'web_search', 'call_abc_123', 'completed');
  EXCEPTION WHEN unique_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Duplicate (agent_run_id, tool_call_id) was allowed';
  END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.message_sources (
      message_id, conversation_id, user_id, title, url, domain, position
    )
    VALUES (v_msg_asst_a, v_conv_a, v_user_a, 'Bad JS URL', 'javascript:alert(1)', 'bad.test', 1);
  EXCEPTION WHEN check_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Non-http(s) URL was allowed in message_sources';
  END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.agent_runs (user_id, conversation_id, provider_id, model_id, status, usage)
    VALUES (v_user_a, v_conv_a, 'groq', 'test-model', 'invalid_status', '{}'::jsonb);
  EXCEPTION WHEN check_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Invalid agent_runs.status was allowed';
  END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.user_memories (user_id, content, category)
    VALUES (v_user_a, 'Bad category', 'nonexistent');
  EXCEPTION WHEN check_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Invalid user_memories.category was allowed';
  END IF;

  RESET ROLE;
  v_blocked := false;
  BEGIN
    INSERT INTO public.user_provider_settings (user_id, default_model_id)
    VALUES (v_user_b, 'orphan-model');
  EXCEPTION WHEN check_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: default_model_id without default_provider_id was allowed';
  END IF;

  RAISE NOTICE 'PASS: UNIQUE duplicate tool-call and CHECK constraints enforced';

  -- ---------------------------------------------------------------------------
  -- Test 3: User B cannot read, update, delete, or attach to User A's records
  -- ---------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', v_user_b::text, true);
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  SELECT count(*) INTO v_count FROM public.agent_runs WHERE id = v_run_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A agent_run'; END IF;

  SELECT count(*) INTO v_count FROM public.tool_executions WHERE id = v_tool_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A tool_execution'; END IF;

  SELECT count(*) INTO v_count FROM public.message_sources WHERE id = v_source_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A message_source'; END IF;

  SELECT count(*) INTO v_count FROM public.user_memories WHERE id = v_memory_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A user_memory'; END IF;

  SELECT count(*) INTO v_count FROM public.user_provider_settings WHERE user_id = v_user_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A user_provider_settings'; END IF;

  UPDATE public.agent_runs SET status = 'failed' WHERE id = v_run_a;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B updated User A agent_run'; END IF;

  UPDATE public.user_memories SET content = 'Hijacked' WHERE id = v_memory_a;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B updated User A user_memory'; END IF;

  DELETE FROM public.tool_executions WHERE id = v_tool_a;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B deleted User A tool_execution'; END IF;

  -- Attempt cross-owner tool_execution insert attached to User A's agent_run
  v_blocked := false;
  BEGIN
    INSERT INTO public.tool_executions (agent_run_id, user_id, tool_name, tool_call_id)
    VALUES (v_run_a, v_user_b, 'spoof', 'call_spoof');
  EXCEPTION WHEN insufficient_privilege OR foreign_key_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: User B attached tool_execution to User A agent_run';
  END IF;

  -- Attempt cross-owner message_source insert attached to User A's message
  v_blocked := false;
  BEGIN
    INSERT INTO public.message_sources (
      message_id, conversation_id, user_id, title, url, domain, position
    )
    VALUES (v_msg_asst_a, v_conv_a, v_user_b, 'Spoof', 'https://spoof.test', 'spoof.test', 99);
  EXCEPTION WHEN insufficient_privilege OR foreign_key_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: User B attached message_source to User A message';
  END IF;

  -- Attempt inserting agent_run under User A's identity
  v_blocked := false;
  BEGIN
    INSERT INTO public.agent_runs (user_id, conversation_id, provider_id, model_id)
    VALUES (v_user_a, v_conv_a, 'groq', 'llama-3.3-70b-versatile');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: User B inserted agent_run as User A';
  END IF;

  -- Attempt referencing User A's message as source of User B's memory
  v_blocked := false;
  BEGIN
    INSERT INTO public.user_memories (user_id, content, source_message_id)
    VALUES (v_user_b, 'Cross-user source ref', v_msg_user_a);
  EXCEPTION WHEN insufficient_privilege OR foreign_key_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: User B linked memory to User A message';
  END IF;

  RAISE NOTICE 'PASS: Cross-user isolation enforced across all 5 new tables';

  -- ---------------------------------------------------------------------------
  -- Test 4: Composite FK blocks cross-owner / cross-conversation links even as postgres
  -- ---------------------------------------------------------------------------
  RESET ROLE;

  v_blocked := false;
  BEGIN
    INSERT INTO public.tool_executions (agent_run_id, user_id, tool_name, tool_call_id)
    VALUES (v_run_a, v_user_b, 'fk_test', 'call_fk_mismatch');
  EXCEPTION WHEN foreign_key_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Composite FK allowed mismatched tool_executions.user_id';
  END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.message_sources (
      message_id, conversation_id, user_id, title, url, domain, position
    )
    VALUES (v_msg_user_b, v_conv_a, v_user_a, 'Wrong conv', 'https://example.com/x', 'example.com', 5);
  EXCEPTION WHEN foreign_key_violation THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Composite FK allowed mismatched message_sources conversation/message';
  END IF;

  RAISE NOTICE 'PASS: Composite foreign keys block mismatched owners even without RLS';

  -- ---------------------------------------------------------------------------
  -- Test 5: PostgreSQL anon role is explicitly denied access to all 5 tables
  -- ---------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}'::text, true);
  SET LOCAL ROLE anon;

  v_blocked := false;
  BEGIN
    SELECT count(*) INTO v_count FROM public.agent_runs;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'FAIL: anon role accessed agent_runs'; END IF;

  v_blocked := false;
  BEGIN
    SELECT count(*) INTO v_count FROM public.tool_executions;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'FAIL: anon role accessed tool_executions'; END IF;

  v_blocked := false;
  BEGIN
    SELECT count(*) INTO v_count FROM public.message_sources;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'FAIL: anon role accessed message_sources'; END IF;

  v_blocked := false;
  BEGIN
    SELECT count(*) INTO v_count FROM public.user_memories;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'FAIL: anon role accessed user_memories'; END IF;

  v_blocked := false;
  BEGIN
    SELECT count(*) INTO v_count FROM public.user_provider_settings;
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'FAIL: anon role accessed user_provider_settings'; END IF;

  RAISE NOTICE 'PASS: anon role is denied access on all 5 new tables';

  -- ---------------------------------------------------------------------------
  -- Test 6: Column-scoped ON DELETE SET NULL & ON DELETE CASCADE behavior
  -- ---------------------------------------------------------------------------
  RESET ROLE;

  -- Deleting assistant message cascades message_sources, nulls ONLY assistant_message_id on agent_runs
  DELETE FROM public.messages WHERE id = v_msg_asst_a;

  SELECT assistant_message_id INTO v_chk_msg_id FROM public.agent_runs WHERE id = v_run_a;
  IF v_chk_msg_id IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL: Deleting assistant message did not null agent_runs.assistant_message_id';
  END IF;

  SELECT count(*) INTO v_count FROM public.message_sources WHERE id = v_source_a;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: Deleting message did not cascade-delete message_sources';
  END IF;

  -- Deleting trigger message preserves user_memories with source_message_id = NULL
  DELETE FROM public.messages WHERE id = v_msg_user_a;

  SELECT source_message_id INTO v_chk_msg_id FROM public.user_memories WHERE id = v_memory_a;
  IF v_chk_msg_id IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL: Deleting source message did not null user_memories.source_message_id';
  END IF;

  -- Deleting conversation cascades agent_runs -> tool_executions
  DELETE FROM public.conversations WHERE id = v_conv_a;

  SELECT count(*) INTO v_count FROM public.agent_runs WHERE id = v_run_a;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: Deleting conversation did not cascade-delete agent_runs';
  END IF;

  SELECT count(*) INTO v_count FROM public.tool_executions WHERE id = v_tool_a;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: Deleting conversation did not cascade-delete tool_executions';
  END IF;

  RAISE NOTICE 'PASS: Column-scoped SET NULL and CASCADE behaviors verified';
END;
$$;

ROLLBACK;
