'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import { ModelSelector } from '@/components/chat/ModelSelector';
import { useAppState } from '@/context/AppStateContext';
import { cn } from '@/lib/utils';

interface ChatComposerProps {
  placeholder?: string;
  autoFocus?: boolean;
}

export function ChatComposer({
  placeholder = 'Message Alder...',
  autoFocus = false,
}: ChatComposerProps) {
  const {
    sendMessage,
    stopGeneration,
    isGenerating,
    settings,
    isProviderConfigured,
    providerLoading,
    navigate,
  } = useAppState();

  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const readyToChat = !providerLoading && isProviderConfigured;
  const canSend = value.trim().length > 0 && !isGenerating && readyToChat;

  const handleSubmit = async () => {
    if (!canSend) return;
    const textToSend = value;
    setValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await sendMessage(textToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && settings.enterToSend) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  return (
    <div className="w-full min-w-0">
      <div className="w-full min-w-0 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 shadow-[var(--shadow-sm)] transition-colors focus-within:border-[var(--border-strong)] sm:rounded-[18px] sm:p-3">
        <textarea
          ref={textareaRef}
          rows={2}
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            providerLoading
              ? 'Checking AI providers...'
              : isProviderConfigured
                ? placeholder
                : 'Configure GROQ_API_KEY or OPENROUTER_API_KEY on the server to chat...'
          }
          aria-label="Message composer"
          className="w-full resize-none bg-transparent px-1.5 py-1 text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none sm:text-[1em]"
        />

        {!providerLoading && !isProviderConfigured && (
          <div className="mt-1.5 flex items-center justify-between gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 text-xs">
            <span className="min-w-0 truncate text-[var(--text-secondary)]">
              No AI provider configured
            </span>
            <button
              type="button"
              onClick={() => navigate('models')}
              className="shrink-0 font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
            >
              Setup status
            </button>
          </div>
        )}

        <div className="mt-2 flex items-center justify-between gap-2 pt-1">
          <div className="hidden min-w-0 sm:block">
            <span className="truncate text-[11px] text-[var(--text-tertiary)]">
              {settings.enterToSend
                ? 'Enter to send · Shift+Enter for new line'
                : 'Click send to submit'}
            </span>
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-between gap-1.5 sm:flex-initial sm:justify-end">
            <div className="min-w-0">
              <ModelSelector />
            </div>

            {isGenerating ? (
              <button
                type="button"
                onClick={stopGeneration}
                aria-label="Stop generation"
                title="Stop generation"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--text-primary)] text-[var(--bg-main)] transition-opacity hover:opacity-90 sm:h-9 sm:w-9 sm:rounded-lg"
              >
                <Square size={13} fill="currentColor" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={!canSend}
                aria-label="Send message"
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors sm:h-9 sm:w-9 sm:rounded-lg',
                  canSend
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]'
                    : 'cursor-not-allowed bg-[var(--bg-muted)] text-[var(--text-tertiary)]'
                )}
              >
                <ArrowUp size={17} strokeWidth={2.2} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
