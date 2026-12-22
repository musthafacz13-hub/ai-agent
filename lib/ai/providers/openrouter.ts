import {
  ProviderRequestError,
  createModelCache,
  formatProviderHttpError,
  formatVerificationError,
  parseOpenAIErrorMessage,
  streamOpenAICompatibleChat,
} from '@/lib/ai/openai-compatible';
import {
  AIProviderAdapter,
  AIProviderModel,
  AIProviderStatus,
  AIStreamRequest,
} from '@/lib/ai/types';

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

interface OpenRouterModelEntry {
  id: string;
  name?: string;
  context_length?: number;
  architecture?: {
    output_modalities?: string[];
  };
}

const modelCache = createModelCache(15_000);

function getOpenRouterApiKey(): string | null {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key || key === 'MY_OPENROUTER_API_KEY') return null;
  return key;
}

function isTextChatModel(entry: OpenRouterModelEntry): boolean {
  if (!entry.id) return false;
  const outputModalities = entry.architecture?.output_modalities;
  if (Array.isArray(outputModalities) && outputModalities.length > 0) {
    return outputModalities.includes('text');
  }
  return true;
}

function toProviderModel(entry: OpenRouterModelEntry): AIProviderModel {
  return {
    id: entry.id,
    label: entry.name?.trim() || entry.id,
    providerId: 'openrouter',
    description:
      typeof entry.context_length === 'number' && entry.context_length > 0
        ? `${entry.name ? `${entry.name} · ` : ''}${Math.round(entry.context_length / 1000)}k context`
        : entry.name?.trim() || 'OpenRouter model',
    contextWindow: entry.context_length,
  };
}

async function fetchLiveOpenRouterModels(apiKey: string): Promise<AIProviderModel[]> {
  const res = await fetch(`${OPENROUTER_BASE_URL}/models`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });

  if (!res.ok) {
    const raw = await parseOpenAIErrorMessage(res, 'OpenRouter');
    throw new ProviderRequestError(
      formatProviderHttpError('OpenRouter', 'OPENROUTER_API_KEY', res.status, raw),
      res.status
    );
  }

  const payload = (await res.json()) as { data?: OpenRouterModelEntry[] };
  const entries = Array.isArray(payload.data) ? payload.data : [];
  const models = entries
    .filter(isTextChatModel)
    .map(toProviderModel)
    .sort((a, b) => a.id.localeCompare(b.id));

  modelCache.set(apiKey, models);
  return models;
}

export const openRouterProvider: AIProviderAdapter = {
  id: 'openrouter',
  name: 'OpenRouter',
  envVarName: 'OPENROUTER_API_KEY',
  primary: false,

  isConfigured() {
    return getOpenRouterApiKey() !== null;
  },

  async checkStatus(): Promise<AIProviderStatus> {
    const apiKey = getOpenRouterApiKey();
    if (!apiKey) {
      modelCache.clear();
      return {
        id: 'openrouter',
        name: 'OpenRouter',
        primary: false,
        configured: false,
        status: 'unconfigured',
        envVarName: 'OPENROUTER_API_KEY',
        message:
          'OPENROUTER_API_KEY is not configured. Add it to your server environment variables to enable OpenRouter as a secondary provider.',
        models: [],
      };
    }

    try {
      const models = await fetchLiveOpenRouterModels(apiKey);
      if (models.length === 0) {
        return {
          id: 'openrouter',
          name: 'OpenRouter',
          primary: false,
          configured: false,
          status: 'error',
          envVarName: 'OPENROUTER_API_KEY',
          message: 'Connected to OpenRouter, but no text chat models were returned.',
          models: [],
        };
      }
      return {
        id: 'openrouter',
        name: 'OpenRouter',
        primary: false,
        configured: true,
        status: 'connected',
        envVarName: 'OPENROUTER_API_KEY',
        models,
      };
    } catch (err) {
      modelCache.clear();
      return {
        id: 'openrouter',
        name: 'OpenRouter',
        primary: false,
        configured: false,
        status: 'error',
        envVarName: 'OPENROUTER_API_KEY',
        message: formatVerificationError('OpenRouter', err),
        models: [],
      };
    }
  },

  async hasModel(modelId: string): Promise<boolean> {
    const apiKey = getOpenRouterApiKey();
    if (!apiKey) return false;
    const cached = modelCache.get(apiKey);
    if (cached) {
      return cached.some((m) => m.id === modelId);
    }
    const models = await fetchLiveOpenRouterModels(apiKey);
    return models.some((m) => m.id === modelId);
  },

  async streamChat(request: AIStreamRequest) {
    const apiKey = getOpenRouterApiKey();
    if (!apiKey) {
      throw new ProviderRequestError('OPENROUTER_API_KEY is not configured.', 503);
    }

    const extraHeaders: Record<string, string> = {
      'X-Title': 'Alder',
    };
    const appUrl = process.env.APP_URL?.trim();
    if (appUrl && appUrl !== 'MY_APP_URL') {
      extraHeaders['HTTP-Referer'] = appUrl;
    }

    return streamOpenAICompatibleChat({
      providerId: 'openrouter',
      providerName: 'OpenRouter',
      envVarName: 'OPENROUTER_API_KEY',
      baseUrl: OPENROUTER_BASE_URL,
      apiKey,
      extraHeaders,
      request,
    });
  },
};
