'use client';

import { useMemo, useState } from 'react';
import { MessageSquare, Search, SquarePen, X } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';

export function ConversationSearch() {
  const { conversations, selectConversation, startNewChat } = useAppState();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations
      .map((conv) => {
        const titleMatch = conv.title.toLowerCase().includes(q);
        const matchingMessage = conv.messages.find((m) =>
          m.content.toLowerCase().includes(q)
        );
        if (!titleMatch && !matchingMessage) return null;
        return {
          conv,
          snippet: matchingMessage
            ? matchingMessage.content
            : conv.messages[0]?.content ?? '',
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [conversations, query]);

  return (
    <ResponsiveContainer size="reading" className="py-6 sm:py-9">
      <div className="mb-5 sm:mb-6">
        <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
          Search conversations
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Search across saved conversation titles and message contents.
        </p>
      </div>

      <div className="relative">
        <Search
          size={17}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
        />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by keyword or phrase..."
          aria-label="Search conversations"
          className="w-full rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 pl-10 pr-11 text-base text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] shadow-[var(--shadow-xs)] focus:border-[var(--accent)] focus:outline-none sm:pl-11 sm:text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X size={15} />
          </button>
        )}
      </div>

      <div className="mt-5 sm:mt-6">
        {conversations.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No conversations yet."
            description="Conversations you start will become searchable here."
            action={
              <button
                type="button"
                onClick={() => startNewChat()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <SquarePen size={14} />
                <span>New chat</span>
              </button>
            }
          />
        ) : results.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching results."
            description={`Nothing in your saved conversations matches "${query.trim()}".`}
            action={
              <button
                type="button"
                onClick={() => setQuery('')}
                className="min-h-[40px] rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                Clear search
              </button>
            }
          />
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {results.map((item) => {
              const conv = 'conv' in item ? item.conv : item;
              const snippet = 'snippet' in item ? item.snippet : conv.messages[0]?.content ?? '';
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => selectConversation(conv.id)}
                  className="flex w-full items-start justify-between gap-3 px-3.5 py-3.5 text-left transition-colors hover:bg-[var(--bg-hover)] first:rounded-t-[14px] last:rounded-b-[14px] sm:gap-4 sm:px-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {conv.title}
                    </p>
                    {snippet && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                        {snippet}
                      </p>
                    )}
                    <p className="mt-1 truncate text-[11px] text-[var(--text-tertiary)]">
                      <span className="tabular-nums">{conv.messages.length}</span> messages ·{' '}
                      <span className="font-mono-code">{conv.modelId}</span>
                    </p>
                  </div>
                  <span className="shrink-0 text-xs tabular-nums text-[var(--text-secondary)]">
                    {new Date(conv.updatedAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </ResponsiveContainer>
  );
}
