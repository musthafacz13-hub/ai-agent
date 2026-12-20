'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ChevronDown, Download, Laptop, Moon, RotateCcw, Sun, User } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { SettingsLayout } from '@/components/settings/SettingsLayout';
import { SettingsToggle } from '@/components/ui/SettingsToggle';
import { TextField } from '@/components/ui/TextField';
import { useAppState } from '@/context/AppStateContext';
import { FontScale, ThemeMode } from '@/lib/types';
import { cn } from '@/lib/utils';

/* ---------------- General Settings ---------------- */

export function GeneralSettingsScreen() {
  const { settings, updateSettings, pushToast } = useAppState();

  return (
    <SettingsLayout
      title="General settings"
      description="Language, composer shortcuts, and everyday workspace behavior."
    >
      <div className="space-y-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="setting-language"
              className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
            >
              Interface language
            </label>
            <select
              id="setting-language"
              value={settings.language}
              onChange={(e) => {
                updateSettings({ language: e.target.value });
                pushToast({ title: `Language set to ${e.target.value}` });
              }}
              className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option>English (US)</option>
              <option>English (UK)</option>
              <option>French</option>
              <option>German</option>
              <option>Japanese</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="setting-timezone"
              className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
            >
              Display timezone
            </label>
            <select
              id="setting-timezone"
              value={settings.timezone}
              onChange={(e) => {
                updateSettings({ timezone: e.target.value });
                pushToast({ title: 'Timezone updated' });
              }}
              className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option>America/Los_Angeles (PST)</option>
              <option>America/New_York (EST)</option>
              <option>Europe/London (GMT)</option>
              <option>Asia/Tokyo (JST)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-1">
        <SettingsToggle
          id="gen-enter-send"
          label="Enter to send messages"
          description="Submit messages with Enter; press Shift+Enter for a newline."
          checked={settings.enterToSend}
          onChange={(val) => updateSettings({ enterToSend: val })}
        />
        <SettingsToggle
          id="gen-timestamps"
          label="Show message timestamps"
          description="Display compact time indicators beside messages in conversations."
          checked={settings.showTimestamps}
          onChange={(val) => updateSettings({ showTimestamps: val })}
        />
        <SettingsToggle
          id="gen-sounds"
          label="Subtle sound effects"
          description="Toggle UI audio feedback preference for completed actions."
          checked={settings.soundEffects}
          onChange={(val) => updateSettings({ soundEffects: val })}
        />
      </div>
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
      description="Customize surface palette, reading scale, sidebar density, and motion."
    >
      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Color theme</h3>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Warm off-white editorial daylight or low-glare charcoal dark palette.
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
                  'flex items-center gap-2.5 rounded-[10px] border px-3.5 py-3 text-sm font-medium transition-colors',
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

      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Typography scale</h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Adjust base reading size across threads and workspaces.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1">
            {scales.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => updateSettings({ fontScale: s.id })}
                className={cn(
                  'rounded-[7px] px-3 py-1.5 text-xs font-medium transition-colors',
                  settings.fontScale === s.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {s.label} ({s.sample})
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-1">
        <SettingsToggle
          id="app-compact-sidebar"
          label="Sidebar compact mode"
          description="Reduce vertical row padding in the navigation sidebar."
          checked={settings.compactSidebar}
          onChange={(val) => updateSettings({ compactSidebar: val })}
        />
        <SettingsToggle
          id="app-reduce-motion"
          label="Reduce motion"
          description="Minimize transitions and entrance animations across all screens."
          checked={settings.reduceMotion}
          onChange={(val) => updateSettings({ reduceMotion: val })}
        />
      </div>
    </SettingsLayout>
  );
}

/* ---------------- Notification Settings ---------------- */

export function NotificationSettingsScreen() {
  const { settings, updateSettings } = useAppState();

  return (
    <SettingsLayout
      title="Notifications"
      description="Control desktop alert preferences, summaries, and quiet hours."
    >
      <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-1">
        <SettingsToggle
          id="notif-desktop"
          label="Desktop notifications"
          description="Notify when long tasks finish while the workspace is in the background."
          checked={settings.desktopNotifications}
          onChange={(val) => updateSettings({ desktopNotifications: val })}
        />
        <SettingsToggle
          id="notif-digest"
          label="Weekly workspace digest"
          description="Email summary preference (requires backend mail integration)."
          checked={settings.digestEmails}
          onChange={(val) => updateSettings({ digestEmails: val })}
        />
        <SettingsToggle
          id="notif-quiet"
          label="Quiet hours schedule"
          description="Suppress alert chimes and banners during evening focus hours."
          checked={settings.quietHoursEnabled}
          onChange={(val) => updateSettings({ quietHoursEnabled: val })}
        />
      </div>

      {settings.quietHoursEnabled && (
        <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <label
            htmlFor="quiet-range"
            className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
          >
            Quiet hours window
          </label>
          <select
            id="quiet-range"
            value={settings.quietHoursRange}
            onChange={(e) => updateSettings({ quietHoursRange: e.target.value })}
            className="w-full max-w-xs rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option>22:00 – 07:30</option>
            <option>21:00 – 08:00</option>
            <option>23:00 – 06:30</option>
          </select>
        </div>
      )}
    </SettingsLayout>
  );
}

/* ---------------- Privacy & Security Settings ---------------- */

export function PrivacySettingsScreen() {
  const { settings, updateSettings, resetLocalPreferences, pushToast } = useAppState();
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExportLocal = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'alder-preferences.json';
    link.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Preferences exported as JSON', variant: 'success' });
  };

  return (
    <SettingsLayout
      title="Privacy & security"
      description="Manage retention preferences and local browser storage."
    >
      <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-1">
        <SettingsToggle
          id="priv-history"
          label="Save conversation history"
          description="Retain conversations once a persistence backend is connected."
          checked={settings.saveHistory}
          onChange={(val) => updateSettings({ saveHistory: val })}
        />
        <SettingsToggle
          id="priv-memory"
          label="Memory suggestions"
          description="Allow suggesting reusable preferences from conversations."
          checked={settings.memorySuggestions}
          onChange={(val) => updateSettings({ memorySuggestions: val })}
        />
      </div>

      <div className="space-y-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Local browser data</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            No server database is connected. UI preferences are stored locally in browser storage.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportLocal}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Download size={14} />
            <span>Export preferences JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-danger)] hover:opacity-90"
          >
            <RotateCcw size={14} />
            <span>Reset local preferences</span>
          </button>
        </div>
      </div>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset all local preferences?"
        description="Theme, font scale, custom instructions, and switches will return to defaults."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetLocalPreferences();
                setConfirmReset(false);
              }}
              className="rounded-lg bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white"
            >
              Reset preferences
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--text-secondary)]">
          This clears your saved browser preferences immediately.
        </p>
      </Modal>
    </SettingsLayout>
  );
}

/* ---------------- Account Settings ---------------- */

export function AccountSettingsScreen() {
  return (
    <SettingsLayout
      title="Account"
      description="Account status and workspace identity."
    >
      <EmptyState
        icon={User}
        title="No account connected."
        description="Authentication is not configured in this frontend workspace. Connect an identity provider if user accounts are needed later."
      />
    </SettingsLayout>
  );
}

/* ---------------- Help & Support Screen ---------------- */

const supportSchema = z.object({
  subject: z.string().min(4, 'Enter a short subject'),
  details: z.string().min(10, 'Describe your note or issue (at least 10 characters)'),
});

const FAQS = [
  {
    q: 'Why are conversations, projects, and artifacts empty?',
    a: 'All mock and placeholder data has been removed. Conversations, projects, artifacts, memory notes, and connected tools will populate once a backend is connected.',
  },
  {
    q: 'Which preferences persist when I reload the page?',
    a: 'Theme mode, font scale, compact sidebar, Enter-to-send, timestamps, reduced motion, custom instructions, and assistant preferences are stored locally in browser storage.',
  },
  {
    q: 'What keyboard shortcuts are available?',
    a: 'Use Cmd/Ctrl + K to jump to Search conversations, Cmd/Ctrl + B to collapse or expand the desktop sidebar, and Escape to close open menus or modals.',
  },
];

export function HelpSupportScreen() {
  const { pushToast } = useAppState();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof supportSchema>>({
    resolver: zodResolver(supportSchema),
    defaultValues: { subject: '', details: '' },
  });

  const onSubmitFeedback = () => {
    reset();
    pushToast({
      title: 'Support backend not connected',
      description: 'Form validated locally; no ticket was sent.',
      variant: 'warning',
    });
  };

  return (
    <SettingsLayout
      title="Help & support"
      description="Keyboard shortcuts, workspace notes, and feedback form."
    >
      {/* FAQ Accordion */}
      <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {FAQS.map((item, idx) => {
          const expanded = openFaq === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpenFaq(expanded ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  size={15}
                  className={cn(
                    'shrink-0 text-[var(--text-secondary)] transition-transform',
                    expanded && 'rotate-180'
                  )}
                />
              </button>
              {expanded && (
                <div className="px-5 pb-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Shortcuts Table */}
      <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Keyboard shortcuts</h3>
        <div className="mt-3 divide-y divide-[var(--border-subtle)] text-xs">
          <div className="flex items-center justify-between py-2.5">
            <span className="text-[var(--text-secondary)]">Search conversations</span>
            <kbd className="font-mono-code rounded border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 text-[var(--text-primary)]">
              ⌘ / Ctrl + K
            </kbd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-[var(--text-secondary)]">Toggle desktop sidebar</span>
            <kbd className="font-mono-code rounded border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 text-[var(--text-primary)]">
              ⌘ / Ctrl + B
            </kbd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-[var(--text-secondary)]">New chat</span>
            <kbd className="font-mono-code rounded border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 text-[var(--text-primary)]">
              ⌘ / Ctrl + Shift + O
            </kbd>
          </div>
        </div>
      </div>

      {/* Feedback Form */}
      <form
        onSubmit={handleSubmit(onSubmitFeedback)}
        className="space-y-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
      >
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Feedback</h3>
        <TextField
          id="support-subject"
          label="Subject"
          placeholder="Enter a subject..."
          error={errors.subject?.message}
          {...register('subject')}
        />
        <div>
          <label
            htmlFor="support-details"
            className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
          >
            Details
          </label>
          <textarea
            id="support-details"
            rows={3}
            placeholder="Describe your feedback..."
            className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:outline-none"
            {...register('details')}
          />
          {errors.details && (
            <p className="mt-1 text-xs text-[var(--status-danger)]">{errors.details.message}</p>
          )}
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
        >
          Send feedback
        </button>
      </form>
    </SettingsLayout>
  );
}
