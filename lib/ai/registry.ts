import { groqProvider } from '@/lib/ai/providers/groq';
import { openRouterProvider } from '@/lib/ai/providers/openrouter';
import { AIProviderAdapter, ProviderStatusResponse } from '@/lib/ai/types';

function getActiveAdapters(): AIProviderAdapter[] {
  const adapters: AIProviderAdapter[] = [groqProvider];
  if (openRouterProvider.isConfigured()) {
    adapters.push(openRouterProvider);
  }
  return adapters;
}

export async function getProviderStatus(): Promise<ProviderStatusResponse> {
  const adapters = getActiveAdapters();
  const providers = await Promise.all(adapters.map((adapter) => adapter.checkStatus()));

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
  modelId: string
): Promise<AIProviderAdapter | null> {
  const adapters = getActiveAdapters();
  for (const adapter of adapters) {
    if (!adapter.isConfigured()) continue;
    try {
      const supported = await adapter.hasModel(modelId);
      if (supported) return adapter;
    } catch {
      // Allow downstream error handling if provider verification failed
    }
  }
  return null;
}

export function hasAnyConfiguredProvider(): boolean {
  return getActiveAdapters().some((adapter) => adapter.isConfigured());
}
