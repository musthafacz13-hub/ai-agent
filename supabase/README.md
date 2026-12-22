# Alder V1 — Supabase Database Setup

These SQL files are prepared locally in the repository. **No migrations or tests have been executed against the live Supabase project from this workspace.**

The live Supabase project is managed separately through ChatGPT's connected Supabase integration.

## Migration & Verification Files

| File | Purpose |
| --- | --- |
| `supabase/migrations/20261222000000_v1_core_schema.sql` | Preserved initial V1 core schema (`profiles`, `conversations`, `messages`, `user_settings`), composite FK ownership enforcement, indexes, `updated_at` triggers, grants, and strict RLS policies. |
| `supabase/migrations/20261223000000_agent_v1_expansion.sql` | Non-destructive, idempotent AI Agent V1 expansion adding `agent_runs`, `tool_executions`, `message_sources`, `user_memories`, and `user_provider_settings`, plus only the missing prerequisite `UNIQUE` constraints on `messages` (`(id, user_id)` and `(id, conversation_id, user_id)`) required for composite ownership foreign keys. |
| `supabase/verify_v1_schema.sql` | Original read-only verification queries for the 4 core tables. |
| `supabase/test_v1_rls.sql` | Original transactional (`BEGIN ... ROLLBACK`) RLS test script for the 4 core tables. |
| `supabase/verify_agent_v1.sql` | Complete read-only verification script inspecting all 9 tables, columns, primary keys, foreign keys, unique constraints, CHECK constraints, indexes, RLS status, policies, role grants, and triggers. |
| `supabase/test_agent_v1_rls.sql` | Safe transactional (`BEGIN ... ROLLBACK`) RLS and integrity test suite covering the 5 new Agent V1 tables, duplicate tool-call guard, CHECK constraints, cross-user isolation, `anon` denial, column-scoped `SET NULL`, and `CASCADE` deletes. |

## Recommended Execution Order (Live Supabase Project)

1. Confirm the 4 core tables (`profiles`, `user_settings`, `conversations`, `messages`) exist and match `20261222000000_v1_core_schema.sql`.
2. Execute `supabase/migrations/20261223000000_agent_v1_expansion.sql`.
3. Execute `supabase/verify_agent_v1.sql` (read-only) to inspect all 9 tables, constraints, indexes, RLS status, policies, grants, and triggers.
4. Execute `supabase/test_agent_v1_rls.sql` and confirm all `PASS:` notices appear. Because the script wraps everything in `BEGIN ... ROLLBACK;`, no test rows persist.

> If applying through the Supabase CLI later, run `supabase db push` in order.

## Security & Authentication Notes

- **Anonymous Sign-Ins vs PostgreSQL `anon` role**: After Supabase Anonymous Sign-In succeeds, the user receives a JWT with `role = 'authenticated'` and a real `auth.uid()`. All tables explicitly revoke privileges from `PUBLIC` and `anon`, grant CRUD to `authenticated` only, and enforce strict per-user RLS policies using `(select auth.uid())`.
- **No API keys in database tables**: `user_provider_settings` stores only provider/model identifiers and feature flags (`web_search_enabled`). Never store `GROQ_API_KEY`, `OPENROUTER_API_KEY`, or other credentials in Supabase tables or browser code.
- **No service-role key in browser code**: Never expose `SUPABASE_SERVICE_ROLE_KEY` or `sb_secret_*` keys to the client.
- **Environment variables** (when live integration begins):
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (legacy fallback: `NEXT_PUBLIC_SUPABASE_ANON_KEY`)

## Schema Overview (9 Tables)

### Preserved Core Tables (4)
- `public.profiles` (`id` PK → `auth.users(id)`)
- `public.user_settings` (`user_id` PK → `auth.users(id)`)
- `public.conversations` (`id` PK, `user_id` → `auth.users(id)`, `UNIQUE (id, user_id)`)
- `public.messages` (`id` PK, `(conversation_id, user_id)` → `conversations(id, user_id)`)

### Added Agent V1 Tables (5)
- `public.agent_runs` — Tracks each AI run with provider/model IDs, status, error fields, JSONB `usage`, timestamps, and composite ownership FKs to `conversations` and nullable `trigger_message_id` / `assistant_message_id` (`ON DELETE SET NULL (col)`).
- `public.tool_executions` — Tracks tool invocations per run with `UNIQUE (agent_run_id, tool_call_id)` duplicate guard, JSONB `input`/`output`, status, and composite FK `(agent_run_id, user_id)` → `agent_runs(id, user_id)`.
- `public.message_sources` — Stores web-search citations tied to `(message_id, conversation_id, user_id)` with `https?://` URL validation, unique `(message_id, position)` and `(message_id, url)`.
- `public.user_memories` — Long-term user memory entries with category/status/importance checks, JSONB `metadata`, and optional composite FK `(source_message_id, user_id)` → `messages(id, user_id) ON DELETE SET NULL (source_message_id)`.
- `public.user_provider_settings` — Per-user default/fallback provider & model preferences and `web_search_enabled` toggle, without any API credentials.

## Frontend ↔ Database Mapping (Core Tables)

| App (`lib/types.ts` / `lib/config.ts`) | Database (`public.*`) | Notes |
| --- | --- | --- |
| `ChatMessage.status: 'streaming'` | `messages.status = 'pending'` | Map on write/read |
| `ChatMessage.status: 'complete'` | `messages.status = 'completed'` | Map on write/read |
| `ChatMessage.status: 'error'` | `messages.status = 'failed'` | Map on write/read |
| `ChatMessage.modelId` | `messages.metadata->>'modelId'` | Stored in JSONB object |
| `ChatMessage.providerId` | `messages.metadata->>'providerId'` | `'groq'` or `'openrouter'` |
| `ChatMessage.error` | `messages.metadata->>'error'` | Stored in JSONB object |
| `Conversation.modelId` | `conversations.model_id` | Nullable text |
| `Conversation.isPinned`, `isArchived` | `conversations.is_pinned`, `is_archived` | Default `false` |
| `SettingsState.theme` | `user_settings.theme` | Default `'system'` |
| `SettingsState.fontScale` | `user_settings.font_scale` | Default `'default'` |
| `SettingsState.language` | `user_settings.language` | Default `'English'` |
| `SettingsState.enterToSend` | `user_settings.enter_to_send` | Default `true` |
| `SettingsState.reduceMotion` | `user_settings.reduce_motion` | Default `false` |

## Anonymous Account Recovery Limitation

Because V1 uses Anonymous Sign-Ins without email/OAuth account linking, clearing browser storage or switching devices creates a new anonymous user ID and loses access to prior records until account linking/upgrade is added in a future phase.
