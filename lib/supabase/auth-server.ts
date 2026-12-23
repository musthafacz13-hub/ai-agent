import { NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface VerifiedServerUser {
  id: string;
  email: string | null;
  isAnonymous: boolean;
  accessToken: string;
}

export type ServerAuthResult =
  | { ok: true; user: VerifiedServerUser }
  | { ok: false; status: 401 | 503; error: string };

export function extractBearerToken(req: NextRequest): string | null {
  const header = req.headers.get('authorization');
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  const token = match?.[1]?.trim();
  return token ? token : null;
}

/**
 * Verifies the caller's Supabase Bearer JWT server-side via auth.getUser(token).
 * Never trusts client-supplied user IDs and never uses SUPABASE_SERVICE_ROLE_KEY.
 */
export async function requireAuthenticatedUser(req: NextRequest): Promise<ServerAuthResult> {
  const token = extractBearerToken(req);
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'Authentication required. Missing Bearer token.',
    };
  }

  const client = createSupabaseServerClient(token);
  if (!client) {
    return {
      ok: false,
      status: 503,
      error: 'Supabase authentication is not configured on the server.',
    };
  }

  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user?.id) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid or expired authentication session.',
    };
  }

  return {
    ok: true,
    user: {
      id: data.user.id,
      email: data.user.email ?? null,
      isAnonymous: Boolean(data.user.is_anonymous),
      accessToken: token,
    },
  };
}
