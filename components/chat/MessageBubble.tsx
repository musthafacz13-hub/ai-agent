'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { MarkdownRenderer } from '@/components/chat/MarkdownRenderer';
import { useAppState } from '@/context/AppStateContext';
import { designTokens } from '@/lib/tokens';
import { ChatMessage } from '@/lib/types';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const { settings, pushToast } = useAppState();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(message.content);
    setCopied(true);
    pushToast({ title: 'Message copied to clipboard' });
    setTimeout(() => setCopied(false), 1600);
  };

  if (message.role === 'user') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: designTokens.motion.durationFast }}
        className="flex flex-col items-end"
      >
        <div className="w-full max-w-[88%] sm:max-w-[78%]">
          <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-4 py-3 text-[15px] leading-relaxed text-[var(--text-primary)]">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </div>
          <div className="mt-1.5 flex items-center justify-end gap-2 text-[11px] text-[var(--text-secondary)]">
            {settings.showTimestamps && (
              <span className="tabular-nums">{message.timestamp}</span>
            )}
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy message"
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {copied ? <Check size={11} /> : <Copy size={11} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: designTokens.motion.durationFast }}
      className="flex items-start gap-3.5"
    >
      <div className="mt-1 shrink-0">
        <BrandLogo size="sm" showWordmark={false} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">Alder</span>
          {settings.showTimestamps && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{message.timestamp}</span>
            </>
          )}
        </div>

        <MarkdownRenderer content={message.content} />

        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {copied ? (
              <Check size={13} className="text-[var(--status-success)]" />
            ) : (
              <Copy size={13} />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
