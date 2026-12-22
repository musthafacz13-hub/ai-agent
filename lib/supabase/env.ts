export type SupabaseKeySource =
  | 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'
  | 'NEXT_PUBLIC_SUPABASE_ANON_KEY'
  | null;

export interface SupabaseEnvConfig {
  url: string | null;
  key: string | null;
  keySource: SupabaseKeySource;
  configured: boolean;
  issue: string | null;
}

export function getSupabaseEnv(): SupabaseEnvConfig {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || '';
  const legacyAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';

  const key = publishableKey || legacyAnonKey || null;
  const keySource: SupabaseKeySource = publishableKey
    ? 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'
    : legacyAnonKey
      ? 'NEXT_PUBLIC_SUPABASE_ANON_KEY'
      : null;

  if (!rawUrl || !key) {
    return {
      url: rawUrl || null,
      key,
      keySource,
      configured: false,
      issue:
        'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your environment variables.',
    };
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        url: null,
        key: null,
        keySource,
        configured: false,
        issue: 'NEXT_PUBLIC_SUPABASE_URL must be a valid HTTP or HTTPS URL.',
      };
    }
  } catch {
    return {
      url: null,
      key: null,
      keySource,
      configured: false,
      issue: 'NEXT_PUBLIC_SUPABASE_URL is not a valid URL.',
    };
  }

  // Guard against accidentally placing a secret/service_role key in public env vars.
  if (key.startsWith('sb_secret_')) {
    return {
      url: null,
      key: null,
      keySource,
      configured: false,
      issue:
        'Refusing to initialize browser client with a secret Supabase key. Use NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY instead.',
    };
  }

  return {
    url: rawUrl,
    key,
    keySource,
    configured: true,
    issue: null,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv().configured;
}
