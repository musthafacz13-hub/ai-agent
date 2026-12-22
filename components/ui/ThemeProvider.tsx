'use client';

import React from 'react';
import { AppStateProvider } from '@/context/AppStateContext';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <AppStateProvider>{children}</AppStateProvider>;
}
