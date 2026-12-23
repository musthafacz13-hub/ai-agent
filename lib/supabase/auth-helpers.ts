export type AuthCallbackErrorReason =
  | 'expired'
  | 'used_or_invalid'
  | 'access_denied'
  | 'pkce_mismatch'
  | 'unconfigured'
  | 'network'
  | 'unknown';

export type MagicLinkSendErrorCode =
  | 'invalid_email'
  | 'email_exists'
  | 'rate_limited'
  | 'unconfigured'
  | 'network'
  | 'unknown';

export interface ParsedAuthCallbackUrl {
  code: string | null;
  tokenHash: string | null;
  otpType: 'magiclink' | 'email' | 'email_change' | 'signup' | null;
  accessToken: string | null;
  refreshToken: string | null;
  error: string | null;
  errorCode: string | null;
  errorDescription: string | null;
  nextPath: string;
}

const VALID_OTP_TYPES = new Set(['magiclink', 'email', 'email_change', 'signup']);

const AUTH_ERROR_ENUM_MESSAGES: Record<AuthCallbackErrorReason, string> = {
  expired: 'This Magic Link has expired. Request a new link to continue.',
  used_or_invalid:
    'This Magic Link is invalid or has already been used. Request a fresh link to sign in.',
  access_denied: 'Sign-in was cancelled or denied. Request a new Magic Link when ready.',
  pkce_mismatch:
    'This sign-in link must be opened in the same browser where it was requested, or it has already been used. Request a fresh Magic Link.',
  unconfigured:
    'Supabase authentication is not configured for this environment.',
  network: 'Could not verify your sign-in link due to a network error. Please try again.',
  unknown: 'Unable to complete sign-in from this link. Please request a fresh Magic Link.',
};

export function normalizeEmailInput(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateEmailAddress(raw: string): { valid: boolean; email: string; error?: string } {
  const email = normalizeEmailInput(raw);
  if (!email) {
    return { valid: false, email, error: 'Enter your email address.' };
  }
  if (email.length > 254) {
    return { valid: false, email, error: 'Email address is too long.' };
  }
  // Practical RFC-aligned email validation without spaces or control chars
  const emailRegex = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/;
  if (!emailRegex.test(email)) {
    return { valid: false, email, error: 'Enter a valid email address.' };
  }
  return { valid: true, email };
}

/**
 * Validates that a post-auth redirect target is a strict same-origin relative path.
 * Blocks protocol-relative URLs (//evil.com), external origins, backslashes, and control chars.
 */
export function sanitizeInternalNextPath(rawPath: string | null | undefined): string {
  if (!rawPath) return '/';
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/')) return '/';
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return '/';
  if (/[\x00-\x1f\x7f\\]/.test(trimmed)) return '/';

  try {
    const base = 'https://alder.local';
    const parsed = new URL(trimmed, base);
    if (parsed.origin !== base) return '/';
    return `${parsed.pathname}${parsed.search}${parsed.hash}` || '/';
  } catch {
    return '/';
  }
}

export function buildAuthCallbackUrl(origin: string, nextPath: string = '/'): string {
  const safeOrigin = origin.replace(/\/+$/, '');
  const safeNext = sanitizeInternalNextPath(nextPath);
  const url = new URL(`${safeOrigin}/auth/callback`);
  if (safeNext !== '/') {
    url.searchParams.set('next', safeNext);
  }
  return url.toString();
}

export function parseAuthCallbackUrl(rawHref: string): ParsedAuthCallbackUrl {
  const url = new URL(rawHref);
  const query = url.searchParams;
  const hashRaw = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
  const hashParams = new URLSearchParams(hashRaw);

  const pick = (key: string): string | null => {
    const q = query.get(key)?.trim();
    if (q) return q;
    const h = hashParams.get(key)?.trim();
    return h || null;
  };

  const rawType = pick('type');
  const otpType =
    rawType && VALID_OTP_TYPES.has(rawType)
      ? (rawType as ParsedAuthCallbackUrl['otpType'])
      : null;

  return {
    code: pick('code'),
    tokenHash: pick('token_hash'),
    otpType,
    accessToken: pick('access_token'),
    refreshToken: pick('refresh_token'),
    error: pick('error'),
    errorCode: pick('error_code'),
    errorDescription: pick('error_description'),
    nextPath: sanitizeInternalNextPath(query.get('next')),
  };
}

export function getCallbackNoticeFromQueryParam(rawCode: string | null): string | null {
  if (!rawCode) return null;
  const key = rawCode.trim() as AuthCallbackErrorReason;
  return key in AUTH_ERROR_ENUM_MESSAGES ? AUTH_ERROR_ENUM_MESSAGES[key] : null;
}

export function classifyAuthCallbackError(input: {
  error?: string | null;
  errorCode?: string | null;
  errorDescription?: string | null;
  message?: string | null;
}): { reason: AuthCallbackErrorReason; message: string } {
  const combined = [
    input.errorCode,
    input.error,
    input.errorDescription,
    input.message,
  ]
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .join(' ')
    .toLowerCase();

  if (
    combined.includes('otp_expired') ||
    combined.includes('expired') ||
    combined.includes('token has expired')
  ) {
    return { reason: 'expired', message: AUTH_ERROR_ENUM_MESSAGES.expired };
  }

  if (
    combined.includes('pkce') ||
    combined.includes('code verifier') ||
    combined.includes('code_verifier') ||
    combined.includes('flow_state_not_found') ||
    combined.includes('flow_state_expired') ||
    combined.includes('flow state')
  ) {
    return { reason: 'pkce_mismatch', message: AUTH_ERROR_ENUM_MESSAGES.pkce_mismatch };
  }

  if (combined.includes('access_denied')) {
    return { reason: 'access_denied', message: AUTH_ERROR_ENUM_MESSAGES.access_denied };
  }

  if (
    combined.includes('failed to fetch') ||
    combined.includes('networkerror') ||
    combined.includes('network request failed') ||
    combined.includes('load failed')
  ) {
    return { reason: 'network', message: AUTH_ERROR_ENUM_MESSAGES.network };
  }

  if (
    combined.includes('invalid') ||
    combined.includes('already') ||
    combined.includes('otp_disabled') ||
    combined.includes('not found') ||
    combined.includes('used')
  ) {
    return { reason: 'used_or_invalid', message: AUTH_ERROR_ENUM_MESSAGES.used_or_invalid };
  }

  return { reason: 'unknown', message: AUTH_ERROR_ENUM_MESSAGES.unknown };
}

export function classifyMagicLinkSendError(err: unknown): {
  code: MagicLinkSendErrorCode;
  message: string;
} {
  const record =
    err && typeof err === 'object'
      ? (err as { code?: string; status?: number; message?: string })
      : {};
  const msg = (record.message ?? '').toLowerCase();
  const code = (record.code ?? '').toLowerCase();

  if (
    code === 'email_exists' ||
    msg.includes('already been registered') ||
    msg.includes('already exists') ||
    msg.includes('email_exists')
  ) {
    return {
      code: 'email_exists',
      message: 'An Alder account with this email address already exists.',
    };
  }

  if (
    code === 'over_email_send_rate_limit' ||
    record.status === 429 ||
    msg.includes('rate limit') ||
    msg.includes('too many requests') ||
    msg.includes('for security purposes') ||
    msg.includes('once every')
  ) {
    return {
      code: 'rate_limited',
      message: 'Too many link requests. Wait a moment before sending another Magic Link.',
    };
  }

  if (
    code === 'email_address_invalid' ||
    msg.includes('invalid email') ||
    msg.includes('unable to validate email')
  ) {
    return {
      code: 'invalid_email',
      message: 'Please enter a valid email address.',
    };
  }

  if (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed')
  ) {
    return {
      code: 'network',
      message: 'Network error while sending the Magic Link. Check your connection and try again.',
    };
  }

  return {
    code: 'unknown',
    message:
      record.message && record.message.trim().length > 0 && record.message.length <= 160
        ? record.message
        : 'Unable to send Magic Link right now. Please try again.',
  };
}

export function isNetworkAuthError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const msg = ((err as { message?: string }).message ?? '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed')
  );
}
