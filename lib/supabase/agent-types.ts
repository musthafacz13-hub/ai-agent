import type { ProviderId } from '@/lib/ai/types';

export type AgentRunStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ToolExecutionStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type MemoryCategory =
  | 'preference'
  | 'fact'
  | 'project'
  | 'instruction'
  | 'context'
  | 'other';

export type MemoryStatus = 'active' | 'archived' | 'deleted';

export type JsonObject = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Database row types matching supabase/migrations/20261223000000_agent_v1_expansion.sql
// ---------------------------------------------------------------------------

export interface DbAgentRunRow {
  id: string;
  user_id: string;
  conversation_id: string;
  trigger_message_id: string | null;
  assistant_message_id: string | null;
  provider_id: ProviderId;
  model_id: string;
  status: AgentRunStatus;
  error_code: string | null;
  error_message: string | null;
  usage: JsonObject;
  started_at: string;
  completed_at: string | null;
  created_at: string;
}

export interface DbToolExecutionRow {
  id: string;
  agent_run_id: string;
  user_id: string;
  tool_name: string;
  tool_call_id: string;
  input: JsonObject;
  output: JsonObject | null;
  status: ToolExecutionStatus;
  error_code: string | null;
  started_at: string;
  finished_at: string | null;
  created_at: string;
}

export interface DbMessageSourceRow {
  id: string;
  message_id: string;
  conversation_id: string;
  user_id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string | null;
  position: number;
  retrieved_at: string;
}

export interface DbUserMemoryRow {
  id: string;
  user_id: string;
  content: string;
  category: MemoryCategory;
  source_message_id: string | null;
  importance: 1 | 2 | 3 | 4 | 5;
  status: MemoryStatus;
  metadata: JsonObject;
  created_at: string;
  updated_at: string;
}

/**
 * User provider preferences only. Never includes API keys, tokens, or secrets.
 */
export interface DbUserProviderSettingsRow {
  user_id: string;
  default_provider_id: ProviderId | null;
  default_model_id: string | null;
  fallback_provider_id: ProviderId | null;
  fallback_model_id: string | null;
  web_search_enabled: boolean;
  updated_at: string;
}

// ---------------------------------------------------------------------------
// Application domain interfaces
// ---------------------------------------------------------------------------

export interface AgentRunRecord {
  id: string;
  userId: string;
  conversationId: string;
  triggerMessageId: string | null;
  assistantMessageId: string | null;
  providerId: ProviderId;
  modelId: string;
  status: AgentRunStatus;
  errorCode: string | null;
  errorMessage: string | null;
  usage: JsonObject;
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
}

export interface ToolExecutionRecord {
  id: string;
  agentRunId: string;
  userId: string;
  toolName: string;
  toolCallId: string;
  input: JsonObject;
  output: JsonObject | null;
  status: ToolExecutionStatus;
  errorCode: string | null;
  startedAt: string;
  finishedAt: string | null;
  createdAt: string;
}

export interface MessageSourceRecord {
  id: string;
  messageId: string;
  conversationId: string;
  userId: string;
  title: string;
  url: string;
  domain: string;
  snippet: string | null;
  position: number;
  retrievedAt: string;
}

export interface UserMemoryRecord {
  id: string;
  userId: string;
  content: string;
  category: MemoryCategory;
  sourceMessageId: string | null;
  importance: 1 | 2 | 3 | 4 | 5;
  status: MemoryStatus;
  metadata: JsonObject;
  createdAt: string;
  updatedAt: string;
}

export interface UserProviderSettingsRecord {
  userId: string;
  defaultProviderId: ProviderId | null;
  defaultModelId: string | null;
  fallbackProviderId: ProviderId | null;
  fallbackModelId: string | null;
  webSearchEnabled: boolean;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Row mappers
// ---------------------------------------------------------------------------

export function mapDbAgentRunToClient(row: DbAgentRunRow): AgentRunRecord {
  return {
    id: row.id,
    userId: row.user_id,
    conversationId: row.conversation_id,
    triggerMessageId: row.trigger_message_id,
    assistantMessageId: row.assistant_message_id,
    providerId: row.provider_id,
    modelId: row.model_id,
    status: row.status,
    errorCode: row.error_code,
    errorMessage: row.error_message,
    usage: row.usage && typeof row.usage === 'object' ? row.usage : {},
    startedAt: row.started_at,
    completedAt: row.completed_at,
    createdAt: row.created_at,
  };
}

export function mapDbToolExecutionToClient(row: DbToolExecutionRow): ToolExecutionRecord {
  return {
    id: row.id,
    agentRunId: row.agent_run_id,
    userId: row.user_id,
    toolName: row.tool_name,
    toolCallId: row.tool_call_id,
    input: row.input && typeof row.input === 'object' ? row.input : {},
    output: row.output && typeof row.output === 'object' ? row.output : null,
    status: row.status,
    errorCode: row.error_code,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    createdAt: row.created_at,
  };
}

export function mapDbMessageSourceToClient(row: DbMessageSourceRow): MessageSourceRecord {
  return {
    id: row.id,
    messageId: row.message_id,
    conversationId: row.conversation_id,
    userId: row.user_id,
    title: row.title,
    url: row.url,
    domain: row.domain,
    snippet: row.snippet,
    position: row.position,
    retrievedAt: row.retrieved_at,
  };
}

export function mapDbUserMemoryToClient(row: DbUserMemoryRow): UserMemoryRecord {
  return {
    id: row.id,
    userId: row.user_id,
    content: row.content,
    category: row.category,
    sourceMessageId: row.source_message_id,
    importance: row.importance,
    status: row.status,
    metadata: row.metadata && typeof row.metadata === 'object' ? row.metadata : {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDbUserProviderSettingsToClient(
  row: DbUserProviderSettingsRow
): UserProviderSettingsRecord {
  return {
    userId: row.user_id,
    defaultProviderId: row.default_provider_id,
    defaultModelId: row.default_model_id,
    fallbackProviderId: row.fallback_provider_id,
    fallbackModelId: row.fallback_model_id,
    webSearchEnabled: Boolean(row.web_search_enabled),
    updatedAt: row.updated_at,
  };
}
