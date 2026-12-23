'use client';

import { useState } from 'react';
import { Laptop, LogOut, Mail, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { MagicLinkForm } from '@/components/auth/MagicLinkForm';
import { SettingsLayout } from '@/components/settings/SettingsLayout';
import { Modal } from '@/components/ui/Modal';
import { SettingsToggle } from '@/components/ui/SettingsToggle';
import { useAppState } from '@/context/AppStateContext';
import { SUPPORTED_LANGUAGES } from '@/lib/config';
import { FontScale, SupportedLanguage, ThemeMode } from '@/lib/types';
import { cn } from '@/lib/utils';

/* ---------------- General Settings ---------------- */

export function GeneralSettingsScreen() {
  const {
    settings,
    updateSettings,
    conversations,
    clearAllConversations,
    resetPreferences,
    authStatus,
    authEmail,
    isAnonymousUser,
    authError,
    retryAuth,
    signOut,
    pushToast,
  } = useAppState();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [linkEmailOpen, setLinkEmailOpen] = useState(false);
  const [confirmAnonSignOutOpen, setConfirmAnonSignOutOpen] = useState(false);

  const handleSignOutClick = () => {
    if (isAnonymousUser && conversations.length > 0) {
      setConfirmAnonSignOutOpen(true);
      return;
    }
    void signOut();
  };

  return (
    <SettingsLayout
      title="General settings"
      description="Composer behavior, assistant language preference, and synced account data."
    >
      <div className="space-y-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <div>
          <label
            htmlFor="setting-language"
            className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
          >
            Response language preference
          </label>
          <select
            id="setting-language"
            value={settings.language}
            onChange={(e) => {
              const nextLang = e.target.value as SupportedLanguage;
              updateSettings({ language: nextLang });
              pushToast({ title: `Language set to ${nextLang}` });
            }}
            className="min-h-[42px] w-full max-w-xs rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            Passed to the assistant as a system language instruction for replies.
          </p>
        </div>
      </div>

      <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-1 sm:px-5">
        <SettingsToggle
          id="gen-enter-send"
          label="Enter to send messages"
          description="Submit messages with Enter; press Shift+Enter for a newline."
          checked={settings.enterToSend}
          onChange={(val) => updateSettings({ enterToSend: val })}
        />
      </div>

      <div className="space-y-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Account &amp; session
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {authStatus === 'authenticated'
              ? isAnonymousUser
                ? `Active legacy anonymous session (${conversations.length} ${conversations.length === 1 ? 'conversation' : 'conversations'}). Link an email address to keep permanent access to your existing conversations and settings.`
                : `Signed in as ${authEmail ?? 'verified account'} · Synced to Supabase (${conversations.length} ${conversations.length === 1 ? 'conversation' : 'conversations'}).`
              : authStatus === 'initializing'
                ? 'Restoring your Supabase session...'
                : authError || 'Authentication is unavailable.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {authStatus === 'authenticated' && isAnonymousUser && (
            <button
              type="button"
              onClick={() => setLinkEmailOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <Mail size={14} />
              <span>Link email via Magic Link</span>
            </button>
          )}

          {authStatus === 'authenticated' && (
            <button
              type="button"
              onClick={handleSignOutClick}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              <LogOut size={14} />
              <span>Sign out</span>
            </button>
          )}

          {authStatus === 'error' && (
            <button
              type="button"
              onClick={() => void retryAuth()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              <RotateCcw size={14} />
              <span>Retry connection</span>
            </button>
          )}

          <button
            type="button"
            disabled={conversations.length === 0}
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-danger)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 size={14} />
            <span>Clear conversations</span>
          </button>

          <button
            type="button"
            onClick={() => resetPreferences()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
          >
            <RotateCcw size={14} />
            <span>Reset preferences</span>
          </button>
        </div>
      </div>

      <Modal
        open={linkEmailOpen}
        onClose={() => setLinkEmailOpen(false)}
        title="Link your email address"
        description="Preserves your existing conversations and settings under one permanent account."
        maxWidthClass="max-w-md"
      >
        <MagicLinkForm
          mode="link-anonymous"
          anonymousConversationCount={conversations.length}
        />
      </Modal>

      <Modal
        open={confirmAnonSignOutOpen}
        onClose={() => setConfirmAnonSignOutOpen(false)}
        title="Sign out of anonymous session?"
        description="Your current anonymous workspace has not been linked to an email address yet."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setConfirmAnonSignOutOpen(false);
                setLinkEmailOpen(true);
              }}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
            >
              Link email instead
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmAnonSignOutOpen(false);
                void signOut();
              }}
              className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Sign out anyway
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--text-secondary)]">
          If you sign out before linking an email, you will lose access to your{' '}
          {conversations.length}{' '}
          {conversations.length === 1 ? 'conversation' : 'conversations'} stored under this
          anonymous session.
        </p>
      </Modal>

      <Modal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Clear all conversations?"
        description="This permanently deletes every saved conversation for this account."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(false)}
              className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                clearAllConversations();
                setConfirmClearOpen(false);
              }}
              className="rounded-lg bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              Clear all
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--text-secondary)]">
          {conversations.length}{' '}
          {conversations.length === 1 ? 'conversation' : 'conversations'} will be deleted
          immediately. This action cannot be undone.
        </p>
      </Modal>
    </SettingsLayout>
  );
}

/* ---------------- Appearance Settings ---------------- */

export function AppearanceSettingsScreen() {
  const { settings, updateSettings, pushToast } = useAppState();

  const themes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: 'light', label: 'Warm Light', icon: Sun },
    { id: 'dark', label: 'Charcoal Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Laptop },
  ];

  const scales: { id: FontScale; label: string; sample: string }[] = [
    { id: 'compact', label: 'Compact', sample: '14px' },
    { id: 'default', label: 'Default', sample: '15px' },
    { id: 'comfortable', label: 'Comfortable', sample: '16px' },
  ];

  return (
    <SettingsLayout
      title="Appearance"
      description="Customize color theme, reading scale, and motion preferences."
    >
      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Color theme</h3>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Warm off-white daylight or low-glare charcoal dark palette.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {themes.map((t) => {
            const Icon = t.icon;
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  updateSettings({ theme: t.id });
                  pushToast({ title: `Theme switched to ${t.label}` });
                }}
                className={cn(
                  'flex min-h-[44px] items-center gap-2.5 rounded-[10px] border px-3.5 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                )}
              >
                <Icon size={16} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Font size</h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Adjust base reading scale across conversations.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1">
            {scales.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => updateSettings({ fontScale: s.id })}
                className={cn(
                  'min-h-[38px] rounded-[7px] px-2.5 py-1.5 text-xs font-medium transition-colors text-center',
                  settings.fontScale === s.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                <span className="block sm:inline">{s.label}</span>{' '}
                <span className="text-[11px] text-[var(--text-secondary)]">({s.sample})</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-1 sm:px-5">
        <SettingsToggle
          id="app-reduce-motion"
          label="Reduce motion"
          description="Minimize transitions and animations across the interface."
          checked={settings.reduceMotion}
          onChange={(val) => updateSettings({ reduceMotion: val })}
        />
      </div>
    </SettingsLayout>
  );
}
