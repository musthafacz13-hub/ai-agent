import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { formatSupabaseError } from '@/lib/supabase/types';
import {
  AuthCallbackErrorReason,
  buildAuthCallbackUrl,
  classifyAuthCallbackError,
  classifyMagicLinkSendError,
  isNetworkAuthError,
  MagicLinkSendErrorCode,
  parseAuthCallbackUrl,
  sanitizeInternalNextPath,
  validateEmailAddress,
} from '@/lib/supabase/auth-helpers';

export interface SessionRestoreResult {
  status: 'authenticated' | 'unauthenticated' | 'unconfigured' | 'error';
  userId: string | null;
  email: string | null;
  isAnonymous: boolean;
  error: string | null;
}

export type MagicLinkSendResult =
  | {
      status: 'sent';
      mode: 'sign_in' | 'link_anonymous';
      email: string;
    }
  | {
      status: 'conflict_existing_account';
      email: string;
      message: string;
    }
  | {
      status: 'error';
      code: MagicLinkSendErrorCode;
      message: string;
    };

export type CallbackCompletionResult =
  | {
      status: 'authenticated';
      userId: string;
      email: string | null;
      isAnonymous: boolean;
      nextPath: string;
    }
  | {
      status: 'error';
      reason: AuthCallbackErrorReason;
      message: string;
      nextPath: string;
    };

// Single-flight guards prevent duplicate calls under React StrictMode double-mounts.
let inFlightRestorePromise: Promise<SessionRestoreResult> | null = null;
const callbackPromiseCache = new Map<string, Promise<CallbackCompletionResult>>();

function isSessionExpiringSoon(expiresAt?: number): boolean {
  if (!expiresAt) return false;
  // Refresh tokens within 30 seconds of expiry
  return expiresAt * 1000 <= Date.now() + 30_000;
}

async function resolveAuthSession(): Promise<SessionRestoreResult> {
  const env = getSupabaseEnv();
  if (!env.configured) {
    return {
      status: 'unconfigured',
      userId: null,
      email: null,
      isAnonymous: false,
      error: env.issue,
    };
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return {
      status: 'unconfigured',
      userId: null,
      email: null,
      isAnonymous: false,
      error: 'Supabase browser client is unavailable in this context.',
    };
  }

  try {
    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) {
      return {
        status: 'error',
        userId: null,
        email: null,
        isAnonymous: false,
        error: formatSupabaseError(sessionError, 'Unable to restore session.'),
      };
    }

    const existingSession = sessionData.session;
    if (!existingSession?.user?.id) {
      return {
        status: 'unauthenticated',
        userId: null,
        email: null,
        isAnonymous: false,
        error: null,
      };
    }

    if (isSessionExpiringSoon(existingSession.expires_at)) {
      const { data: refreshed, error: refreshError } = await client.auth.refreshSession();
      if (!refreshError && refreshed.session?.user?.id) {
        return {
          status: 'authenticated',
          userId: refreshed.session.user.id,
          email: refreshed.session.user.email ?? null,
          isAnonymous: Boolean(refreshed.session.user.is_anonymous),
          error: null,
        };
      }

      if (refreshError && isNetworkAuthError(refreshError)) {
        return {
          status: 'error',
          userId: null,
          email: null,
          isAnonymous: false,
          error: 'Could not refresh your session due to a network error. Retry below.',
        };
      }

      // Expired or revoked refresh token: clear local stale session cleanly.
      await client.auth.signOut({ scope: 'local' });
      return {
        status: 'unauthenticated',
        userId: null,
        email: null,
        isAnonymous: false,
        error: null,
      };
    }

    return {
      status: 'authenticated',
      userId: existingSession.user.id,
      email: existingSession.user.email ?? null,
      isAnonymous: Boolean(existingSession.user.is_anonymous),
      error: null,
    };
  } catch (err) {
    return {
      status: 'error',
      userId: null,
      email: null,
      isAnonymous: false,
      error: formatSupabaseError(err, 'Failed to restore authentication state.'),
    };
  }
}

export function restoreAuthSession(): Promise<SessionRestoreResult> {
  if (!inFlightRestorePromise) {
    inFlightRestorePromise = resolveAuthSession().finally(() => {
      inFlightRestorePromise = null;
    });
  }
  return inFlightRestorePromise;
}

export async function sendMagicLink(
  rawEmail: string,
  options?: {
    nextPath?: string;
    forceSwitchAccount?: boolean;
  }
): Promise<MagicLinkSendResult> {
  const validation = validateEmailAddress(rawEmail);
  if (!validation.valid) {
    return {
      status: 'error',
      code: 'invalid_email',
      message: validation.error ?? 'Enter a valid email address.',
    };
  }

  const env = getSupabaseEnv();
  if (!env.configured) {
    return {
      status: 'error',
      code: 'unconfigured',
      message: env.issue ?? 'Supabase authentication is not configured.',
    };
  }

  const client = getSupabaseBrowserClient();
  if (!client || typeof window === 'undefined') {
    return {
      status: 'error',
      code: 'unconfigured',
      message: 'Authentication is only available in the browser.',
    };
  }

  const emailRedirectTo = buildAuthCallbackUrl(
    window.location.origin,
    sanitizeInternalNextPath(options?.nextPath)
  );

  try {
    const { data: sessionData } = await client.auth.getSession();
    const activeUser = sessionData.session?.user ?? null;

    // Preserve an existing anonymous user's auth.uid() & data by linking the email directly.
    if (activeUser?.is_anonymous && !options?.forceSwitchAccount) {
      const { error: updateError } = await client.auth.updateUser(
        { email: validation.email },
        { emailRedirectTo }
      );

      if (!updateError) {
        return {
          status: 'sent',
          mode: 'link_anonymous',
          email: validation.email,
        };
      }

      const classified = classifyMagicLinkSendError(updateError);
      if (classified.code === 'email_exists') {
        return {
          status: 'conflict_existing_account',
          email: validation.email,
          message:
            'An Alder account already uses this email address. Switching to it will sign out of this browser’s anonymous workspace.',
        };
      }

      return {
        status: 'error',
        code: classified.code,
        message: classified.message,
      };
    }

    // Standard Magic Link sign-in / account creation (also used when user explicitly confirms switching).
    const { error: otpError } = await client.auth.signInWithOtp({
      email: validation.email,
      options: {
        emailRedirectTo,
        shouldCreateUser: true,
      },
    });

    if (otpError) {
      const classified = classifyMagicLinkSendError(otpError);
      return {
        status: 'error',
        code: classified.code,
        message: classified.message,
      };
    }

    return {
      status: 'sent',
      mode: 'sign_in',
      email: validation.email,
    };
  } catch (err) {
    const classified = classifyMagicLinkSendError(err);
    return {
      status: 'error',
      code: classified.code,
      message: classified.message,
    };
  }
}

async function resolveMagicLinkCallback(rawHref: string): Promise<CallbackCompletionResult> {
  const parsed = parseAuthCallbackUrl(rawHref);

  const env = getSupabaseEnv();
  if (!env.configured) {
    return {
      status: 'error',
      reason: 'unconfigured',
      message: env.issue ?? 'Supabase authentication is not configured.',
      nextPath: parsed.nextPath,
    };
  }

  const client = getSupabaseBrowserClient();
  if (!client) {
    return {
      status: 'error',
      reason: 'unconfigured',
      message: 'Supabase browser client is unavailable in this context.',
      nextPath: parsed.nextPath,
    };
  }

  if (parsed.error || parsed.errorCode || parsed.errorDescription) {
    const classified = classifyAuthCallbackError({
      error: parsed.error,
      errorCode: parsed.errorCode,
      errorDescription: parsed.errorDescription,
    });
    return {
      status: 'error',
      reason: classified.reason,
      message: classified.message,
      nextPath: parsed.nextPath,
    };
  }

  try {
    if (parsed.code) {
      const { data, error } = await client.auth.exchangeCodeForSession(parsed.code);
      if (error) {
        // Guard against reload / duplicate exchange if a valid session already landed in storage.
        const { data: currentSession } = await client.auth.getSession();
        if (currentSession.session?.user?.id && !currentSession.session.user.is_anonymous) {
          return {
            status: 'authenticated',
            userId: currentSession.session.user.id,
            email: currentSession.session.user.email ?? null,
            isAnonymous: false,
            nextPath: parsed.nextPath,
          };
        }
        const classified = classifyAuthCallbackError({
          errorCode: (error as { code?: string }).code,
          message: error.message,
        });
        return {
          status: 'error',
          reason: classified.reason,
          message: classified.message,
          nextPath: parsed.nextPath,
        };
      }

      const user = data.user ?? data.session?.user ?? null;
      if (!user?.id) {
        return {
          status: 'error',
          reason: 'used_or_invalid',
          message: 'No user session was returned from this sign-in link.',
          nextPath: parsed.nextPath,
        };
      }

      return {
        status: 'authenticated',
        userId: user.id,
        email: user.email ?? null,
        isAnonymous: Boolean(user.is_anonymous),
        nextPath: parsed.nextPath,
      };
    }

    if (parsed.tokenHash && parsed.otpType) {
      const { data, error } = await client.auth.verifyOtp({
        token_hash: parsed.tokenHash,
        type: parsed.otpType,
      });

      if (error) {
        const classified = classifyAuthCallbackError({
          errorCode: (error as { code?: string }).code,
          message: error.message,
        });
        return {
          status: 'error',
          reason: classified.reason,
          message: classified.message,
          nextPath: parsed.nextPath,
        };
      }

      const user = data.user ?? data.session?.user ?? null;
      if (!user?.id) {
        return {
          status: 'error',
          reason: 'used_or_invalid',
          message: 'Verification completed without an active user session.',
          nextPath: parsed.nextPath,
        };
      }

      return {
        status: 'authenticated',
        userId: user.id,
        email: user.email ?? null,
        isAnonymous: Boolean(user.is_anonymous),
        nextPath: parsed.nextPath,
      };
    }

    if (parsed.accessToken && parsed.refreshToken) {
      const { data, error } = await client.auth.setSession({
        access_token: parsed.accessToken,
        refresh_token: parsed.refreshToken,
      });

      if (error || !data.session?.user?.id) {
        const classified = classifyAuthCallbackError({
          errorCode: (error as { code?: string } | null)?.code,
          message: error?.message,
        });
        return {
          status: 'error',
          reason: classified.reason,
          message: classified.message,
          nextPath: parsed.nextPath,
        };
      }

      return {
        status: 'authenticated',
        userId: data.session.user.id,
        email: data.session.user.email ?? null,
        isAnonymous: Boolean(data.session.user.is_anonymous),
        nextPath: parsed.nextPath,
      };
    }

    // No auth parameters in URL — check whether a session is already established (e.g. reload)
    const { data: sessionData } = await client.auth.getSession();
    if (sessionData.session?.user?.id) {
      return {
        status: 'authenticated',
        userId: sessionData.session.user.id,
        email: sessionData.session.user.email ?? null,
        isAnonymous: Boolean(sessionData.session.user.is_anonymous),
        nextPath: parsed.nextPath,
      };
    }

    return {
      status: 'error',
      reason: 'used_or_invalid',
      message: 'This callback URL does not contain a valid sign-in token.',
      nextPath: parsed.nextPath,
    };
  } catch (err) {
    const classified = classifyAuthCallbackError({
      message: err instanceof Error ? err.message : null,
    });
    return {
      status: 'error',
      reason: classified.reason,
      message: classified.message,
      nextPath: parsed.nextPath,
    };
  }
}

export function completeMagicLinkCallback(rawHref: string): Promise<CallbackCompletionResult> {
  const parsed = parseAuthCallbackUrl(rawHref);
  const cacheKey = parsed.code ?? parsed.tokenHash ?? parsed.accessToken ?? rawHref;

  const existing = callbackPromiseCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const promise = resolveMagicLinkCallback(rawHref).then((result) => {
    // Allow retry after non-single-use network errors; keep resolved single-use code results cached.
    if (result.status === 'error' && result.reason === 'network') {
      callbackPromiseCache.delete(cacheKey);
    }
    return result;
  });

  callbackPromiseCache.set(cacheKey, promise);
  return promise;
}

export async function signOutSession(): Promise<{ ok: boolean; error: string | null }> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: true, error: null };
  }

  try {
    const { error } = await client.auth.signOut();
    if (error) {
      // Ensure local tokens are cleared even if global sign-out request fails.
      await client.auth.signOut({ scope: 'local' });
      return {
        ok: true,
        error: formatSupabaseError(error, 'Signed out locally.'),
      };
    }
    return { ok: true, error: null };
  } catch (err) {
    await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
    return {
      ok: true,
      error: formatSupabaseError(err, 'Signed out locally.'),
    };
  }
}
