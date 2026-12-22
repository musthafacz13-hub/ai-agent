-- AI Agent V1: Authenticated privilege hardening
-- Already applied to the live Supabase database.
-- This file synchronizes the migration history with GitHub.
REVOKE ALL PRIVILEGES ON TABLE
  public.agent_runs,
  public.tool_executions,
  public.message_sources,
  public.user_memories,
  public.user_provider_settings
FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.agent_runs,
  public.tool_executions,
  public.message_sources,
  public.user_memories,
  public.user_provider_settings
TO authenticated;
