'use client';

import { useMemo, useState } from 'react';
import { AlertCircle, Check, Cpu, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';
import { cn } from '@/lib/utils';

export function ModelConfigScreen() {
  const {
    providerStatus,
    providerLoading,
    providerError,
    availableModels,
    refreshProviderStatus,
    selectedModelId,
    selectedProviderId,
    setSelectedModel,
    pushToast,
  } = useAppState();

  const [modelFilter, setModelFilter] = useState('');

  const providers = providerStatus?.providers ?? [];
  const hasProviderError = providers.some((p) => p.status === 'error');
  const activeModel =
    availableModels.find(
      (m) => m.id === selectedModelId && (!selectedProviderId || m.providerId === selectedProviderId)
    ) ?? availableModels[0];

  const filteredModels = useMemo(() => {
    const q = modelFilter.trim().toLowerCase();
    if (!q) return availableModels;
    return availableModels.filter(
      (m) =>
        m.id.toLowerCase().includes(q) ||
        m.providerId.toLowerCase().includes(q) ||
        (m.description?.toLowerCase().includes(q) ?? false)
    );
  }, [availableModels, modelFilter]);

  return (
    <ResponsiveContainer size="wide" className="py-6 sm:py-9">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 sm:mb-6">
        <div className="min-w-0">
          <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            Models &amp; provider
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Inspect live provider verification and select from genuinely available models.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshProviderStatus()}
          disabled={providerLoading}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw size={13} className={cn(providerLoading && 'animate-spin')} />
          <span>{providerLoading ? 'Checking...' : 'Refresh status'}</span>
        </button>
      </div>

      {/* Provider Cards */}
      <div className="space-y-4">
        {providerError ? (
          <div className="rounded-[14px] border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] p-4 text-xs text-[var(--status-danger)]">
            <div className="flex items-start gap-2">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{providerError}</span>
            </div>
          </div>
        ) : providers.length === 0 ? (
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs text-[var(--text-secondary)]">
            {providerLoading ? 'Verifying provider configuration...' : 'No provider status returned.'}
          </div>
        ) : (
          providers.map((provider) => (
            <div
              key={provider.id}
              className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)]">
                    <Cpu size={17} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {provider.name}
                      {provider.primary ? ' (Primary)' : ''}
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      Server-side streaming via <code className="font-mono-code">/api/chat</code>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-medium">
                  {providerLoading ? (
                    <span className="text-[var(--text-secondary)]">Checking connection...</span>
                  ) : provider.status === 'connected' ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--status-success)]">
                      <ShieldCheck size={15} />
                      <span>Connected ({provider.models.length} models)</span>
                    </span>
                  ) : provider.status === 'error' ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--status-danger)]">
                      <AlertCircle size={15} />
                      <span>Connection error</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[var(--status-warning)]">
                      <AlertCircle size={15} />
                      <span>Not configured</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3.5 py-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:px-4">
                {provider.status === 'connected' ? (
                  <>
                    Verified live against {provider.name} using server environment variable{' '}
                    <code className="font-mono-code text-[var(--text-primary)]">
                      {provider.envVarName}
                    </code>
                    . API keys stay strictly on the server and are never stored in browser storage.
                  </>
                ) : (
                  <>
                    <span className="block font-medium text-[var(--text-primary)]">
                      {provider.message ||
                        `Set ${provider.envVarName} in your server environment to enable ${provider.name}.`}
                    </span>
                    <span className="mt-1 block">
                      Add <code className="font-mono-code">{provider.envVarName}</code> in your
                      environment secrets and click Refresh status. Keys are never entered or stored
                      in the browser.
                    </span>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Available Configured Models */}
      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-[var(--text-secondary)]">
            Available models
          </h3>
          {availableModels.length > 6 && (
            <div className="relative w-full max-w-xs">
              <Search
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
                type="search"
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value)}
                placeholder="Filter models..."
                aria-label="Filter available models"
                className="w-full rounded-[9px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          )}
        </div>

        {providerLoading ? (
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-6 text-xs text-[var(--text-secondary)]">
            Fetching available models from server...
          </div>
        ) : availableModels.length > 0 ? (
          filteredModels.length === 0 ? (
            <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-5 text-xs text-[var(--text-secondary)] sm:px-5">
              No models match &ldquo;{modelFilter.trim()}&rdquo;.
            </div>
          ) : (
            <div
              role="radiogroup"
              aria-label="Available AI models"
              className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            >
              {filteredModels.map((model) => {
                const isSelected =
                  activeModel?.id === model.id && activeModel?.providerId === model.providerId;
                return (
                  <button
                    key={`${model.providerId}:${model.id}`}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setSelectedModel(model.id, model.providerId);
                      pushToast({ title: `Model switched to ${model.id}` });
                    }}
                    className={cn(
                      'flex min-h-[56px] w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors first:rounded-t-[14px] last:rounded-b-[14px] sm:gap-4 sm:px-5 sm:py-4',
                      isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-hover)]'
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-mono-code truncate text-sm font-medium text-[var(--text-primary)]">
                        {model.id}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        <span className="capitalize">{model.providerId}</span>
                        {model.description ? ` · ${model.description}` : ''}
                      </p>
                    </div>

                    <span
                      className={cn(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                        isSelected
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-main)]'
                      )}
                    >
                      {isSelected && <Check size={12} strokeWidth={2.5} />}
                    </span>
                  </button>
                );
              })}
            </div>
          )
        ) : (
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-5 text-xs leading-relaxed text-[var(--text-secondary)] sm:px-5">
            {hasProviderError
              ? 'Unable to load models until the provider connection error above is resolved.'
              : 'No models available. Configure GROQ_API_KEY (primary) or OPENROUTER_API_KEY (secondary) in your server environment to load live models.'}
          </div>
        )}
      </div>
    </ResponsiveContainer>
  );
}
