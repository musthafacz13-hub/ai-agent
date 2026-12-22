import { CONVERSATIONS_STORAGE_KEY } from '@/lib/config';
import { Conversation } from '@/lib/types';

export interface StorageResult<T> {
  ok: boolean;
  data: T;
  error?: string;
}

export interface ConversationStorage {
  loadAll: () => StorageResult<Conversation[]>;
  saveAll: (conversations: Conversation[]) => StorageResult<null>;
  clearAll: () => StorageResult<null>;
}

export function generateTitleFromMessage(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New conversation';
  const maxLen = 54;
  if (cleaned.length <= maxLen) return cleaned;
  const slice = cleaned.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 24 ? slice.slice(0, lastSpace) : slice).trim()}...`;
}

function isValidConversation(item: unknown): item is Conversation {
  if (!item || typeof item !== 'object') return false;
  const c = item as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    typeof c.title === 'string' &&
    typeof c.createdAt === 'string' &&
    typeof c.updatedAt === 'string' &&
    typeof c.modelId === 'string' &&
    Array.isArray(c.messages)
  );
}

export const localConversationStorage: ConversationStorage = {
  loadAll(): StorageResult<Conversation[]> {
    if (typeof window === 'undefined') {
      return { ok: true, data: [] };
    }
    try {
      const raw = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
      if (!raw) {
        return { ok: true, data: [] };
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return { ok: false, data: [], error: 'Stored conversation data had an unexpected format.' };
      }
      const valid = parsed.filter(isValidConversation).map((conv) => ({
        ...conv,
        messages: conv.messages.map((m) =>
          m.status === 'streaming'
            ? { ...m, status: 'complete' as const }
            : m
        ),
      }));
      return { ok: true, data: valid };
    } catch {
      return {
        ok: false,
        data: [],
        error: 'Unable to read conversations from browser storage.',
      };
    }
  },

  saveAll(conversations: Conversation[]): StorageResult<null> {
    if (typeof window === 'undefined') {
      return { ok: true, data: null };
    }
    try {
      window.localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
      return { ok: true, data: null };
    } catch {
      return {
        ok: false,
        data: null,
        error: 'Browser storage is full or unavailable. Changes may not persist after reload.',
      };
    }
  },

  clearAll(): StorageResult<null> {
    if (typeof window === 'undefined') {
      return { ok: true, data: null };
    }
    try {
      window.localStorage.removeItem(CONVERSATIONS_STORAGE_KEY);
      return { ok: true, data: null };
    } catch {
      return {
        ok: false,
        data: null,
        error: 'Unable to clear browser storage.',
      };
    }
  },
};
