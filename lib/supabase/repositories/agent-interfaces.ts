import type { ProviderId } from '@/lib/ai/types';
import type {
  AgentRunRecord,
  AgentRunStatus,
  JsonObject,
  MemoryCategory,
  MemoryStatus,
  MessageSourceRecord,
  ToolExecutionRecord,
  ToolExecutionStatus,
  UserMemoryRecord,
  UserProviderSettingsRecord,
} from '@/lib/supabase/agent-types';
import type { RepositoryResult } from '@/lib/supabase/types';

/**
 * Repository contracts only — no live database calls or mock data are wired
 * in this foundation phase.
 */

export interface CreateAgentRunInput {
  id?: string;
  conversationId: string;
  triggerMessageId?: string | null;
  assistantMessageId?: string | null;
  providerId: ProviderId;
  modelId: string;
  status?: AgentRunStatus;
  usage?: JsonObject;
}

export interface UpdateAgentRunInput {
  assistantMessageId?: string | null;
  status?: AgentRunStatus;
  errorCode?: string | null;
  errorMessage?: string | null;
  usage?: JsonObject;
  completedAt?: string | null;
}

export interface AgentRunRepository {
  create(userId: string, input: CreateAgentRunInput): Promise<RepositoryResult<AgentRunRecord | null>>;
  update(
    userId: string,
    runId: string,
    input: UpdateAgentRunInput
  ): Promise<RepositoryResult<AgentRunRecord | null>>;
  listByConversation(
    userId: string,
    conversationId: string,
    options?: { limit?: number; offset?: number }
  ): Promise<RepositoryResult<AgentRunRecord[]>>;
  getById(userId: string, runId: string): Promise<RepositoryResult<AgentRunRecord | null>>;
}

export interface CreateToolExecutionInput {
  id?: string;
  agentRunId: string;
  toolName: string;
  toolCallId: string;
  input?: JsonObject;
  output?: JsonObject | null;
  status?: ToolExecutionStatus;
  errorCode?: string | null;
}

export interface UpdateToolExecutionInput {
  output?: JsonObject | null;
  status?: ToolExecutionStatus;
  errorCode?: string | null;
  finishedAt?: string | null;
}

export interface ToolExecutionRepository {
  upsertByToolCall(
    userId: string,
    input: CreateToolExecutionInput
  ): Promise<RepositoryResult<ToolExecutionRecord | null>>;
  update(
    userId: string,
    executionId: string,
    input: UpdateToolExecutionInput
  ): Promise<RepositoryResult<ToolExecutionRecord | null>>;
  listByAgentRun(
    userId: string,
    agentRunId: string
  ): Promise<RepositoryResult<ToolExecutionRecord[]>>;
}

export interface CreateMessageSourceInput {
  id?: string;
  messageId: string;
  conversationId: string;
  title: string;
  url: string;
  domain: string;
  snippet?: string | null;
  position: number;
  retrievedAt?: string;
}

export interface MessageSourceRepository {
  replaceForMessage(
    userId: string,
    conversationId: string,
    messageId: string,
    sources: CreateMessageSourceInput[]
  ): Promise<RepositoryResult<MessageSourceRecord[]>>;
  listByMessage(
    userId: string,
    messageId: string
  ): Promise<RepositoryResult<MessageSourceRecord[]>>;
  listByConversation(
    userId: string,
    conversationId: string
  ): Promise<RepositoryResult<MessageSourceRecord[]>>;
}

export interface CreateUserMemoryInput {
  id?: string;
  content: string;
  category?: MemoryCategory;
  sourceMessageId?: string | null;
  importance?: 1 | 2 | 3 | 4 | 5;
  status?: MemoryStatus;
  metadata?: JsonObject;
}

export interface UpdateUserMemoryInput {
  content?: string;
  category?: MemoryCategory;
  importance?: 1 | 2 | 3 | 4 | 5;
  status?: MemoryStatus;
  metadata?: JsonObject;
}

export interface UserMemoryRepository {
  list(
    userId: string,
    options?: {
      status?: MemoryStatus;
      category?: MemoryCategory;
      limit?: number;
      offset?: number;
    }
  ): Promise<RepositoryResult<UserMemoryRecord[]>>;
  create(
    userId: string,
    input: CreateUserMemoryInput
  ): Promise<RepositoryResult<UserMemoryRecord | null>>;
  update(
    userId: string,
    memoryId: string,
    input: UpdateUserMemoryInput
  ): Promise<RepositoryResult<UserMemoryRecord | null>>;
  delete(userId: string, memoryId: string): Promise<RepositoryResult<null>>;
}

export interface UpsertUserProviderSettingsInput {
  defaultProviderId?: ProviderId | null;
  defaultModelId?: string | null;
  fallbackProviderId?: ProviderId | null;
  fallbackModelId?: string | null;
  webSearchEnabled?: boolean;
}

/**
 * Stores provider/model preferences only — never accepts API keys or secrets.
 */
export interface UserProviderSettingsRepository {
  get(userId: string): Promise<RepositoryResult<UserProviderSettingsRecord | null>>;
  upsert(
    userId: string,
    input: UpsertUserProviderSettingsInput
  ): Promise<RepositoryResult<UserProviderSettingsRecord | null>>;
}
