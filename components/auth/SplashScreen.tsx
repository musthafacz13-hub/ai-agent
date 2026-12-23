'use client';

import { AlertCircle, ArrowRight, RotateCcw } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAppState } from '@/context/AppStateContext';

export function SplashScreen() {
  const { authStatus, authError, retryAuth, settings, proceedToSignIn } = useAppState();

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      <div className="flex min-h-dvh w-full flex-col items-center justify-center bg-[var(--bg-main)] px-5 py-10 text-[var(--text-primary)]">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="flex w-full max-w-sm flex-col items-center text-center"
        >
          <BrandLogo size="lg" showWordmark />

          <p className="mt-3 text-xs tracking-wide text-[var(--text-secondary)]">
            Personal AI workspace
          </p>

          {authStatus === 'initializing' && (
            <p
              role="status"
              aria-live="polite"
              className="mt-8 text-xs text-[var(--text-tertiary)]"
            >
              Restoring session…
            </p>
          )}

          {authStatus === 'error' && (
            <div
              role="alert"
              className="mt-7 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-left shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  size={17}
                  className="mt-0.5 shrink-0 text-[var(--status-danger)]"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-medium text-[var(--text-primary)]">
                    Unable to restore session
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {authError || 'Could not reach authentication services.'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void retryAuth()}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <RotateCcw size={14} />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  onClick={proceedToSignIn}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                >
                  <span>Sign in</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          )}

          {authStatus === 'unconfigured' && (
            <div
              role="alert"
              className="mt-7 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-left shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  size={17}
                  className="mt-0.5 shrink-0 text-[var(--status-warning)]"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-medium text-[var(--text-primary)]">
                    Authentication setup required
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {authError ||
                      'Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to enable Magic Link sign-in.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void retryAuth()}
                className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
              >
                <RotateCcw size={14} />
                <span>Check again</span>
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </MotionConfig>
  );
}
