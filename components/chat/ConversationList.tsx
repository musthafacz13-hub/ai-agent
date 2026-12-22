'use client';

import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Clock,
  MessageSquarePlus,
  Pencil,
  Pin,
  PinOff,
  Search,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';
import { cn } from '@/lib/utils';

export function ConversationList() {
  const {
    conversations,
    selectConversation,
    renameConversation,
    togglePinConversation,
    toggleArchiveConversation,
    deleteConversation,
    startNewChat,
    storageBackend,
  } = useAppState();

  const [filterText, setFilterText] = useState('');
  const [viewMode, setViewMode] = useState<'active' | 'archived'>('active');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const archivedCount = useMemo(
    () => conversations.filter((c) => c.isArchived).length,
    [conversations]
  );

  const filtered = useMemo(() => {
    const byArchive = conversations.filter((c) =>
      viewMode === 'archived' ? c.isArchived : !c.isArchived
    );
    const q = filterText.trim().toLowerCase();
    if (!q) return byArchive;
    return byArchive.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [conversations, filterText, viewMode]);

  const deleteTarget = conversations.find((c) => c.id === confirmDeleteId);

  return (
    <ResponsiveContainer size="reading" className="py-6 sm:py-9">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            Conversation history
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {storageBackend === 'supabase'
              ? 'Synced to Supabase. Open, pin, archive, rename, or remove past threads.'
              : 'Open, pin, archive, rename, or remove threads for this session.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => startNewChat()}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
        >
          <MessageSquarePlus size={14} />
          <span>New chat</span>
        </button>
      </div>

      {conversations.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
            />
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter history..."
              aria-label="Filter conversation history"
              className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 pl-9 pr-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none sm:py-2 sm:text-sm"
            />
          </div>

          {archivedCount > 0 && (
            <div className="inline-flex rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('active')}
                className={cn(
                  'rounded-[7px] px-3 py-1.5 font-medium transition-colors',
                  viewMode === 'active'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setViewMode('archived')}
                className={cn(
                  'rounded-[7px] px-3 py-1.5 font-medium transition-colors',
                  viewMode === 'archived'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                Archived ({archivedCount})
              </button>
            </div>
          )}
        </div>
      )}

      <div className="mt-5 sm:mt-6">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Clock}
            title={
              conversations.length === 0
                ? 'No conversations yet.'
                : viewMode === 'archived' && !filterText.trim()
                  ? 'No archived conversations.'
                  : 'No matching conversations.'
            }
            description={
              conversations.length === 0
                ? 'Your saved conversations will appear here as soon as you start chatting.'
                : viewMode === 'archived' && !filterText.trim()
                  ? 'Archived conversations will appear here.'
                  : 'Try a different search term or clear your filter.'
            }
            action={
              conversations.length === 0 ? (
                <button
                  type="button"
                  onClick={() => startNewChat()}
                  className="min-h-[40px] rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                >
                  Start a conversation
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setFilterText('')}
                  className="min-h-[40px] rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                >
                  Clear filter
                </button>
              )
            }
          />
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {filtered.map((conv) => (
              <div
                key={conv.id}
                className="flex items-center justify-between gap-2 px-3.5 py-3 transition-colors hover:bg-[var(--bg-hover)] first:rounded-t-[14px] last:rounded-b-[14px] sm:gap-3 sm:px-4 sm:py-3.5"
              >
                {editingId === conv.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      renameConversation(conv.id, editingTitle);
                      setEditingId(null);
                    }}
                    className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex-nowrap"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      aria-label="Edit conversation title"
                      className="min-w-0 flex-1 basis-full rounded-lg border border-[var(--accent)] bg-[var(--bg-main)] px-3 py-2 text-base text-[var(--text-primary)] focus:outline-none sm:basis-auto sm:py-1.5 sm:text-sm"
                    />
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="submit"
                        className="min-h-[36px] rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-foreground)]"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-main)]"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => selectConversation(conv.id)}
                      className="min-w-0 flex-1 py-0.5 text-left"
                    >
                      <p className="flex items-center gap-1.5 truncate text-sm font-medium text-[var(--text-primary)]">
                        {conv.isPinned && (
                          <Pin size={12} className="shrink-0 text-[var(--accent)]" aria-label="Pinned" />
                        )}
                        <span className="truncate">{conv.title}</span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                        <span className="tabular-nums">{conv.messages.length}</span> messages ·{' '}
                        <span className="font-mono-code text-[11px]">{conv.modelId || 'Unset'}</span> ·{' '}
                        <span className="tabular-nums">
                          {new Date(conv.updatedAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </p>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                      <button
                        type="button"
                        onClick={() => togglePinConversation(conv.id)}
                        aria-label={conv.isPinned ? `Unpin ${conv.title}` : `Pin ${conv.title}`}
                        title={conv.isPinned ? 'Unpin' : 'Pin'}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
                      >
                        {conv.isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleArchiveConversation(conv.id)}
                        aria-label={
                          conv.isArchived ? `Restore ${conv.title}` : `Archive ${conv.title}`
                        }
                        title={conv.isArchived ? 'Restore' : 'Archive'}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
                      >
                        {conv.isArchived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(conv.id);
                          setEditingTitle(conv.title);
                        }}
                        aria-label={`Rename ${conv.title}`}
                        title="Rename"
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-main)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(conv.id)}
                        aria-label={`Delete ${conv.title}`}
                        title="Delete"
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)] sm:h-9 sm:w-9"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
        title="Delete conversation?"
        description="This permanently removes the thread and all of its messages."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmDeleteId) deleteConversation(confirmDeleteId);
                setConfirmDeleteId(null);
              }}
              className="rounded-lg bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              Delete
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--text-secondary)]">
          &ldquo;{deleteTarget?.title}&rdquo; will be deleted permanently.
        </p>
      </Modal>
    </ResponsiveContainer>
  );
}
