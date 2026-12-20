'use client';

import { useState } from 'react';
import { MessageSquare, Search, SquarePen, X } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';
import { cn } from '@/lib/utils';

type SearchScope = 'all' | 'active' | 'archived' | 'projects';

export function ConversationSearch() {
  const { startNewChat } = useAppState();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');

  return (
    <ResponsiveContainer size="reading" className="py-8 sm:py-10">
      <div className="mb-6">
        <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
          Search conversations
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Find threads, message snippets, and project workspaces.
        </p>
      </div>

      <div className="relative">
        <Search
          size={17}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
        />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search conversations or projects..."
          aria-label="Search conversations"
          className="w-full rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 pl-11 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] shadow-[var(--shadow-xs)] focus:border-[var(--accent)] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={15} />
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1 w-fit">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active threads' },
            { id: 'archived', label: 'Archived' },
            { id: 'projects', label: 'Projects' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setScope(tab.id)}
            className={cn(
              'rounded-[7px] px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap',
              scope === tab.id
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        <EmptyState
          icon={MessageSquare}
          title={
            query.trim()
              ? 'No matching results.'
              : scope === 'projects'
                ? 'Your projects will appear here.'
                : 'No conversations yet.'
          }
          description={
            query.trim()
              ? 'Nothing in your workspace matches that query.'
              : 'Saved conversations and projects will become searchable once a backend is connected.'
          }
          action={
            <button
              type="button"
              onClick={() => startNewChat()}
              className="inline-flex items-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <SquarePen size={14} />
              <span>New chat</span>
            </button>
          }
        />
      </div>
    </ResponsiveContainer>
  );
}
