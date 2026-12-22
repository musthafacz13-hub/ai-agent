import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import {
  DbUserSettingsRow,
  RepositoryResult,
  formatSupabaseError,
  mapDbSettingsToClient,
} from '@/lib/supabase/types';
import { SettingsState } from '@/lib/types';

export async function loadUserSettings(
  userId: string
): Promise<RepositoryResult<SettingsState | null>> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: false, data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await client
    .from('user_settings')
    .select('user_id, theme, font_scale, language, enter_to_send, reduce_motion, created_at, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      data: null,
      error: formatSupabaseError(error, 'Unable to load saved settings.'),
    };
  }

  if (!data) {
    return { ok: true, data: null };
  }

  return {
    ok: true,
    data: mapDbSettingsToClient(data as DbUserSettingsRow),
  };
}

export async function saveUserSettings(
  userId: string,
  settings: SettingsState
): Promise<RepositoryResult<SettingsState>> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: false, data: settings, error: 'Supabase is not configured.' };
  }

  const { data, error } = await client
    .from('user_settings')
    .upsert(
      {
        user_id: userId,
        theme: settings.theme,
        font_scale: settings.fontScale,
        language: settings.language,
        enter_to_send: settings.enterToSend,
        reduce_motion: settings.reduceMotion,
      },
      { onConflict: 'user_id' }
    )
    .select('user_id, theme, font_scale, language, enter_to_send, reduce_motion, created_at, updated_at')
    .single();

  if (error) {
    return {
      ok: false,
      data: settings,
      error: formatSupabaseError(error, 'Unable to save settings.'),
    };
  }

  return {
    ok: true,
    data: mapDbSettingsToClient(data as DbUserSettingsRow),
  };
}
