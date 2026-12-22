'use client';

import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

/**
 * Returns false during SSR and the initial client hydration pass, then true
 * once hydration completes. Uses module-scoped callbacks so React never
 * resubscribes or triggers hydration mismatches.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated
  );
}

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribeSystemTheme(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const media = window.matchMedia(DARK_QUERY);
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', onStoreChange);
    return () => media.removeEventListener('change', onStoreChange);
  }
  // Fallback for older Safari / WebKit versions
  media.addListener(onStoreChange);
  return () => media.removeListener(onStoreChange);
}

function getSystemThemeSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(DARK_QUERY).matches;
}

function getServerSystemThemeSnapshot(): boolean {
  return false;
}

/**
 * Subscribes safely to OS color scheme changes with stable module-level
 * callbacks and deterministic false snapshot during SSR/hydration.
 */
export function useSystemPrefersDark(): boolean {
  return useSyncExternalStore(
    subscribeSystemTheme,
    getSystemThemeSnapshot,
    getServerSystemThemeSnapshot
  );
}
