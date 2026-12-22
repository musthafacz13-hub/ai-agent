import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseEnv } from '@/lib/supabase/env';

/**
 * Creates a request-scoped server Supabase client that forwards the caller's
 * verified Bearer JWT so Postgres RLS (auth.uid()) remains enforced.
 * Never uses SUPABASE_SERVICE_ROLE_KEY.
 */
export function createSupabaseServerClient(accessToken?: string | null): SupabaseClient | null {
  const env = getSupabaseEnv();
  if (!env.configured || !env.url || !env.key) {
    return null;
  }

  const globalHeaders: Record<string, string> = {};
  if (accessToken?.trim()) {
    globalHeaders.Authorization = `Bearer ${accessToken.trim()}`;
  }

  return createClient(env.url, env.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: globalHeaders,
    },
  });
}
