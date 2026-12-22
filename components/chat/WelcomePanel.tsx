'use client';

import { ArrowRight } from 'lucide-react';
import { ChatComposer } from '@/components/chat/ChatComposer';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';

interface WelcomePanelProps {
  mode: 'home' | 'new-chat';
}

export function WelcomePanel({ mode }: WelcomePanelProps) {
  const {
    conversations,
    selectConversation,
    navigate,
    providerStatus,
    providerLoading,
    availableModels,
    isProviderConfigured,
    selectedModelId,
  } = useAppState();

  const primaryProvider = providerStatus?.providers.find((p) => p.primary);
  const activeModel =
    availableModels.find((m) => m.id === selectedModelId)?.id ??
    availableModels[0]?.id ??
    null;

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center py-6 sm:py-10">
      <ResponsiveContainer size="reading" className="flex flex-col items-center">
        <div className="w-full min-w-0">
          <div className="mb-5 text-center sm:mb-7">
            <div className="mb-3 flex justify-center sm:mb-4">
              <BrandLogo size="md" showWordmark={false} />
            </div>

            <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-[32px]">
              {mode === 'home' ? 'How can I help today?' : 'New conversation'}
            </h2>

            <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
              A calm workspace for focused writing, research, and code.
            </p>

            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)]">
              {providerLoading ? (
                <span>Checking provider connection...</span>
              ) : isProviderConfigured && activeModel ? (
                <>
                  <span>{primaryProvider?.name ?? 'Groq'} connected</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => navigate('models')}
                    className="font-mono-code max-w-[220px] truncate underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--text-primary)]"
                  >
                    {activeModel}
                  </button>
                </>
              ) : (
                <>
                  <span>{primaryProvider?.name ?? 'Groq'} not configured</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => navigate('models')}
                    className="font-medium text-[var(--accent)] hover:underline"
                  >
                    Configure provider
                  </button>
                </>
              )}
            </div>
          </div>

          <ChatComposer
            autoFocus={mode === 'new-chat'}
            placeholder="Ask a question, draft text, or paste code..."
          />

          {mode === 'home' && conversations.length > 0 && (
            <div className="mt-8 border-t border-[var(--border-subtle)] pt-5 sm:mt-10 sm:pt-6">
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-xs font-medium text-[var(--text-secondary)]">
                  Recent conversations
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('history')}
                  className="inline-flex min-h-[32px] items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <span>View all</span>
                  <ArrowRight size={12} />
                </button>
              </div>

              <div className="divide-y divide-[var(--border-subtle)] rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                {conversations.slice(0, 5).map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => selectConversation(conv.id)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[var(--bg-hover)] first:rounded-t-[12px] last:rounded-b-[12px] sm:px-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {conv.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                        <span className="tabular-nums">{conv.messages.length}</span> messages ·{' '}
                        <span className="font-mono-code text-[11px]">{conv.modelId}</span>
                      </p>
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-[var(--text-secondary)]">
                      {new Date(conv.updatedAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </ResponsiveContainer>
    </div>
  );
}
