'use client';

import {
  ChevronUp,
  Cpu,
  HelpCircle,
  Moon,
  Settings,
  Sliders,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { Dropdown } from '@/components/ui/Dropdown';
import { useAppState } from '@/context/AppStateContext';
import { cn } from '@/lib/utils';

interface ProfileMenuProps {
  collapsed?: boolean;
}

export function ProfileMenu({ collapsed = false }: ProfileMenuProps) {
  const { navigate, resolvedTheme, updateSettings } = useAppState();

  return (
    <Dropdown
      direction="up"
      align="left"
      className="w-full"
      menuClassName="w-[240px]"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-label="Open workspace menu"
          className={cn(
            'flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
            collapsed && 'justify-center px-0'
          )}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
            <User size={14} />
          </span>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                  Workspace
                </p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  Local session
                </p>
              </div>
              <ChevronUp
                size={14}
                className={cn(
                  'shrink-0 text-[var(--text-secondary)] transition-transform',
                  open && 'rotate-180'
                )}
              />
            </>
          )}
        </button>
      )}
    >
      {(close) => (
        <div className="space-y-0.5 text-xs">
          <div className="border-b border-[var(--border-subtle)] px-2.5 py-2">
            <p className="font-medium text-[var(--text-primary)]">Personal Workspace</p>
            <p className="truncate text-[11px] text-[var(--text-secondary)]">
              No account connected
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              navigate('settings-general');
              close();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Settings size={14} className="text-[var(--text-secondary)]" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigate('models');
              close();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Cpu size={14} className="text-[var(--text-secondary)]" />
            <span>Models</span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigate('preferences');
              close();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Sliders size={14} className="text-[var(--text-secondary)]" />
            <span>Assistant preferences</span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigate('instructions');
              close();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Sparkles size={14} className="text-[var(--text-secondary)]" />
            <span>Custom instructions</span>
          </button>

          <button
            type="button"
            onClick={() => {
              updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' });
              close();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            {resolvedTheme === 'dark' ? (
              <Sun size={14} className="text-[var(--text-secondary)]" />
            ) : (
              <Moon size={14} className="text-[var(--text-secondary)]" />
            )}
            <span>{resolvedTheme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigate('help');
              close();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <HelpCircle size={14} className="text-[var(--text-secondary)]" />
            <span>Help &amp; support</span>
          </button>
        </div>
      )}
    </Dropdown>
  );
}
