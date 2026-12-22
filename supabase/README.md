# Alder V1 — Supabase Database Setup

These SQL files were prepared locally because this workspace does not have a live connection to your Supabase project. **No migrations have been executed yet.**

## Files

| File | Purpose |
| --- | --- |
| `supabase/migrations/20261222000000_v1_core_schema.sql` | Non-destructive, idempotent initial V1 schema (`profiles`, `conversations`, `messages`, `user_settings`), composite FK ownership enforcement, indexes, `updated_at` triggers, grants, and strict RLS policies. |
| `supabase/verify_v1_schema.sql` | Read-only checks confirming tables, columns, defaults, constraints, RLS status, policies, grants, indexes, and triggers. |
| `supabase/test_v1_rls.sql` | Safe `BEGIN ... ROLLBACK` test suite verifying CHECK constraints, composite FK enforcement, User A/B isolation, `anon` denial, defaults, triggers, and cascade deletes. |

## Execution Order in Supabase SQL Editor

1. Open your Supabase Dashboard → **SQL Editor** → **New query**.
2. Paste and run `supabase/migrations/20261222000000_v1_core_schema.sql`.
3. Paste and run `supabase/verify_v1_schema.sql` to inspect all tables, policies, indexes, and triggers.
4. Paste and run `supabase/test_v1_rls.sql` and confirm all `PASS:` notices appear in the output (no test rows persist because it ends with `ROLLBACK;`).

> If you use the Supabase CLI locally with your linked repo, run `supabase db push` instead of pasting the migration manually.

## Enable Anonymous Sign-Ins (Required Before Frontend Integration)

1. Open **Supabase Dashboard** → **Authentication** → **Providers** (or **Sign In / Providers**).
2. Enable **Allow anonymous sign-ins** (under User Signups / Auth settings).
3. *(Recommended)* Configure **Rate Limits** under **Authentication** → **Rate Limits** for anonymous sign-ins to prevent abuse.
4. *(Recommended)* Enable **CAPTCHA** (e.g., Turnstile) before public production launch if anonymous traffic is open.
5. **Project URL & Publishable Key** (Project Settings → API Keys): configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in your deployment environment (legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported as a fallback). **Never** expose `SUPABASE_SERVICE_ROLE_KEY` or secret keys (`sb_secret_*`) in client code.
6. **Anonymous Account Recovery Limitation**: Because V1 uses Anonymous Sign-Ins without email/OAuth linking, clearing browser site data or switching devices creates a new anonymous user ID and loses access to prior conversations until account linking/upgrade is added in a future version.

## Frontend ↔ Database Schema Mapping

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

## Auth Initialization Requirement (When Integrating Frontend Later)

- Call `supabase.auth.getSession()` first; only call `supabase.auth.signInAnonymously()` if no session exists.
- Gate all database queries behind an established authenticated session so `auth.uid()` is present.
- Handle session errors cleanly without falling back to public access or bypassing RLS.
- Note: Anonymous users create rows in `auth.users` with `role = 'authenticated'`. No `auth.users` trigger is added in V1; the client should upsert `profiles` and `user_settings` once the session initializes.
