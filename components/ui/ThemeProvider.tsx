'use client';

import React from 'react';
import { AppStateProvider, useAppState } from '@/context/AppStateContext';

function FontScaleSync({ children }: { children: React.ReactNode }) {
  const { settings } = useAppState();

  const scaleClass =
    settings.fontScale === 'compact'
      ? 'text-[14px]'
      : settings.fontScale === 'comfortable'
        ? 'text-[16px]'
        : 'text-[15px]';

  return <div className={`${scaleClass} min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]`}>{children}</div>;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <AppStateProvider>
      <FontScaleSync>{children}</FontScaleSync>
    </AppStateProvider>
  );
}
