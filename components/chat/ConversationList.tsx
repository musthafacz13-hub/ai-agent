'use client';

import { useState } from 'react';
import { Archive, Clock, MessageSquarePlus, Search } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';

interface ConversationListProps {
  mode: 'history' | 'archived';
}

export function ConversationList({ mode }: ConversationListProps) {
  const { startNewChat, navigate } = useAppState();
  const [filterText, setFilterText] = useState('');

  return (
    <ResponsiveContainer size="reading" className="py-8 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            {mode === 'history' ? 'Conversation history' : 'Archived conversations'}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {mode === 'history'
              ? 'Browse and manage your past conversations.'
              : 'Conversations moved out of your active workspace.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => (mode === 'history' ? startNewChat() : navigate('history'))}
          className="inline-flex items-center gap-2 rounded-[10px] bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
        >
          <MessageSquarePlus size={14} />
          <span>{mode === 'history' ? 'New chat' : 'View history'}</span>
        </button>
      </div>

      <div className="mt-6 max-w-sm">
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
          />
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter threads..."
            className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-6">
        <EmptyState
          icon={mode === 'history' ? Clock : Archive}
          title={mode === 'history' ? 'No conversations yet.' : 'No archived conversations yet.'}
          description={
            mode === 'history'
              ? 'Your conversation history will appear here once messages are persisted.'
              : 'Threads you archive will appear here.'
          }
          action={
            mode === 'history' ? (
              <button
                type="button"
                onClick={() => startNewChat()}
                className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
              >
                Open composer
              </button>
            ) : undefined
          }
        />
      </div>
    </ResponsiveContainer>
  );
}
