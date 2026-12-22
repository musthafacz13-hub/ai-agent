import { FontScale, SupportedLanguage, ThemeMode, ProviderId, ChatMessage, Conversation, SettingsState } from '@/lib/types';

export type DbMessageStatus = 'pending' | 'completed' | 'failed';

export interface DbProfileRow {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbConversationRow {
  id: string;
  user_id: string;
  title: string;
  model_id: string | null;
  is_pinned: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbMessageMetadata {
  modelId?: string;
  providerId?: ProviderId;
  error?: string;
}

export interface DbMessageRow {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  status: DbMessageStatus;
  metadata: DbMessageMetadata | null;
  created_at: string;
}

export interface DbUserSettingsRow {
  user_id: string;
  theme: ThemeMode;
  font_scale: FontScale;
  language: SupportedLanguage;
  enter_to_send: boolean;
  reduce_motion: boolean;
  created_at: string;
  updated_at: string;
}

export interface RepositoryResult<T> {
  ok: boolean;
  data: T;
  error?: string;
}

export function toDbMessageStatus(status: ChatMessage['status']): DbMessageStatus {
  switch (status) {
    case 'streaming':
      return 'pending';
    case 'error':
      return 'failed';
    case 'complete':
    default:
      return 'completed';
  }
}

export function fromDbMessageStatus(status: DbMessageStatus): NonNullable<ChatMessage['status']> {
  switch (status) {
    case 'pending':
      return 'streaming';
    case 'failed':
      return 'error';
    case 'completed':
    default:
      return 'complete';
  }
}

export function mapDbMessageToClient(row: DbMessageRow): ChatMessage {
  const metadata =
    row.metadata && typeof row.metadata === 'object' ? row.metadata : {};
  const mappedStatus = fromDbMessageStatus(row.status);
  // Prevent reloading stale pending rows as indefinitely streaming in UI
  const resolvedStatus: NonNullable<ChatMessage['status']> =
    mappedStatus === 'streaming'
      ? row.content.trim().length > 0
        ? 'complete'
        : 'error'
      : mappedStatus;
  const resolvedError =
    typeof metadata.error === 'string' && metadata.error.trim().length > 0
      ? metadata.error
      : mappedStatus === 'streaming' && resolvedStatus === 'error'
        ? 'Previous response did not complete.'
        : undefined;

  return {
    id: row.id,
    role: row.role,
    content: row.content,
    createdAt: row.created_at,
    modelId: typeof metadata.modelId === 'string' ? metadata.modelId : undefined,
    providerId:
      metadata.providerId === 'groq' || metadata.providerId === 'openrouter'
        ? metadata.providerId
        : undefined,
    status: resolvedStatus,
    error: resolvedError,
  };
}

export function mapDbConversationToClient(
  row: DbConversationRow,
  messages: ChatMessage[]
): Conversation {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    modelId: row.model_id ?? '',
    isPinned: Boolean(row.is_pinned),
    isArchived: Boolean(row.is_archived),
    messages,
  };
}

export function mapDbSettingsToClient(row: DbUserSettingsRow): SettingsState {
  return {
    theme: row.theme,
    fontScale: row.font_scale,
    language: row.language,
    enterToSend: Boolean(row.enter_to_send),
    reduceMotion: Boolean(row.reduce_motion),
  };
}

export function formatSupabaseError(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback;
  const record = err as { code?: string; message?: string };
  if (record.code === '42501') {
    return 'Permission denied by database security policy. Refresh your session and try again.';
  }
  if (record.code === 'PGRST301' || record.code === '401') {
    return 'Your session expired. Refreshing authentication may resolve this.';
  }
  if (record.code === '23505') {
    return 'This record already exists.';
  }
  if (record.code === '42P01') {
    return 'Required database tables are missing. Apply the V1 Supabase migration first.';
  }
  if (typeof record.message === 'string' && record.message.trim().length > 0) {
    return record.message.length > 160 ? fallback : record.message;
  }
  return fallback;
}
