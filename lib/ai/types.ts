export type ProviderId = 'groq' | 'openrouter';

export interface AIProviderModel {
  id: string;
  label: string;
  providerId: ProviderId;
  description?: string;
  contextWindow?: number;
}

export type ProviderConnectionStatus = 'connected' | 'unconfigured' | 'error';

export interface AIProviderStatus {
  id: ProviderId;
  name: string;
  primary: boolean;
  configured: boolean;
  status: ProviderConnectionStatus;
  envVarName: string;
  message?: string;
  models: AIProviderModel[];
}

export interface ProviderStatusResponse {
  primaryProviderId: ProviderId;
  defaultModelId: string | null;
  providers: AIProviderStatus[];
  checkedAt: string;
}

export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AIStreamRequest {
  modelId: string;
  messages: ChatTurnMessage[];
  systemInstruction?: string;
  signal: AbortSignal;
}

export interface AIProviderAdapter {
  id: ProviderId;
  name: string;
  envVarName: string;
  primary: boolean;
  isConfigured: () => boolean;
  checkStatus: () => Promise<AIProviderStatus>;
  hasModel: (modelId: string) => Promise<boolean>;
  streamChat: (input: AIStreamRequest) => Promise<ReadableStream<Uint8Array>>;
}
