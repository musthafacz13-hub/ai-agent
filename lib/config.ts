import { SettingsState, SupportedLanguage } from './types';

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  'English',
  'Spanish',
  'French',
  'German',
  'Japanese',
];

export const DEFAULT_SETTINGS: SettingsState = {
  theme: 'system',
  fontScale: 'default',
  enterToSend: true,
  language: 'English',
  reduceMotion: false,
};

// UI-only localStorage key (sidebar collapse state).
// Conversations, messages, and user_settings are persisted in Supabase.
export const UI_PREFERENCES_STORAGE_KEY = 'alder_v1_ui_state';
export const PREFERENCES_STORAGE_KEY = 'alder_v1_preferences';
export const CONVERSATIONS_STORAGE_KEY = 'alder_v1_conversations';
