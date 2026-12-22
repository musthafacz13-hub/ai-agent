import { ProviderRequestError } from '@/lib/ai/providers/groq';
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
}

function getOpenRouterApiKey(): string | null {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key || key === 'MY_OPENROUTER_API_KEY') return null;
  return key;
}

let cachedModels: { keyHash: string; models: AIProviderModel[]; expiresAt: number } | null = null;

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
    throw new ProviderRequestError(
      `OpenRouter API returned HTTP ${res.status} while listing models.`,
      res.status
    );
  }

  const payload = (await res.json()) as { data?: OpenRouterModelEntry[] };
  const entries = Array.isArray(payload.data) ? payload.data : [];
  const models: AIProviderModel[] = entries
    .filter((entry) => Boolean(entry.id))
    .slice(0, 40)
    .map((entry) => ({
      id: entry.id,
      label: entry.name || entry.id,
      providerId: 'openrouter',
      description:
        typeof entry.context_length === 'number'
          ? `${Math.round(entry.context_length / 1000)}k context`
          : 'OpenRouter model',
      contextWindow: entry.context_length,
    }));

  cachedModels = {
    keyHash: `${apiKey.slice(0, 6)}:${apiKey.length}`,
    models,
    expiresAt: Date.now() + 15_000,
  };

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
      cachedModels = null;
      return {
        id: 'openrouter',
        name: 'OpenRouter',
        primary: false,
        configured: false,
        status: 'unconfigured',
        envVarName: 'OPENROUTER_API_KEY',
        message: 'OPENROUTER_API_KEY is not configured.',
        models: [],
      };
    }

    try {
      const models = await fetchLiveOpenRouterModels(apiKey);
      return {
        id: 'openrouter',
        name: 'OpenRouter',
        primary: false,
        configured: models.length > 0,
        status: models.length > 0 ? 'connected' : 'error',
        envVarName: 'OPENROUTER_API_KEY',
        models,
      };
    } catch (err) {
      cachedModels = null;
      return {
        id: 'openrouter',
        name: 'OpenRouter',
        primary: false,
        configured: false,
        status: 'error',
        envVarName: 'OPENROUTER_API_KEY',
        message:
          err instanceof Error ? err.message : 'Unable to verify OpenRouter configuration.',
        models: [],
      };
    }
  },

  async hasModel(modelId: string): Promise<boolean> {
    const apiKey = getOpenRouterApiKey();
    if (!apiKey) return false;
    const keyHash = `${apiKey.slice(0, 6)}:${apiKey.length}`;
    if (cachedModels && cachedModels.keyHash === keyHash && cachedModels.expiresAt > Date.now()) {
      return cachedModels.models.some((m) => m.id === modelId);
    }
    const models = await fetchLiveOpenRouterModels(apiKey);
    return models.some((m) => m.id === modelId);
  },

  async streamChat({ modelId, messages, systemInstruction, signal }: AIStreamRequest) {
    const apiKey = getOpenRouterApiKey();
    if (!apiKey) {
      throw new ProviderRequestError('OPENROUTER_API_KEY is not configured.', 503);
    }

    const requestMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];
    if (systemInstruction) {
      requestMessages.push({ role: 'system', content: systemInstruction });
    }
    for (const msg of messages) {
      requestMessages.push({ role: msg.role, content: msg.content });
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-Title': 'Alder',
    };
    if (process.env.APP_URL) {
      headers['HTTP-Referer'] = process.env.APP_URL;
    }

    const upstream = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: modelId,
        messages: requestMessages,
        stream: true,
      }),
      signal,
    });

    if (!upstream.ok) {
      throw new ProviderRequestError(
        `OpenRouter API returned HTTP ${upstream.status}.`,
        upstream.status
      );
    }

    if (!upstream.body) {
      throw new ProviderRequestError('OpenRouter returned an empty stream.', 502);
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
                if (!signal.aborted) sendEvent({ type: 'done' });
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

          if (!signal.aborted) sendEvent({ type: 'done' });
          controller.close();
        } catch (err) {
          if (signal.aborted) {
            controller.close();
            return;
          }
          sendEvent({
            type: 'error',
            message: err instanceof Error ? err.message : 'OpenRouter stream interrupted.',
          });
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
