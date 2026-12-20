'use client';

import { Menu, Moon, Search, SquarePen, Sun } from 'lucide-react';
import { useAppState } from '@/context/AppStateContext';
import { ScreenId } from '@/lib/types';

const SCREEN_TITLES: Record<ScreenId, string> = {
  home: 'Assistant',
  'new-chat': 'New chat',
  chat: 'Conversation',
  search: 'Search conversations',
  history: 'Conversation history',
  archived: 'Archived conversations',
  projects: 'Projects',
  'project-detail': 'Project workspace',
  artifacts: 'Artifacts',
  'artifact-viewer': 'Artifact viewer',
  models: 'Models',
  preferences: 'Assistant preferences',
  instructions: 'Custom instructions',
  memory: 'Memory management',
  tools: 'Connected tools',
  'tool-permissions': 'Tool permissions',
  'settings-general': 'Settings',
  'settings-appearance': 'Appearance settings',
  'settings-notifications': 'Notification settings',
  'settings-privacy': 'Privacy & security',
  'settings-account': 'Account settings',
  help: 'Help & support',
};

export function AppHeader() {
  const {
    activeScreen,
    activeConversation,
    activeProject,
    activeArtifact,
    navigate,
    startNewChat,
    setMobileDrawerOpen,
    resolvedTheme,
    updateSettings,
  } = useAppState();

  let headerTitle = SCREEN_TITLES[activeScreen];

  if (activeScreen === 'chat' && activeConversation) {
    headerTitle = activeConversation.title;
  } else if (activeScreen === 'project-detail' && activeProject) {
    headerTitle = activeProject.name;
  } else if (activeScreen === 'artifact-viewer' && activeArtifact) {
    headerTitle = activeArtifact.title;
  }

  return (
    <header className="sticky top-0 z-30 flex h-13 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/95 px-3 sm:px-5 backdrop-blur-sm">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] md:hidden"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0 flex items-baseline gap-2.5">
          <h1 className="truncate text-sm font-medium text-[var(--text-primary)]">{headerTitle}</h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => navigate('search')}
          aria-label="Search conversations"
          title="Search conversations (⌘K)"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <Search size={16} />
        </button>

        <button
          type="button"
          onClick={() =>
            updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })
          }
          aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title="Toggle light/dark theme"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          {resolvedTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <button
          type="button"
          onClick={() => startNewChat()}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] whitespace-nowrap"
        >
          <SquarePen size={13} />
          <span>New chat</span>
        </button>
      </div>
    </header>
  );
}
