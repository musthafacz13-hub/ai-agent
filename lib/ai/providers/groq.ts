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

interface GroqModelsPayload {
  data?: GroqModelEntry[];
}

const EXCLUDED_MODEL_PATTERNS = [
  /whisper/i,
  /tts/i,
  /orpheus/i,
  /guard/i,
  /safeguard/i,
  /moderation/i,
];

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

export class ProviderRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ProviderRequestError';
    this.status = status;
  }
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: { message?: string } | string; message?: string };
    if (typeof data.error === 'string' && data.error) return data.error;
    if (data.error && typeof data.error === 'object' && data.error.message) {
      return data.error.message;
    }
    if (data.message) return data.message;
  } catch {
    // Ignore non-JSON error bodies
  }
  return `Groq API returned HTTP ${res.status}.`;
}

function formatHttpError(status: number, rawMessage: string): string {
  if (status === 401) {
    return 'GROQ_API_KEY is invalid or expired. Update it in your environment variables.';
  }
  if (status === 403) {
    return 'Access denied by Groq API. Check your GROQ_API_KEY permissions.';
  }
  if (status === 404) {
    return rawMessage || 'The selected Groq model was not found or is unavailable.';
  }
  if (status === 429) {
    return 'Groq rate limit or quota exceeded. Wait a moment and retry.';
  }
  if (status >= 500) {
    return 'Groq service is temporarily unavailable. Please try again.';
  }
  return rawMessage;
}

// Short-lived per-process model cache (15s) to validate chat model IDs without extra latency
let cachedModels: { keyHash: string; models: AIProviderModel[]; expiresAt: number } | null = null;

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
    const raw = await parseErrorMessage(res);
    throw new ProviderRequestError(formatHttpError(res.status, raw), res.status);
  }

  const payload = (await res.json()) as GroqModelsPayload;
  const entries = Array.isArray(payload.data) ? payload.data : [];
  const models = entries
    .filter(isChatModel)
    .map(toProviderModel)
    .sort((a, b) => a.id.localeCompare(b.id));

  cachedModels = {
    keyHash: `${apiKey.slice(0, 6)}:${apiKey.length}`,
    models,
    expiresAt: Date.now() + 15_000,
  };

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
      cachedModels = null;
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
      cachedModels = null;
      const message =
        err instanceof ProviderRequestError
          ? err.message
          : err instanceof Error && err.name === 'TimeoutError'
            ? 'Timed out while verifying Groq API connection.'
            : 'Unable to reach Groq API to verify configuration.';
      return {
        id: 'groq',
        name: 'Groq',
        primary: true,
        configured: false,
        status: 'error',
        envVarName: 'GROQ_API_KEY',
        message,
        models: [],
      };
    }
  },

  async hasModel(modelId: string): Promise<boolean> {
    const apiKey = getGroqApiKey();
    if (!apiKey) return false;
    const keyHash = `${apiKey.slice(0, 6)}:${apiKey.length}`;
    if (cachedModels && cachedModels.keyHash === keyHash && cachedModels.expiresAt > Date.now()) {
      return cachedModels.models.some((m) => m.id === modelId);
    }
    const models = await fetchLiveGroqModels(apiKey);
    return models.some((m) => m.id === modelId);
  },

  async streamChat({ modelId, messages, systemInstruction, signal }: AIStreamRequest) {
    const apiKey = getGroqApiKey();
    if (!apiKey) {
      throw new ProviderRequestError(
        'GROQ_API_KEY is not configured. Add it to your server environment variables.',
        503
      );
    }

    const requestMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];
    if (systemInstruction) {
      requestMessages.push({ role: 'system', content: systemInstruction });
    }
    for (const msg of messages) {
      requestMessages.push({ role: msg.role, content: msg.content });
    }

    const upstream = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: modelId,
        messages: requestMessages,
        stream: true,
      }),
      signal,
    });

    if (!upstream.ok) {
      const raw = await parseErrorMessage(upstream);
      const statusCode = upstream.status;
      throw new ProviderRequestError(formatHttpError(statusCode, raw), statusCode);
    }

    if (!upstream.body) {
      throw new ProviderRequestError('Groq returned an empty response stream.', 502);
    }

    const upstreamBody = upstream.body;
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    return new ReadableStream<Uint8Array>({
      async start(controller) {
        const sendEvent = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };

        const reader = upstreamBody.getReader();
        let buffer = '';

        try {
          while (true) {
            if (signal.aborted) break;
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';

            for (const rawLine of lines) {
              const line = rawLine.trim();
              if (!line || !line.startsWith('data:')) continue;
              const data = line.slice(5).trim();
              if (data === '[DONE]') {
                if (!signal.aborted) {
                  sendEvent({ type: 'done' });
                }
                controller.close();
                return;
              }

              try {
                const parsed = JSON.parse(data) as {
                  error?: { message?: string };
                  choices?: Array<{ delta?: { content?: string | null } }>;
                };
                if (parsed.error?.message) {
                  sendEvent({ type: 'error', message: parsed.error.message });
                  controller.close();
                  return;
                }
                const deltaText = parsed.choices?.[0]?.delta?.content;
                if (typeof deltaText === 'string' && deltaText.length > 0) {
                  sendEvent({ type: 'delta', text: deltaText });
                }
              } catch {
                // Ignore incomplete SSE chunks
              }
            }
          }

          if (!signal.aborted) {
            sendEvent({ type: 'done' });
          }
          controller.close();
        } catch (err) {
          if (signal.aborted) {
            controller.close();
            return;
          }
          const msg =
            err instanceof Error ? err.message : 'Streaming connection to Groq interrupted.';
          sendEvent({ type: 'error', message: msg });
          controller.close();
        } finally {
          reader.releaseLock();
        }
      },
      cancel() {
        void upstreamBody.cancel();
      },
    });
  },
};
