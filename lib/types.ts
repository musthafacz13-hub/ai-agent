export type ScreenId =
  | 'home'
  | 'new-chat'
  | 'chat'
  | 'history'
  | 'search'
  | 'models'
  | 'settings-general'
  | 'settings-appearance';

export type ThemeMode = 'light' | 'dark' | 'system';

export type FontScale = 'compact' | 'default' | 'comfortable';

export type SupportedLanguage = 'English' | 'Spanish' | 'French' | 'German' | 'Japanese';

export type AuthStatus =
  | 'initializing'
  | 'authenticated'
  | 'unauthenticated'
  | 'unconfigured'
  | 'error';

export type StorageBackend = 'supabase' | 'unconfigured';

export type {
  ProviderId,
  ProviderConnectionStatus,
  AIProviderModel as ProviderModel,
  AIProviderStatus as ProviderInfo,
  ProviderStatusResponse,
} from '@/lib/ai/types';

import type { ProviderId } from '@/lib/ai/types';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  modelId?: string;
  providerId?: ProviderId;
  status?: 'streaming' | 'complete' | 'error';
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  modelId: string;
  providerId?: ProviderId;
  isPinned: boolean;
  isArchived: boolean;
  messages: ChatMessage[];
}

export interface SettingsState {
  theme: ThemeMode;
  fontScale: FontScale;
  enterToSend: boolean;
  language: SupportedLanguage;
  reduceMotion: boolean;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'warning';
}
