'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { AttachmentMenu } from '@/components/chat/AttachmentMenu';
import { ModelSelector } from '@/components/chat/ModelSelector';
import { useAppState } from '@/context/AppStateContext';
import { cn } from '@/lib/utils';

interface ChatComposerProps {
  placeholder?: string;
  autoFocus?: boolean;
}

export function ChatComposer({
  placeholder = 'How can I help you today?',
  autoFocus = false,
}: ChatComposerProps) {
  const { settings, pushToast } = useAppState();
  const [value, setValue] = useState('');
  const [unavailableHint, setUnavailableHint] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [value]);

  const canSend = value.trim().length > 0;

  const handleSubmit = () => {
    if (!canSend) return;
    setUnavailableHint(true);
    pushToast({
      title: 'No AI backend connected',
      description: 'Connect an AI provider before sending messages.',
      variant: 'warning',
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && settings.enterToSend) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="w-full">
      <div className="w-full rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-sm)] transition-colors focus-within:border-[var(--border-strong)]">
        <textarea
          ref={textareaRef}
          rows={2}
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (unavailableHint) setUnavailableHint(false);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Message composer"
          className="w-full resize-none bg-transparent px-1.5 py-1 text-[15px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
        />

        <div className="mt-2 flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1">
            <AttachmentMenu />
            <span className="hidden text-[11px] text-[var(--text-tertiary)] sm:inline">
              {settings.enterToSend
                ? 'Enter to send · Shift+Enter for new line'
                : 'Click send to submit'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <ModelSelector />

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSend}
              aria-label="Send message"
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
                canSend
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]'
                  : 'bg-[var(--bg-muted)] text-[var(--text-tertiary)] cursor-not-allowed'
              )}
            >
              <ArrowUp size={16} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>

      {unavailableHint && (
        <p className="mt-2 text-center text-xs text-[var(--text-secondary)]">
          Sending is disabled until an AI backend is connected.
        </p>
      )}
    </div>
  );
}
