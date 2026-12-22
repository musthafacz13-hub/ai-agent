import { groqProvider } from '@/lib/ai/providers/groq';
import { openRouterProvider } from '@/lib/ai/providers/openrouter';
import { AIProviderAdapter, ProviderId, ProviderStatusResponse } from '@/lib/ai/types';

const ALL_ADAPTERS: AIProviderAdapter[] = [groqProvider, openRouterProvider];

export function getProviderAdapter(providerId: ProviderId): AIProviderAdapter | null {
  return ALL_ADAPTERS.find((adapter) => adapter.id === providerId) ?? null;
}

export async function getProviderStatus(): Promise<ProviderStatusResponse> {
  const providers = await Promise.all(ALL_ADAPTERS.map((adapter) => adapter.checkStatus()));

  const connectedPrimary = providers.find((p) => p.primary && p.configured && p.models.length > 0);
  const firstConnected =
    connectedPrimary ?? providers.find((p) => p.configured && p.models.length > 0);

  return {
    primaryProviderId: 'groq',
    defaultModelId: firstConnected?.models[0]?.id ?? null,
    providers,
    checkedAt: new Date().toISOString(),
  };
}

export async function resolveProviderForModel(
  modelId: string,
  preferredProviderId?: ProviderId
): Promise<AIProviderAdapter | null> {
  if (preferredProviderId) {
    const preferred = getProviderAdapter(preferredProviderId);
    if (!preferred || !preferred.isConfigured()) {
      return null;
    }
    const supported = await preferred.hasModel(modelId);
    return supported ? preferred : null;
  }

  let lastError: unknown = null;
  for (const adapter of ALL_ADAPTERS) {
    if (!adapter.isConfigured()) continue;
    try {
      const supported = await adapter.hasModel(modelId);
      if (supported) return adapter;
    } catch (err) {
      lastError = err;
    }
  }

  if (lastError) {
    throw lastError;
  }

  return null;
}

export function hasAnyConfiguredProvider(): boolean {
  return ALL_ADAPTERS.some((adapter) => adapter.isConfigured());
}
