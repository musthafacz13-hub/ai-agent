import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { formatSupabaseError } from '@/lib/supabase/types';

export interface AnonymousAuthResult {
  status: 'ready' | 'unconfigured' | 'error';
  userId: string | null;
  error: string | null;
}

// Guard against duplicate anonymous sign-ins during React StrictMode double-mounts
// or concurrent initialization calls.
let inFlightAuthPromise: Promise<AnonymousAuthResult> | null = null;

function isSessionExpired(expiresAt?: number): boolean {
  if (!expiresAt) return false;
  // Treat sessions expiring within 30 seconds as needing refresh
  return expiresAt * 1000 <= Date.now() + 30_000;
}

async function resolveAnonymousSession(): Promise<AnonymousAuthResult> {
  const env = getSupabaseEnv();
  if (!env.configured) {
    return {
      status: 'unconfigured',
      userId: null,
      error: env.issue,
    };
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return {
      status: 'unconfigured',
      userId: null,
      error: 'Supabase browser client is unavailable in this context.',
    };
  }

  try {
    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) {
      return {
        status: 'error',
        userId: null,
        error: formatSupabaseError(sessionError, 'Unable to restore session.'),
      };
    }

    const existingSession = sessionData.session;
    if (existingSession?.user?.id) {
      if (isSessionExpired(existingSession.expires_at)) {
        const { data: refreshed, error: refreshError } = await client.auth.refreshSession();
        if (!refreshError && refreshed.session?.user?.id) {
          return {
            status: 'ready',
            userId: refreshed.session.user.id,
            error: null,
          };
        }
        // If refresh fails on an expired anonymous session, create a fresh anonymous session below.
      } else {
        return {
          status: 'ready',
          userId: existingSession.user.id,
          error: null,
        };
      }
    }

    const { data: signInData, error: signInError } = await client.auth.signInAnonymously();
    if (signInError) {
      const msg = signInError.message.toLowerCase();
      if (msg.includes('anonymous') && msg.includes('disabled')) {
        return {
          status: 'error',
          userId: null,
          error:
            'Anonymous Sign-Ins are disabled in Supabase. Enable them in Authentication → Providers → Anonymous Sign-Ins.',
        };
      }
      return {
        status: 'error',
        userId: null,
        error: formatSupabaseError(signInError, 'Unable to start an anonymous session.'),
      };
    }

    const userId = signInData.user?.id ?? signInData.session?.user?.id ?? null;
    if (!userId) {
      return {
        status: 'error',
        userId: null,
        error: 'Supabase did not return a user ID for the anonymous session.',
      };
    }

    return {
      status: 'ready',
      userId,
      error: null,
    };
  } catch (err) {
    return {
      status: 'error',
      userId: null,
      error: formatSupabaseError(err, 'Failed to initialize anonymous authentication.'),
    };
  }
}

export function ensureAnonymousSession(): Promise<AnonymousAuthResult> {
  if (!inFlightAuthPromise) {
    inFlightAuthPromise = resolveAnonymousSession().finally(() => {
      inFlightAuthPromise = null;
    });
  }
  return inFlightAuthPromise;
}
