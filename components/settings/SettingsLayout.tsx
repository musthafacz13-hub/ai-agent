'use client';

import React from 'react';
import { Bell, HelpCircle, Palette, Settings, Shield, User } from 'lucide-react';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';
import { ScreenId } from '@/lib/types';
import { cn } from '@/lib/utils';

interface SettingsLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

const SETTINGS_NAV: { id: ScreenId; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'settings-general', label: 'General', icon: Settings },
  { id: 'settings-appearance', label: 'Appearance', icon: Palette },
  { id: 'settings-notifications', label: 'Notifications', icon: Bell },
  { id: 'settings-privacy', label: 'Privacy & Security', icon: Shield },
  { id: 'settings-account', label: 'Account', icon: User },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
];

export function SettingsLayout({ title, description, children }: SettingsLayoutProps) {
  const { activeScreen, navigate } = useAppState();

  return (
    <ResponsiveContainer size="wide" className="py-8 sm:py-10">
      <div className="mb-6">
        <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
          {title}
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{description}</p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        {/* Settings sub-navigation */}
        <nav
          aria-label="Settings sections"
          className="flex gap-1 overflow-x-auto pb-1 lg:w-56 lg:shrink-0 lg:flex-col lg:pb-0"
        >
          {SETTINGS_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={cn(
                  'flex items-center gap-2.5 rounded-[9px] px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                  active
                    ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                )}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Main Settings Panel */}
        <div className="min-w-0 flex-1 space-y-5">{children}</div>
      </div>
    </ResponsiveContainer>
  );
}
