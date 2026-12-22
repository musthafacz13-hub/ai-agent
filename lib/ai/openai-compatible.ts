import { createHash } from 'node:crypto';
import { AIProviderModel, AIStreamRequest, ProviderId } from '@/lib/ai/types';

export class ProviderRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ProviderRequestError';
    this.status = status;
  }
}

export function hashApiKey(apiKey: string): string {
  return createHash('sha256').update(apiKey).digest('hex');
}

export async function parseOpenAIErrorMessage(res: Response, providerName: string): Promise<string> {
  try {
    const data = (await res.json()) as {
      error?: { message?: string } | string;
      message?: string;
    };
    if (typeof data.error === 'string' && data.error.trim()) return data.error.trim();
    if (data.error && typeof data.error === 'object' && data.error.message?.trim()) {
      return data.error.message.trim();
    }
    if (data.message?.trim()) return data.message.trim();
  } catch {
    // Ignore non-JSON error bodies
  }
  return `${providerName} API returned HTTP ${res.status}.`;
}

export function formatProviderHttpError(
  providerName: string,
  envVarName: string,
  status: number,
  rawMessage: string
): string {
  if (status === 401) {
    return `${envVarName} is invalid or expired. Update it in your server environment variables.`;
  }
  if (status === 403) {
    return `Access denied by ${providerName} API. Check your ${envVarName} permissions.`;
  }
  if (status === 404) {
    return rawMessage || `The selected ${providerName} model was not found or is unavailable.`;
  }
  if (status === 429) {
    return `${providerName} rate limit or quota exceeded. Wait a moment and retry.`;
  }
  if (status >= 500) {
    return `${providerName} service is temporarily unavailable. Please try again.`;
  }
  return rawMessage;
}

export function formatVerificationError(providerName: string, err: unknown): string {
  if (err instanceof ProviderRequestError) {
    return err.message;
  }
  if (err instanceof Error && err.name === 'TimeoutError') {
    return `Timed out while verifying ${providerName} API connection.`;
  }
  return `Unable to reach ${providerName} API to verify configuration.`;
}

interface ModelCacheEntry {
  keyHash: string;
  models: AIProviderModel[];
  expiresAt: number;
}

export function createModelCache(ttlMs = 15_000) {
  let entry: ModelCacheEntry | null = null;

  return {
    get(apiKey: string): AIProviderModel[] | null {
      if (!entry) return null;
      if (entry.expiresAt <= Date.now()) return null;
      if (entry.keyHash !== hashApiKey(apiKey)) return null;
      return entry.models;
    },
    set(apiKey: string, models: AIProviderModel[]) {
      entry = {
        keyHash: hashApiKey(apiKey),
        models,
        expiresAt: Date.now() + ttlMs,
      };
    },
    clear() {
      entry = null;
    },
  };
}

export function createOpenAICompatibleMessages(
  messages: AIStreamRequest['messages'],
  systemInstruction?: string
): Array<{ role: 'system' | 'user' | 'assistant'; content: string }> {
  const payload: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];
  if (systemInstruction?.trim()) {
    payload.push({ role: 'system', content: systemInstruction.trim() });
  }
  for (const msg of messages) {
    payload.push({ role: msg.role, content: msg.content });
  }
  return payload;
}

export interface StreamOpenAICompatibleOptions {
  providerId: ProviderId;
  providerName: string;
  envVarName: string;
  baseUrl: string;
  apiKey: string;
  extraHeaders?: Record<string, string>;
  request: AIStreamRequest;
}

export async function streamOpenAICompatibleChat({
  providerName,
  envVarName,
  baseUrl,
  apiKey,
  extraHeaders,
  request,
}: StreamOpenAICompatibleOptions): Promise<ReadableStream<Uint8Array>> {
  const { modelId, messages, systemInstruction, signal } = request;

  const upstream = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
    body: JSON.stringify({
      model: modelId,
      messages: createOpenAICompatibleMessages(messages, systemInstruction),
      stream: true,
    }),
    signal,
  });

  if (!upstream.ok) {
    const raw = await parseOpenAIErrorMessage(upstream, providerName);
    throw new ProviderRequestError(
      formatProviderHttpError(providerName, envVarName, upstream.status, raw),
      upstream.status
    );
  }

  if (!upstream.body) {
    throw new ProviderRequestError(`${providerName} returned an empty response stream.`, 502);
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
        const message =
          err instanceof Error
            ? err.message
            : `Streaming connection to ${providerName} interrupted.`;
        sendEvent({ type: 'error', message });
        controller.close();
      } finally {
        reader.releaseLock();
      }
    },
    cancel() {
      void upstreamBody.cancel();
    },
  });
}
