# Alder V1 — Supabase Database Setup

These SQL files are prepared locally in the repository. **No migrations or tests have been executed against the live Supabase project from this workspace.**

> **Important warning — live Supabase migration history:** This workspace has **no Supabase connector or database access**. Live Supabase migration history has **not** been inspected, repaired, or verified here. The previously synthetic expansion timestamp (`20261223000000_agent_v1_expansion.sql`) was re-ordered in this repository to `20261222010000_agent_v1_expansion.sql` so clean-install replay runs in valid dependency order before the already-applied hardening migration (`20261222090710`). Separately, `20261222091500_v1_core_authenticated_privilege_hardening.sql` has **not** been applied to the live Supabase database yet.

## Migration Execution Order (4 Migrations)

| Order | File | What It Does | Dependencies |
| --- | --- | --- | --- |
| 1 | `supabase/migrations/20261222000000_v1_core_schema.sql` | Initial V1 core schema (`profiles`, `conversations`, `messages`, `user_settings`), composite FK ownership enforcement, indexes, `updated_at` triggers, `anon` revokes, `authenticated` CRUD grants, and strict RLS policies. | `auth.users(id)`, `pgcrypto`, `authenticated` / `anon` roles |
| 2 | `supabase/migrations/20261222010000_agent_v1_expansion.sql` | Non-destructive, idempotent AI Agent V1 expansion adding `agent_runs`, `tool_executions`, `message_sources`, `user_memories`, and `user_provider_settings`, plus prerequisite `UNIQUE` constraints on `messages` (`(id, user_id)` and `(id, conversation_id, user_id)`), indexes, triggers, `PUBLIC`/`anon` revokes, `authenticated` CRUD grants, and 20 strict RLS policies. *(Renamed from synthetic `20261223000000_agent_v1_expansion.sql` to fix CLI replay ordering.)* | `20261222000000_v1_core_schema.sql`, PostgreSQL 15+ (live DB is PG 17) |
| 3 | `supabase/migrations/20261222090710_agent_v1_authenticated_privilege_hardening.sql` | Explicitly runs `REVOKE ALL PRIVILEGES ... FROM authenticated;` then `GRANT SELECT, INSERT, UPDATE, DELETE ... TO authenticated;` on the 5 Agent V1 tables (`agent_runs`, `tool_executions`, `message_sources`, `user_memories`, `user_provider_settings`). Recorded as already applied in the live Supabase database at version `20261222090710`. | `20261222010000_agent_v1_expansion.sql` |
| 4 | `supabase/migrations/20261222091500_v1_core_authenticated_privilege_hardening.sql` | Atomic (`BEGIN; ... COMMIT;`) privilege hardening revoking all privileges on the 4 core tables (`profiles`, `user_settings`, `conversations`, `messages`) from `authenticated` (removing unnecessary `TRUNCATE`, `REFERENCES`, `TRIGGER`, etc.) and granting strictly `SELECT, INSERT, UPDATE, DELETE` back to `authenticated`. **Prepared locally; not yet applied to live Supabase.** | `20261222000000_v1_core_schema.sql` |

## Verification & Test Scripts

| File | Purpose |
| --- | --- |
| `supabase/verify_v1_schema.sql` | Original read-only verification queries for the 4 core tables. |
| `supabase/test_v1_rls.sql` | Original transactional (`BEGIN ... ROLLBACK`) RLS test script for the 4 core tables. |
| `supabase/verify_agent_v1.sql` | Complete read-only verification script inspecting all 9 tables, columns, primary keys, foreign keys, unique constraints, CHECK constraints, indexes, RLS status, policies, role grants, and triggers. |
| `supabase/test_agent_v1_rls.sql` | Safe transactional (`BEGIN ... ROLLBACK`) RLS and integrity test suite covering the 5 new Agent V1 tables, duplicate tool-call guard, CHECK constraints, cross-user isolation, `anon` denial, column-scoped `SET NULL`, and `CASCADE` deletes. |

## Applying Migrations in a Fresh Development Environment

For a brand-new local or empty development database (never run reset commands against production):

1. Ensure the target environment runs PostgreSQL 15+ (Supabase uses PG 17).
2. Apply migrations in exact lexicographical filename order (via `supabase db reset` on a local instance or `supabase db push` on a fresh dev project):
   1. `20261222000000_v1_core_schema.sql`
   2. `20261222010000_agent_v1_expansion.sql`
   3. `20261222090710_agent_v1_authenticated_privilege_hardening.sql`
   4. `20261222091500_v1_core_authenticated_privilege_hardening.sql`
3. Run `supabase/verify_agent_v1.sql` (read-only) to confirm all 9 tables, constraints, RLS policies, triggers, and `authenticated` role grants (`SELECT`, `INSERT`, `UPDATE`, `DELETE` only — no `TRUNCATE`, `REFERENCES`, or `TRIGGER`).
4. Run `supabase/test_agent_v1_rls.sql` and confirm all `PASS:` notices appear (`BEGIN ... ROLLBACK;` leaves no persisted test rows).

## Remaining Live Supabase Work (Requires Separate Supabase Access)

Because this workspace cannot connect to Supabase, handle these steps separately via your Supabase database manager or CLI:

1. Inspect `SELECT version, name FROM supabase_migrations.schema_migrations ORDER BY version ASC;` on the live project to confirm what version string was recorded for the expansion migration (`20261223000000` vs. another timestamp vs. unrecorded).
2. Reconcile `supabase_migrations.schema_migrations` so live history aligns with `20261222010000_agent_v1_expansion.sql` (metadata-only repair — do **not** drop or recreate tables).
3. Review and apply `20261222091500_v1_core_authenticated_privilege_hardening.sql` to harden the 4 core tables in the live database.
4. Re-run `supabase/verify_agent_v1.sql` (read-only) to verify privileges on all 9 tables.

## Security & Authentication Notes

- **Anonymous Sign-Ins vs PostgreSQL `anon` role**: After Supabase Anonymous Sign-In succeeds, the user receives a JWT with `role = 'authenticated'` and a real `auth.uid()`. All tables revoke privileges from `anon` (and `PUBLIC` on the 5 expansion tables), restrict `authenticated` to `SELECT, INSERT, UPDATE, DELETE` only, and enforce strict per-user RLS policies using `(select auth.uid())`.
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
