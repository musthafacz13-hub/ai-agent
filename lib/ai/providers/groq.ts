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

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

interface GroqModelEntry {
  id: string;
  active?: boolean;
  owned_by?: string;
  context_window?: number;
}

const EXCLUDED_MODEL_PATTERNS = [
  /whisper/i,
  /tts/i,
  /orpheus/i,
  /guard/i,
  /safeguard/i,
  /moderation/i,
];

const modelCache = createModelCache(15_000);

function getGroqApiKey(): string | null {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key || key === 'MY_GROQ_API_KEY') return null;
  return key;
}

function isChatModel(entry: GroqModelEntry): boolean {
  if (!entry.id) return false;
  if (entry.active === false) return false;
  return !EXCLUDED_MODEL_PATTERNS.some((pattern) => pattern.test(entry.id));
}

function toProviderModel(entry: GroqModelEntry): AIProviderModel {
  const parts: string[] = [];
  if (entry.owned_by) parts.push(entry.owned_by);
  if (typeof entry.context_window === 'number' && entry.context_window > 0) {
    parts.push(`${Math.round(entry.context_window / 1000)}k context`);
  }
  return {
    id: entry.id,
    label: entry.id,
    providerId: 'groq',
    description: parts.length > 0 ? parts.join(' · ') : 'Groq hosted model',
    contextWindow: entry.context_window,
  };
}

async function fetchLiveGroqModels(apiKey: string): Promise<AIProviderModel[]> {
  const res = await fetch(`${GROQ_BASE_URL}/models`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });

  if (!res.ok) {
    const raw = await parseOpenAIErrorMessage(res, 'Groq');
    throw new ProviderRequestError(
      formatProviderHttpError('Groq', 'GROQ_API_KEY', res.status, raw),
      res.status
    );
  }

  const payload = (await res.json()) as { data?: GroqModelEntry[] };
  const entries = Array.isArray(payload.data) ? payload.data : [];
  const models = entries
    .filter(isChatModel)
    .map(toProviderModel)
    .sort((a, b) => a.id.localeCompare(b.id));

  modelCache.set(apiKey, models);
  return models;
}

export const groqProvider: AIProviderAdapter = {
  id: 'groq',
  name: 'Groq',
  envVarName: 'GROQ_API_KEY',
  primary: true,

  isConfigured() {
    return getGroqApiKey() !== null;
  },

  async checkStatus(): Promise<AIProviderStatus> {
    const apiKey = getGroqApiKey();
    if (!apiKey) {
      modelCache.clear();
      return {
        id: 'groq',
        name: 'Groq',
        primary: true,
        configured: false,
        status: 'unconfigured',
        envVarName: 'GROQ_API_KEY',
        message:
          'GROQ_API_KEY is not configured. Add GROQ_API_KEY to your server environment variables to connect Groq.',
        models: [],
      };
    }

    try {
      const models = await fetchLiveGroqModels(apiKey);
      if (models.length === 0) {
        return {
          id: 'groq',
          name: 'Groq',
          primary: true,
          configured: false,
          status: 'error',
          envVarName: 'GROQ_API_KEY',
          message: 'Connected to Groq, but no active chat models were returned for this key.',
          models: [],
        };
      }
      return {
        id: 'groq',
        name: 'Groq',
        primary: true,
        configured: true,
        status: 'connected',
        envVarName: 'GROQ_API_KEY',
        models,
      };
    } catch (err) {
      modelCache.clear();
      return {
        id: 'groq',
        name: 'Groq',
        primary: true,
        configured: false,
        status: 'error',
        envVarName: 'GROQ_API_KEY',
        message: formatVerificationError('Groq', err),
        models: [],
      };
    }
  },

  async hasModel(modelId: string): Promise<boolean> {
    const apiKey = getGroqApiKey();
    if (!apiKey) return false;
    const cached = modelCache.get(apiKey);
    if (cached) {
      return cached.some((m) => m.id === modelId);
    }
    const models = await fetchLiveGroqModels(apiKey);
    return models.some((m) => m.id === modelId);
  },

  async streamChat(request: AIStreamRequest) {
    const apiKey = getGroqApiKey();
    if (!apiKey) {
      throw new ProviderRequestError(
        'GROQ_API_KEY is not configured. Add it to your server environment variables.',
        503
      );
    }
    return streamOpenAICompatibleChat({
      providerId: 'groq',
      providerName: 'Groq',
      envVarName: 'GROQ_API_KEY',
      baseUrl: GROQ_BASE_URL,
      apiKey,
      request,
    });
  },
};
