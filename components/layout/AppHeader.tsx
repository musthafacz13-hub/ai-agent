'use client';

import { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Menu,
  Moon,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Search,
  SquarePen,
  Sun,
  Trash2,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Dropdown } from '@/components/ui/Dropdown';
import { Modal } from '@/components/ui/Modal';
import { useAppState } from '@/context/AppStateContext';
import { ScreenId } from '@/lib/types';

const SCREEN_TITLES: Record<ScreenId, string> = {
  home: 'Alder',
  'new-chat': 'New conversation',
  chat: 'Conversation',
  history: 'History',
  search: 'Search',
  models: 'Models & Provider',
  'settings-general': 'General settings',
  'settings-appearance': 'Appearance',
};

export function AppHeader() {
  const {
    activeScreen,
    activeConversation,
    navigate,
    startNewChat,
    setMobileDrawerOpen,
    resolvedTheme,
    updateSettings,
    renameConversation,
    togglePinConversation,
    toggleArchiveConversation,
    deleteConversation,
  } = useAppState();

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const isHome = activeScreen === 'home';
  const headerTitle =
    activeScreen === 'chat' && activeConversation
      ? activeConversation.title
      : SCREEN_TITLES[activeScreen];

  return (
    <>
      <header className="sticky top-0 z-30 flex min-h-[56px] shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/95 px-2.5 pt-[env(safe-area-inset-top)] backdrop-blur-sm sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] md:hidden"
          >
            <Menu size={19} />
          </button>

          {isHome ? (
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex min-w-0 items-center rounded-lg px-1 py-1 md:hidden"
              aria-label="Alder home"
            >
              <BrandLogo size="sm" showWordmark />
            </button>
          ) : (
            <h1 className="min-w-0 truncate text-sm font-medium text-[var(--text-primary)]">
              {headerTitle}
            </h1>
          )}

          {isHome && (
            <h1 className="hidden truncate text-sm font-medium text-[var(--text-primary)] md:block">
              {headerTitle}
            </h1>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={() => navigate('search')}
            aria-label="Search conversations"
            title="Search (⌘K)"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Search size={17} />
          </button>

          <button
            type="button"
            onClick={() =>
              updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })
            }
            aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title="Toggle theme"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {resolvedTheme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            type="button"
            onClick={() => startNewChat()}
            aria-label="New conversation"
            className="hidden h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] sm:inline-flex whitespace-nowrap"
          >
            <SquarePen size={13} />
            <span>New chat</span>
          </button>

          {activeScreen === 'chat' && activeConversation && (
            <Dropdown
              align="right"
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-expanded={open}
                  aria-label="Conversation actions"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <MoreHorizontal size={17} />
                </button>
              )}
            >
              {(close) => (
                <div className="space-y-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      togglePinConversation(activeConversation.id);
                      close();
                    }}
                    className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    {activeConversation.isPinned ? (
                      <PinOff size={14} className="text-[var(--text-secondary)]" />
                    ) : (
                      <Pin size={14} className="text-[var(--text-secondary)]" />
                    )}
                    <span>{activeConversation.isPinned ? 'Unpin' : 'Pin'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleArchiveConversation(activeConversation.id);
                      close();
                    }}
                    className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    {activeConversation.isArchived ? (
                      <ArchiveRestore size={14} className="text-[var(--text-secondary)]" />
                    ) : (
                      <Archive size={14} className="text-[var(--text-secondary)]" />
                    )}
                    <span>{activeConversation.isArchived ? 'Restore' : 'Archive'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenameDraft(activeConversation.title);
                      setRenameOpen(true);
                      close();
                    }}
                    className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    <Pencil size={14} className="text-[var(--text-secondary)]" />
                    <span>Rename</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteConfirmOpen(true);
                      close();
                    }}
                    className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)]"
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              )}
            </Dropdown>
          )}
        </div>
      </header>

      {/* Rename Modal */}
      <Modal
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="Rename conversation"
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRenameOpen(false)}
              className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="header-rename-form"
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
            >
              Save
            </button>
          </>
        }
      >
        <form
          id="header-rename-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (activeConversation && renameDraft.trim()) {
              renameConversation(activeConversation.id, renameDraft);
              setRenameOpen(false);
            }
          }}
        >
          <input
            type="text"
            autoFocus
            value={renameDraft}
            onChange={(e) => setRenameDraft(e.target.value)}
            aria-label="Conversation title"
            className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3.5 py-2.5 text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
          />
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete conversation?"
        description="This permanently removes the conversation and all of its messages."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(false)}
              className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeConversation) deleteConversation(activeConversation.id);
                setDeleteConfirmOpen(false);
              }}
              className="rounded-lg bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              Delete
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--text-secondary)]">
          &ldquo;{activeConversation?.title}&rdquo; will be removed permanently.
        </p>
      </Modal>
    </>
  );
}
