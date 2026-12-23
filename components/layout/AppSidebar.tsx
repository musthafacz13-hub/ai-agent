'use client';

import React from 'react';
import {
  Clock,
  Cpu,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Search,
  Settings,
  SquarePen,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAppState } from '@/context/AppStateContext';
import { ScreenId } from '@/lib/types';
import { cn } from '@/lib/utils';

interface NavContentProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobile?: boolean;
  onCloseMobile?: () => void;
}

export function SidebarNavContent({
  collapsed = false,
  onToggleCollapse,
  isMobile = false,
  onCloseMobile,
}: NavContentProps) {
  const {
    activeScreen,
    navigate,
    conversations,
    activeConversationId,
    selectConversation,
    startNewChat,
    isProviderConfigured,
    providerLoading,
    authEmail,
    isAnonymousUser,
    signOut,
  } = useAppState();

  const recentConversations = conversations.filter((c) => !c.isArchived);

  const navItemClass = (screens: ScreenId[]) =>
    cn(
      'flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
      isMobile ? 'min-h-[44px]' : 'min-h-[40px]',
      collapsed && 'justify-center px-0',
      screens.includes(activeScreen)
        ? 'bg-[var(--bg-hover)] font-medium text-[var(--text-primary)]'
        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
    );

  return (
    <div className="flex h-full min-w-0 flex-col bg-[var(--bg-muted)]">
      {/* Top Brand & Collapse / Mobile Close */}
      <div
        className={cn(
          'flex shrink-0 items-center justify-between gap-2 px-3 pt-3 pb-2',
          collapsed && 'flex-col px-2'
        )}
      >
        <button
          type="button"
          onClick={() => navigate('home')}
          className="min-w-0 rounded-lg p-1.5 text-left transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          title="Home"
        >
          <BrandLogo size="sm" showWordmark={!collapsed} />
        </button>

        {isMobile && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <X size={18} />
          </button>
        )}

        {!isMobile && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        )}
      </div>

      {/* Primary Actions */}
      <div className="shrink-0 space-y-1 px-2.5 pt-1">
        <button
          type="button"
          onClick={() => startNewChat()}
          title="New conversation"
          className={cn(
            'flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
            isMobile ? 'min-h-[44px]' : 'min-h-[40px]',
            collapsed && 'justify-center px-0',
            activeScreen === 'new-chat' && 'bg-[var(--bg-hover)]'
          )}
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--accent)] text-[var(--accent-foreground)]">
            <SquarePen size={12} />
          </span>
          {!collapsed && <span className="truncate">New chat</span>}
        </button>

        <button
          type="button"
          onClick={() => navigate('search')}
          title="Search conversations (⌘K)"
          className={navItemClass(['search'])}
        >
          <Search size={16} className="shrink-0" />
          {!collapsed && (
            <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
              <span className="truncate">Search</span>
              {!isMobile && (
                <kbd className="font-mono-code shrink-0 text-[10px] text-[var(--text-tertiary)]">
                  ⌘K
                </kbd>
              )}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => navigate('history')}
          title="Conversation history"
          className={navItemClass(['history'])}
        >
          <Clock size={16} className="shrink-0" />
          {!collapsed && <span className="truncate">History</span>}
        </button>
      </div>

      {/* Saved Conversations List */}
      <div className="mt-4 min-h-0 flex-1 overflow-y-auto px-2.5 pb-3">
        {!collapsed && (
          <div>
            <div className="flex items-center justify-between px-2.5 pb-1.5">
              <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                Conversations
              </span>
              {recentConversations.length > 0 && (
                <button
                  type="button"
                  onClick={() => navigate('history')}
                  className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  All
                </button>
              )}
            </div>

            {recentConversations.length === 0 ? (
              <p className="px-2.5 py-2 text-xs text-[var(--text-tertiary)]">
                No conversations yet.
              </p>
            ) : (
              <div className="space-y-0.5">
                {recentConversations.slice(0, 15).map((conv) => {
                  const isActive = activeScreen === 'chat' && activeConversationId === conv.id;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => selectConversation(conv.id)}
                      className={cn(
                        'flex w-full items-center gap-1.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                        isMobile && 'min-h-[44px]',
                        isActive
                          ? 'bg-[var(--bg-hover)] font-medium text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      {conv.isPinned && (
                        <Pin size={11} className="shrink-0 text-[var(--accent)]" aria-label="Pinned" />
                      )}
                      <span className="truncate">{conv.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom V1 Controls */}
      <div className="shrink-0 space-y-0.5 border-t border-[var(--border-subtle)] p-2.5">
        <button
          type="button"
          onClick={() => navigate('models')}
          title="Models & provider"
          className={navItemClass(['models'])}
        >
          <Cpu size={16} className="shrink-0" />
          {!collapsed && (
            <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
              <span className="truncate">Models</span>
              <span className="shrink-0 text-[11px] text-[var(--text-tertiary)]">
                {providerLoading ? '...' : isProviderConfigured ? 'Ready' : 'Setup'}
              </span>
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => navigate('settings-general')}
          title="Settings"
          className={navItemClass(['settings-general', 'settings-appearance'])}
        >
          <Settings size={16} className="shrink-0" />
          {!collapsed && <span className="truncate">Settings</span>}
        </button>

        {collapsed ? (
          <button
            type="button"
            onClick={() => {
              if (isAnonymousUser && conversations.length > 0) {
                navigate('settings-general');
              } else {
                void signOut();
              }
            }}
            title="Sign out"
            aria-label="Sign out"
            className={cn(
              'flex w-full items-center justify-center rounded-[10px] px-0 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
              isMobile ? 'min-h-[44px]' : 'min-h-[40px]'
            )}
          >
            <LogOut size={16} className="shrink-0" />
          </button>
        ) : (
          <div className="mt-1 flex items-center justify-between gap-2 rounded-[10px] px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => navigate('settings-general')}
              className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              title={authEmail ?? 'Account settings'}
            >
              <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                {isAnonymousUser ? 'Anonymous session' : authEmail ?? 'Signed in'}
              </p>
              {isAnonymousUser && (
                <p className="truncate text-[11px] text-[var(--accent)]">
                  Link email in Settings
                </p>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (isAnonymousUser && conversations.length > 0) {
                  navigate('settings-general');
                } else {
                  void signOut();
                }
              }}
              title="Sign out"
              aria-label="Sign out"
              className={cn(
                'flex shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                isMobile ? 'h-11 w-11' : 'h-9 w-9'
              )}
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function AppSidebar() {
  const { sidebarCollapsed, setSidebarCollapsed } = useAppState();

  return (
    <aside
      aria-label="Primary sidebar"
      className={cn(
        'sticky top-0 hidden h-screen shrink-0 border-r border-[var(--border-subtle)] transition-[width] duration-200 ease-out md:block',
        sidebarCollapsed ? 'w-[64px]' : 'w-[260px]'
      )}
    >
      <SidebarNavContent
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
    </aside>
  );
}
