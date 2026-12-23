'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, RotateCcw } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { completeMagicLinkCallback, CallbackCompletionResult } from '@/lib/supabase/auth';
import { AuthCallbackErrorReason } from '@/lib/supabase/auth-helpers';

const ERROR_HEADINGS: Record<AuthCallbackErrorReason, string> = {
  expired: 'Magic Link expired',
  used_or_invalid: 'Link invalid or already used',
  pkce_mismatch: 'Open link in the same browser',
  access_denied: 'Sign-in cancelled',
  unconfigured: 'Authentication not configured',
  network: 'Connection problem',
  unknown: 'Unable to complete sign-in',
};

function AuthCallbackContent() {
  const router = useRouter();
  const [state, setState] = useState<
    | { status: 'verifying' }
    | { status: 'authenticated'; nextPath: string }
    | { status: 'error'; reason: AuthCallbackErrorReason; message: string }
  >({ status: 'verifying' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const href = window.location.href;

    void completeMagicLinkCallback(href).then((result: CallbackCompletionResult) => {
      if (!active) return;

      if (result.status === 'authenticated') {
        setState({ status: 'authenticated', nextPath: result.nextPath });
        router.replace(result.nextPath);
        return;
      }

      setState({
        status: 'error',
        reason: result.reason,
        message: result.message,
      });
    });

    return () => {
      active = false;
    };
  }, [router, attempt]);

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center bg-[var(--bg-main)] px-4 py-10 text-[var(--text-primary)]">
      <div className="w-full max-w-[420px]">
        <div className="mb-7 flex justify-center">
          <BrandLogo size="lg" showWordmark />
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center shadow-[var(--shadow-sm)] sm:p-7">
          {state.status === 'verifying' && (
            <div role="status" aria-live="polite" className="space-y-3 py-2">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--accent)]">
                <Loader2 size={20} className="animate-spin" />
              </div>
              <h1 className="font-serif-editorial text-xl font-medium text-[var(--text-primary)]">
                Completing sign-in
              </h1>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Verifying your Magic Link with Supabase…
              </p>
            </div>
          )}

          {state.status === 'authenticated' && (
            <div role="status" aria-live="polite" className="space-y-3 py-2">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--status-success-bg)] text-[var(--status-success)]">
                <CheckCircle2 size={20} />
              </div>
              <h1 className="font-serif-editorial text-xl font-medium text-[var(--text-primary)]">
                Signed in
              </h1>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Opening your Alder workspace…
              </p>
              <button
                type="button"
                onClick={() => router.replace(state.nextPath)}
                className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Continue to workspace</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}

          {state.status === 'error' && (
            <div role="alert" className="space-y-4 text-left">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0 text-[var(--status-danger)]"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h1 className="text-base font-semibold text-[var(--text-primary)]">
                    {ERROR_HEADINGS[state.reason]}
                  </h1>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {state.message}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                {state.reason === 'network' && (
                  <button
                    type="button"
                    onClick={() => {
                      setState({ status: 'verifying' });
                      setAttempt((prev) => prev + 1);
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                  >
                    <RotateCcw size={14} />
                    <span>Try again</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    router.replace(`/?auth_error=${encodeURIComponent(state.reason)}`)
                  }
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2.5 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <span>Request a new Magic Link</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <ThemeProvider>
      <AuthCallbackContent />
    </ThemeProvider>
  );
}
