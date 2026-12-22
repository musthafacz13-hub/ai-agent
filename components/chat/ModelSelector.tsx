'use client';

import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { Dropdown } from '@/components/ui/Dropdown';
import { useAppState } from '@/context/AppStateContext';
import { cn } from '@/lib/utils';

export function ModelSelector() {
  const {
    providerStatus,
    providerLoading,
    availableModels,
    isProviderConfigured,
    selectedModelId,
    selectedProviderId,
    setSelectedModel,
    navigate,
    pushToast,
  } = useAppState();

  const current =
    availableModels.find(
      (m) => m.id === selectedModelId && (!selectedProviderId || m.providerId === selectedProviderId)
    ) ?? availableModels[0];

  const connectedProviders = providerStatus?.providers.filter((p) => p.configured) ?? [];
  const primaryProvider = providerStatus?.providers.find((p) => p.primary);
  const triggerLabel = providerLoading
    ? 'Checking providers...'
    : current
      ? current.id
      : 'No model available';

  return (
    <Dropdown
      direction="up"
      align="right"
      menuClassName="w-[min(296px,calc(100vw-2.5rem))] max-h-[60vh] overflow-y-auto"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className="inline-flex min-h-[38px] max-w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <span className="max-w-[165px] truncate sm:max-w-[220px]">{triggerLabel}</span>
          <ChevronDown
            size={13}
            className={cn('shrink-0 transition-transform', open && 'rotate-180')}
          />
        </button>
      )}
    >
      {(close) => (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 px-2.5 pt-1.5 pb-1 text-[11px] text-[var(--text-secondary)]">
            <span>
              {connectedProviders.length > 0
                ? connectedProviders.map((p) => p.name).join(' · ')
                : 'AI Providers'}
            </span>
            <span>
              {providerLoading
                ? 'Checking...'
                : isProviderConfigured
                  ? 'Connected'
                  : 'Not configured'}
            </span>
          </div>

          {availableModels.length === 0 ? (
            <div className="px-2.5 py-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {primaryProvider?.message ||
                'No configured models available. Add GROQ_API_KEY or OPENROUTER_API_KEY in server environment variables.'}
            </div>
          ) : (
            availableModels.map((model) => {
              const selected =
                model.id === current?.id && model.providerId === current?.providerId;
              return (
                <button
                  key={`${model.providerId}:${model.id}`}
                  type="button"
                  onClick={() => {
                    setSelectedModel(model.id, model.providerId);
                    pushToast({ title: `Model switched to ${model.id}` });
                    close();
                  }}
                  className={cn(
                    'flex min-h-[42px] w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[var(--bg-hover)]',
                    selected && 'bg-[var(--bg-hover)]'
                  )}
                >
                  <div className="min-w-0">
                    <p className="font-mono-code truncate text-xs font-medium text-[var(--text-primary)]">
                      {model.id}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-secondary)]">
                      <span className="capitalize">{model.providerId}</span>
                      {model.description ? ` · ${model.description}` : ''}
                    </p>
                  </div>
                  {selected && (
                    <Check size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                  )}
                </button>
              );
            })
          )}

          <div className="border-t border-[var(--border-subtle)] pt-1">
            <button
              type="button"
              onClick={() => {
                navigate('models');
                close();
              }}
              className="flex min-h-[38px] w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <SlidersHorizontal size={13} />
              <span>Model &amp; provider status</span>
            </button>
          </div>
        </div>
      )}
    </Dropdown>
  );
}
