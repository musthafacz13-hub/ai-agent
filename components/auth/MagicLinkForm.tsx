'use client';

import { FormEvent, useEffect, useId, useState } from 'react';
import { AlertTriangle, ArrowRight, Loader2, Mail, MailCheck, RotateCcw } from 'lucide-react';
import { sendMagicLink } from '@/lib/supabase/auth';
import { validateEmailAddress } from '@/lib/supabase/auth-helpers';

const RESEND_COOLDOWN_SECONDS = 60;

interface MagicLinkFormProps {
  mode?: 'sign-in' | 'link-anonymous';
  anonymousConversationCount?: number;
  onSent?: (email: string) => void;
}

type FormStep = 'input' | 'conflict' | 'sent';

export function MagicLinkForm({
  mode = 'sign-in',
  anonymousConversationCount = 0,
  onSent,
}: MagicLinkFormProps) {
  const emailInputId = useId();
  const errorMessageId = useId();

  const [email, setEmail] = useState('');
  const [step, setStep] = useState<FormStep>('input');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sentEmail, setSentEmail] = useState('');
  const [sentMode, setSentMode] = useState<'sign_in' | 'link_anonymous'>('sign_in');
  const [conflictEmail, setConflictEmail] = useState('');
  const [conflictMessage, setConflictMessage] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const submitEmail = async (targetEmail: string, forceSwitchAccount: boolean) => {
    const check = validateEmailAddress(targetEmail);
    if (!check.valid) {
      setErrorMessage(check.error ?? 'Enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await sendMagicLink(check.email, {
        nextPath: '/',
        forceSwitchAccount,
      });

      if (result.status === 'sent') {
        setSentEmail(result.email);
        setSentMode(result.mode);
        setStep('sent');
        setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
        onSent?.(result.email);
        return;
      }

      if (result.status === 'conflict_existing_account') {
        setConflictEmail(result.email);
        setConflictMessage(result.message);
        setStep('conflict');
        return;
      }

      setErrorMessage(result.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    await submitEmail(email, false);
  };

  const handleResend = async () => {
    if (submitting || cooldownSeconds > 0 || !sentEmail) return;
    await submitEmail(sentEmail, sentMode === 'sign_in' && mode === 'link-anonymous');
  };

  const handleConfirmSwitchAccount = async () => {
    if (submitting || !conflictEmail) return;
    await submitEmail(conflictEmail, true);
  };

  const handleResetToInput = () => {
    setStep('input');
    setErrorMessage(null);
    setConflictEmail('');
    setConflictMessage('');
  };

  if (step === 'conflict') {
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-warning)]/30 bg-[var(--status-warning-bg)] p-4 text-left"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              size={17}
              className="mt-0.5 shrink-0 text-[var(--status-warning)]"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <h3 className="text-sm font-medium text-[var(--text-primary)]">
                Existing account found
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {conflictMessage}
              </p>
              {anonymousConversationCount > 0 && (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  This browser currently holds{' '}
                  <span className="font-medium text-[var(--text-primary)]">
                    {anonymousConversationCount}
                  </span>{' '}
                  anonymous{' '}
                  {anonymousConversationCount === 1 ? 'conversation' : 'conversations'} that
                  cannot be merged into an existing account automatically.
                </p>
              )}
            </div>
          </div>
        </div>

        {errorMessage && (
          <p role="alert" className="text-xs text-[var(--status-danger)]">
            {errorMessage}
          </p>
        )}

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleConfirmSwitchAccount()}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Sending Magic Link…</span>
              </>
            ) : (
              <>
                <span>Continue &amp; switch to {conflictEmail}</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={handleResetToInput}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-50"
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  if (step === 'sent') {
    return (
      <div className="space-y-5">
        <div className="rounded-xl border border-[var(--status-success)]/25 bg-[var(--status-success-bg)] p-4">
          <div className="flex items-start gap-3">
            <MailCheck
              size={18}
              className="mt-0.5 shrink-0 text-[var(--status-success)]"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <h3 className="text-sm font-medium text-[var(--text-primary)]">
                Check your inbox
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {sentMode === 'link_anonymous' ? (
                  <>
                    We sent a verification Magic Link to{' '}
                    <span className="font-medium break-all text-[var(--text-primary)]">
                      {sentEmail}
                    </span>{' '}
                    to attach your email while preserving your current workspace.
                  </>
                ) : (
                  <>
                    We sent a one-time Magic Link to{' '}
                    <span className="font-medium break-all text-[var(--text-primary)]">
                      {sentEmail}
                    </span>
                    .
                  </>
                )}
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Open the link in this browser to complete sign-in. Each link expires
                automatically and works once.
              </p>
            </div>
          </div>
        </div>

        {errorMessage && (
          <p role="alert" className="text-xs text-[var(--status-danger)]">
            {errorMessage}
          </p>
        )}

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            disabled={submitting || cooldownSeconds > 0}
            onClick={() => void handleResend()}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {submitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Sending…</span>
              </>
            ) : cooldownSeconds > 0 ? (
              <span>Resend link in {cooldownSeconds}s</span>
            ) : (
              <>
                <RotateCcw size={14} />
                <span>Resend Magic Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={handleResetToInput}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[10px] border border-transparent px-4 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
      <div>
        <label
          htmlFor={emailInputId}
          className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
        >
          Email address
        </label>
        <div className="relative">
          <Mail
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-tertiary)]"
            aria-hidden="true"
          />
          <input
            id={emailInputId}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            disabled={submitting}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="you@example.com"
            aria-invalid={errorMessage ? 'true' : 'false'}
            aria-describedby={errorMessage ? errorMessageId : undefined}
            className="min-h-[48px] w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] py-2.5 pr-3.5 pl-10 text-base text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-60 sm:text-sm"
          />
        </div>

        {errorMessage && (
          <p
            id={errorMessageId}
            role="alert"
            className="mt-2 text-xs leading-relaxed text-[var(--status-danger)]"
          >
            {errorMessage}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            <span>Sending Magic Link…</span>
          </>
        ) : (
          <>
            <span>
              {mode === 'link-anonymous' ? 'Send verification Magic Link' : 'Send Magic Link'}
            </span>
            <ArrowRight size={15} />
          </>
        )}
      </button>
    </form>
  );
}
