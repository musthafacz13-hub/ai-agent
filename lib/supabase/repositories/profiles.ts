import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { RepositoryResult, formatSupabaseError } from '@/lib/supabase/types';

export async function ensureProfile(userId: string): Promise<RepositoryResult<null>> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: false, data: null, error: 'Supabase is not configured.' };
  }

  const { error } = await client
    .from('profiles')
    .upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true });

  if (error) {
    return {
      ok: false,
      data: null,
      error: formatSupabaseError(error, 'Unable to initialize user profile.'),
    };
  }

  return { ok: true, data: null };
}
