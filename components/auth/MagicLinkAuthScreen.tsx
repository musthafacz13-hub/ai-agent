'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Moon, Sun, X } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import { MagicLinkForm } from '@/components/auth/MagicLinkForm';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAppState } from '@/context/AppStateContext';
import { getCallbackNoticeFromQueryParam } from '@/lib/supabase/auth-helpers';

export function MagicLinkAuthScreen() {
  const {
    authStatus,
    resolvedTheme,
    settings,
    updateSettings,
    authNotice,
    clearAuthNotice,
    authError,
  } = useAppState();
  const [routeNotice, setRouteNotice] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const url = new URL(window.location.href);
        const mapped = getCallbackNoticeFromQueryParam(url.searchParams.get('auth_error'));
        if (mapped) {
          setRouteNotice(mapped);
          url.searchParams.delete('auth_error');
          window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
        }
      } catch {
        // Ignore URL parsing errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const noticeText = routeNotice || authNotice || authError;

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      <div className="flex min-h-dvh w-full flex-col justify-between bg-[var(--bg-main)] px-4 py-5 text-[var(--text-primary)] sm:px-6 sm:py-8">
        {/* Top bar */}
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft size={15} />
              <span>Home</span>
            </Link>
            <span className="h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
            <Link href="/" aria-label="Alder home" className="py-1">
              <BrandLogo size="md" showWordmark />
            </Link>
          </div>

          <button
            type="button"
            onClick={() =>
              updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })
            }
            aria-label={
              resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            title="Toggle theme"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>

        {/* Centered Magic Link Card */}
        <main className="my-auto flex w-full flex-col items-center py-8">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[440px]"
          >
            {noticeText && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-[var(--status-warning)]/30 bg-[var(--status-warning-bg)] p-3.5 text-left"
              >
                <AlertCircle
                  size={16}
                  className="mt-0.5 shrink-0 text-[var(--status-warning)]"
                />
                <p className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--text-primary)]">
                  {noticeText}
                </p>
                {authStatus !== 'unconfigured' && (
                  <button
                    type="button"
                    onClick={() => {
                      setRouteNotice(null);
                      clearAuthNotice();
                    }}
                    aria-label="Dismiss notice"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8">
              <div className="mb-6">
                <h1 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-[28px]">
                  Sign in to Alder
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  Enter your email to receive a one-time Magic Link. No password required.
                </p>
              </div>

              <MagicLinkForm mode="sign-in" />
            </div>
          </motion.div>
        </main>

        {/* Quiet Footer */}
        <footer className="mx-auto w-full max-w-5xl text-center">
          <p className="text-xs text-[var(--text-tertiary)]">
            Your conversations and settings remain scoped to your verified account.
          </p>
        </footer>
      </div>
    </MotionConfig>
  );
}
