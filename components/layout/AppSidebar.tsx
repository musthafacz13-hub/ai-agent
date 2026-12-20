'use client';

import React from 'react';
import {
  Archive,
  Brain,
  Clock,
  Cpu,
  FolderKanban,
  Layers,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  SquarePen,
  Wrench,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { useAppState } from '@/context/AppStateContext';
import { ScreenId } from '@/lib/types';
import { cn } from '@/lib/utils';

interface NavContentProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobile?: boolean;
}

export function SidebarNavContent({
  collapsed = false,
  onToggleCollapse,
  isMobile = false,
}: NavContentProps) {
  const {
    activeScreen,
    navigate,
    conversations,
    startNewChat,
    settings,
  } = useAppState();

  const compact = settings.compactSidebar;

  const navItemClass = (screens: ScreenId[]) =>
    cn(
      'flex w-full items-center gap-2.5 rounded-[9px] text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
      compact ? 'px-2.5 py-1.5' : 'px-2.5 py-2',
      collapsed && 'justify-center px-0',
      screens.includes(activeScreen)
        ? 'bg-[var(--bg-hover)] font-medium text-[var(--text-primary)]'
        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
    );

  return (
    <div className="flex h-full flex-col bg-[var(--bg-muted)]">
      {/* Top Identity & Collapse */}
      <div
        className={cn(
          'flex items-center justify-between px-3 pt-3.5 pb-2',
          collapsed && 'flex-col gap-2 px-2'
        )}
      >
        <button
          type="button"
          onClick={() => navigate('home')}
          className="rounded-lg p-1 text-left transition-colors hover:bg-[var(--bg-hover)]"
          title="Assistant home"
        >
          <BrandLogo size="sm" showWordmark={!collapsed} />
        </button>

        {!isMobile && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        )}
      </div>

      {/* Primary Actions */}
      <div className="space-y-1 px-2.5 pt-1">
        <button
          type="button"
          onClick={() => startNewChat()}
          title="New chat"
          className={cn(
            'flex w-full items-center gap-2.5 rounded-[9px] text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]',
            compact ? 'px-2.5 py-1.5' : 'px-2.5 py-2',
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
            <span className="flex flex-1 items-center justify-between truncate">
              <span>Search</span>
              <kbd className="font-mono-code text-[10px] text-[var(--text-tertiary)]">⌘K</kbd>
            </span>
          )}
        </button>
      </div>

      {/* Scrollable Workspace Navigation */}
      <div className="mt-3 flex-1 overflow-y-auto px-2.5 pb-3">
        <nav aria-label="Workspace sections" className="space-y-0.5">
          <button
            type="button"
            onClick={() => navigate('chat')}
            title="Chat view"
            className={navItemClass(['chat'])}
          >
            <MessageSquare size={16} className="shrink-0" />
            {!collapsed && <span className="truncate">Chats</span>}
          </button>

          <button
            type="button"
            onClick={() => navigate('projects')}
            title="Projects"
            className={navItemClass(['projects', 'project-detail'])}
          >
            <FolderKanban size={16} className="shrink-0" />
            {!collapsed && <span className="truncate">Projects</span>}
          </button>

          <button
            type="button"
            onClick={() => navigate('artifacts')}
            title="Artifacts"
            className={navItemClass(['artifacts', 'artifact-viewer'])}
          >
            <Layers size={16} className="shrink-0" />
            {!collapsed && <span className="truncate">Artifacts</span>}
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

          <button
            type="button"
            onClick={() => navigate('archived')}
            title="Archived conversations"
            className={navItemClass(['archived'])}
          >
            <Archive size={16} className="shrink-0" />
            {!collapsed && <span className="truncate">Archived</span>}
          </button>
        </nav>

        {/* Assistant Controls */}
        {!collapsed && (
          <div className="mt-5">
            <p className="px-2.5 pb-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
              Assistant
            </p>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => navigate('models')}
                className={navItemClass(['models'])}
              >
                <Cpu size={15} className="shrink-0" />
                <span className="truncate">Models</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('preferences')}
                className={navItemClass(['preferences', 'instructions'])}
              >
                <Sliders size={15} className="shrink-0" />
                <span className="truncate">Preferences</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('memory')}
                className={navItemClass(['memory'])}
              >
                <Brain size={15} className="shrink-0" />
                <span className="truncate">Memory</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('tools')}
                className={navItemClass(['tools'])}
              >
                <Wrench size={15} className="shrink-0" />
                <span className="truncate">Connected tools</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('tool-permissions')}
                className={navItemClass(['tool-permissions'])}
              >
                <ShieldCheck size={15} className="shrink-0" />
                <span className="truncate">Tool permissions</span>
              </button>
            </div>
          </div>
        )}

        {/* Recents Empty State */}
        {!collapsed && (
          <div className="mt-5">
            <div className="flex items-center justify-between px-2.5 pb-1.5">
              <span className="text-[11px] font-medium text-[var(--text-secondary)]">Recents</span>
            </div>
            {conversations.length === 0 && (
              <p className="px-2.5 py-1.5 text-xs text-[var(--text-tertiary)]">
                No conversations yet.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Bottom Settings & Workspace Menu */}
      <div className="border-t border-[var(--border-subtle)] p-2.5 space-y-1">
        <button
          type="button"
          onClick={() => navigate('settings-general')}
          title="Settings"
          className={navItemClass([
            'settings-general',
            'settings-appearance',
            'settings-notifications',
            'settings-privacy',
            'settings-account',
            'help',
          ])}
        >
          <Settings size={16} className="shrink-0" />
          {!collapsed && <span className="truncate">Settings</span>}
        </button>

        <ProfileMenu collapsed={collapsed} />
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
        'hidden md:block shrink-0 border-r border-[var(--border-subtle)] transition-[width] duration-200 ease-out h-screen sticky top-0',
        sidebarCollapsed ? 'w-[64px]' : 'w-[264px]'
      )}
    >
      <SidebarNavContent
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
    </aside>
  );
}
