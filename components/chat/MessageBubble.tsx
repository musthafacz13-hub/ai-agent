'use client';

import React, { useState } from 'react';
import { AlertCircle, Check, Copy, RotateCcw } from 'lucide-react';
import { MarkdownRenderer } from '@/components/chat/MarkdownRenderer';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAppState } from '@/context/AppStateContext';
import { ChatMessage } from '@/lib/types';

interface MessageBubbleProps {
  message: ChatMessage;
  isLastAssistant?: boolean;
  onRegenerate?: () => void;
}

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MessageBubble({
  message,
  isLastAssistant = false,
  onRegenerate,
}: MessageBubbleProps) {
  const { pushToast, isGenerating } = useAppState();
  const [copied, setCopied] = useState(false);

  const timeLabel = formatMessageTime(message.createdAt);

  const handleCopy = () => {
    if (!message.content) return;
    navigator.clipboard?.writeText(message.content);
    setCopied(true);
    pushToast({ title: 'Copied to clipboard' });
    setTimeout(() => setCopied(false), 1600);
  };

  if (message.role === 'user') {
    return (
      <div className="flex w-full min-w-0 flex-col items-end">
        <div className="w-full max-w-[92%] min-w-0 sm:max-w-[78%]">
          <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3.5 py-2.5 text-[1em] leading-relaxed text-[var(--text-primary)] sm:px-4 sm:py-3">
            <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {message.content}
            </p>
          </div>
          <div className="mt-1 flex items-center justify-end gap-2 text-[11px] text-[var(--text-secondary)]">
            {timeLabel && <span className="tabular-nums">{timeLabel}</span>}
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy message"
              className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 py-1 transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 items-start gap-3 sm:gap-3.5">
      <div className="mt-1 hidden shrink-0 sm:block">
        <BrandLogo size="sm" showWordmark={false} />
      </div>

      <div className="w-full min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)] sm:gap-2">
          <span className="inline-flex shrink-0 sm:hidden">
            <BrandLogo size="sm" showWordmark={false} />
          </span>
          <span className="font-medium text-[var(--text-primary)]">Alder</span>
          {message.modelId && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-code max-w-[180px] truncate text-[11px] sm:max-w-none">
                {message.modelId}
              </span>
            </>
          )}
          {timeLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{timeLabel}</span>
            </>
          )}
        </div>

        {message.content ? (
          <MarkdownRenderer content={message.content} />
        ) : message.status === 'streaming' ? (
          <p className="py-2 text-sm text-[var(--text-secondary)]">Generating response...</p>
        ) : null}

        {message.status === 'streaming' && message.content && (
          <span
            aria-label="Streaming"
            className="mt-1 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-[var(--accent)] align-middle"
          />
        )}

        {message.status === 'error' && (
          <div className="mt-2.5 flex flex-col gap-2.5 rounded-[12px] border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-2 text-[var(--status-danger)]">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span className="break-words leading-relaxed">
                {message.error || 'Failed to generate a response.'}
              </span>
            </div>
            {onRegenerate && (
              <button
                type="button"
                disabled={isGenerating}
                onClick={onRegenerate}
                className="inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--bg-surface)] px-3 py-1.5 font-medium text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-50"
              >
                <RotateCcw size={12} />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {message.status !== 'streaming' && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            {message.content && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                {copied ? (
                  <Check size={13} className="text-[var(--status-success)]" />
                ) : (
                  <Copy size={13} />
                )}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            )}

            {isLastAssistant && onRegenerate && message.status !== 'error' && (
              <button
                type="button"
                disabled={isGenerating}
                onClick={onRegenerate}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <RotateCcw size={13} />
                <span>Regenerate</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
