import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import {
  DbConversationRow,
  DbMessageMetadata,
  DbMessageRow,
  RepositoryResult,
  formatSupabaseError,
  mapDbConversationToClient,
  mapDbMessageToClient,
  toDbMessageStatus,
} from '@/lib/supabase/types';
import { ChatMessage, Conversation } from '@/lib/types';

export interface ListConversationsOptions {
  limit?: number;
  offset?: number;
}

export async function listConversationsWithMessages(
  userId: string,
  { limit = 100, offset = 0 }: ListConversationsOptions = {}
): Promise<RepositoryResult<Conversation[]>> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: false, data: [], error: 'Supabase is not configured.' };
  }

  const { data: convRows, error: convError } = await client
    .from('conversations')
    .select('id, user_id, title, model_id, is_pinned, is_archived, created_at, updated_at')
    .eq('user_id', userId)
    .order('is_pinned', { ascending: false })
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (convError) {
    return {
      ok: false,
      data: [],
      error: formatSupabaseError(convError, 'Unable to load conversations.'),
    };
  }

  const rows = (convRows ?? []) as DbConversationRow[];
  if (rows.length === 0) {
    return { ok: true, data: [] };
  }

  const conversationIds = rows.map((row) => row.id);
  const { data: msgRows, error: msgError } = await client
    .from('messages')
    .select('id, conversation_id, user_id, role, content, status, metadata, created_at')
    .eq('user_id', userId)
    .in('conversation_id', conversationIds)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });

  if (msgError) {
    return {
      ok: false,
      data: [],
      error: formatSupabaseError(msgError, 'Unable to load conversation messages.'),
    };
  }

  const messagesByConv = new Map<string, ChatMessage[]>();
  for (const row of (msgRows ?? []) as DbMessageRow[]) {
    const list = messagesByConv.get(row.conversation_id) ?? [];
    list.push(mapDbMessageToClient(row));
    messagesByConv.set(row.conversation_id, list);
  }

  const conversations = rows.map((row) =>
    mapDbConversationToClient(row, messagesByConv.get(row.id) ?? [])
  );

  return { ok: true, data: conversations };
}

export async function createConversationRow(
  userId: string,
  conversation: Pick<Conversation, 'id' | 'title' | 'modelId' | 'isPinned' | 'isArchived' | 'createdAt' | 'updatedAt'>
): Promise<RepositoryResult<DbConversationRow | null>> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: false, data: null, error: 'Supabase is not configured.' };
  }

  const safeTitle = conversation.title.trim().slice(0, 200) || 'New conversation';
  const { data, error } = await client
    .from('conversations')
    .upsert(
      {
        id: conversation.id,
        user_id: userId,
        title: safeTitle,
        model_id: conversation.modelId || null,
        is_pinned: conversation.isPinned,
        is_archived: conversation.isArchived,
        created_at: conversation.createdAt,
        updated_at: conversation.updatedAt,
      },
      { onConflict: 'id' }
    )
    .select('id, user_id, title, model_id, is_pinned, is_archived, created_at, updated_at')
    .single();

  if (error) {
    return {
      ok: false,
      data: null,
      error: formatSupabaseError(error, 'Unable to save conversation.'),
    };
  }

  return { ok: true, data: data as DbConversationRow };
}

export interface UpdateConversationFields {
  title?: string;
  modelId?: string | null;
  isPinned?: boolean;
  isArchived?: boolean;
}

export async function updateConversationRow(
  userId: string,
  conversationId: string,
  fields: UpdateConversationFields
): Promise<RepositoryResult<null>> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: false, data: null, error: 'Supabase is not configured.' };
  }

  const patch: Record<string, unknown> = {};
  if (fields.title !== undefined) {
    const trimmed = fields.title.trim().slice(0, 200);
    if (!trimmed) {
      return { ok: false, data: null, error: 'Conversation title cannot be empty.' };
    }
    patch.title = trimmed;
  }
  if (fields.modelId !== undefined) {
    patch.model_id = fields.modelId || null;
  }
  if (fields.isPinned !== undefined) {
    patch.is_pinned = fields.isPinned;
  }
  if (fields.isArchived !== undefined) {
    patch.is_archived = fields.isArchived;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: true, data: null };
  }

  const { error } = await client
    .from('conversations')
    .update(patch)
    .eq('id', conversationId)
    .eq('user_id', userId);

  if (error) {
    return {
      ok: false,
      data: null,
      error: formatSupabaseError(error, 'Unable to update conversation.'),
    };
  }

  return { ok: true, data: null };
}

export async function deleteConversationRow(
  userId: string,
  conversationId: string
): Promise<RepositoryResult<null>> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: false, data: null, error: 'Supabase is not configured.' };
  }

  const { error } = await client
    .from('conversations')
    .delete()
    .eq('id', conversationId)
    .eq('user_id', userId);

  if (error) {
    return {
      ok: false,
      data: null,
      error: formatSupabaseError(error, 'Unable to delete conversation.'),
    };
  }

  return { ok: true, data: null };
}

export async function clearAllConversationRows(
  userId: string
): Promise<RepositoryResult<null>> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: false, data: null, error: 'Supabase is not configured.' };
  }

  const { error } = await client
    .from('conversations')
    .delete()
    .eq('user_id', userId);

  if (error) {
    return {
      ok: false,
      data: null,
      error: formatSupabaseError(error, 'Unable to clear conversations.'),
    };
  }

  return { ok: true, data: null };
}

export async function upsertMessageRow(
  userId: string,
  conversationId: string,
  message: ChatMessage
): Promise<RepositoryResult<null>> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: false, data: null, error: 'Supabase is not configured.' };
  }

  const metadata: DbMessageMetadata = {};
  if (message.modelId) metadata.modelId = message.modelId;
  if (message.providerId) metadata.providerId = message.providerId;
  if (message.error) metadata.error = message.error;

  const { error } = await client
    .from('messages')
    .upsert(
      {
        id: message.id,
        conversation_id: conversationId,
        user_id: userId,
        role: message.role,
        content: message.content,
        status: toDbMessageStatus(message.status),
        metadata,
        created_at: message.createdAt,
      },
      { onConflict: 'id' }
    );

  if (error) {
    return {
      ok: false,
      data: null,
      error: formatSupabaseError(error, 'Unable to save message.'),
    };
  }

  return { ok: true, data: null };
}

export async function deleteMessageRow(
  userId: string,
  messageId: string
): Promise<RepositoryResult<null>> {
  const client = getSupabaseBrowserClient();
  if (!client) {
    return { ok: false, data: null, error: 'Supabase is not configured.' };
  }

  const { error } = await client
    .from('messages')
    .delete()
    .eq('id', messageId)
    .eq('user_id', userId);

  if (error) {
    return {
      ok: false,
      data: null,
      error: formatSupabaseError(error, 'Unable to remove message.'),
    };
  }

  return { ok: true, data: null };
}
