'use client';

import React from 'react';
import { Palette, Settings } from 'lucide-react';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';
import { ScreenId } from '@/lib/types';
import { cn } from '@/lib/utils';

interface SettingsLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

const SETTINGS_NAV: {
  id: ScreenId;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}[] = [
  { id: 'settings-general', label: 'General', icon: Settings },
  { id: 'settings-appearance', label: 'Appearance', icon: Palette },
];

export function SettingsLayout({ title, description, children }: SettingsLayoutProps) {
  const { activeScreen, navigate } = useAppState();

  return (
    <ResponsiveContainer size="wide" className="py-6 sm:py-9">
      <div className="mb-5 sm:mb-6">
        <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
          {title}
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{description}</p>
      </div>

      <div className="flex flex-col gap-5 lg:flex-row lg:gap-8">
        <nav
          aria-label="Settings sections"
          className="flex gap-1.5 overflow-x-auto pb-1 lg:w-52 lg:shrink-0 lg:flex-col lg:pb-0"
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
                  'flex min-h-[42px] shrink-0 items-center gap-2.5 rounded-[9px] px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap',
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

        <div className="min-w-0 flex-1 space-y-5">{children}</div>
      </div>
    </ResponsiveContainer>
  );
}
