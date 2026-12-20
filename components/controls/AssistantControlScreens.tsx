'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Brain, Cpu, Plus, ShieldCheck, Wrench } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { SettingsToggle } from '@/components/ui/SettingsToggle';
import { useAppState } from '@/context/AppStateContext';
import { DEFAULT_INSTRUCTIONS } from '@/lib/config';
import { AssistantTone, ResponseLength, ToolPermissionMode } from '@/lib/types';
import { cn } from '@/lib/utils';

/* ---------------- Model Selection Screen ---------------- */

export function ModelSelectionScreen() {
  const { navigate } = useAppState();

  return (
    <ResponsiveContainer size="reading" className="py-8 sm:py-10">
      <div className="mb-6">
        <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
          Models
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Configure which AI model handles your conversations.
        </p>
      </div>

      <EmptyState
        icon={Cpu}
        title="No models configured."
        description="Available AI models will appear here once a server-side model provider is connected."
        action={
          <button
            type="button"
            onClick={() => navigate('preferences')}
            className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
          >
            Configure assistant preferences
          </button>
        }
      />
    </ResponsiveContainer>
  );
}

/* ---------------- Assistant Preferences Screen ---------------- */

export function AssistantPreferencesScreen() {
  const { settings, updateSettings, navigate, pushToast } = useAppState();

  const tones: { id: AssistantTone; label: string; desc: string }[] = [
    { id: 'editorial', label: 'Editorial', desc: 'Measured prose, balanced pacing, quiet clarity' },
    { id: 'direct', label: 'Direct', desc: 'Brief answers leading immediately with conclusions' },
    { id: 'analytical', label: 'Analytical', desc: 'Structured trade-offs, steps, and assumptions' },
    { id: 'collaborative', label: 'Collaborative', desc: 'Conversational iteration with follow-up options' },
  ];

  const lengths: { id: ResponseLength; label: string }[] = [
    { id: 'concise', label: 'Concise' },
    { id: 'balanced', label: 'Balanced' },
    { id: 'thorough', label: 'Thorough' },
  ];

  return (
    <ResponsiveContainer size="reading" className="py-8 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            Assistant preferences
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Configure tone preferences, formatting behavior, and composer defaults.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('instructions')}
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          Edit custom instructions
        </button>
      </div>

      {/* Tone Selection */}
      <section className="mt-7 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Preferred tone</h3>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {tones.map((tone) => {
            const active = settings.assistantTone === tone.id;
            return (
              <button
                key={tone.id}
                type="button"
                onClick={() => {
                  updateSettings({ assistantTone: tone.id });
                  pushToast({ title: `Tone preference set to ${tone.label}` });
                }}
                className={cn(
                  'rounded-[10px] border p-3.5 text-left transition-colors',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-main)] hover:bg-[var(--bg-hover)]'
                )}
              >
                <p className="text-sm font-medium text-[var(--text-primary)]">{tone.label}</p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{tone.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Response Length */}
      <section className="mt-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Response depth</h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Default level of detail for drafted explanations.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1">
            {lengths.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => updateSettings({ responseLength: item.id })}
                className={cn(
                  'rounded-[7px] px-3 py-1.5 text-xs font-medium transition-colors',
                  settings.responseLength === item.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Functional Switches */}
      <section className="mt-4 divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-1">
        <SettingsToggle
          id="pref-enter-send"
          label="Press Enter to send"
          description="Use Enter to submit messages and Shift+Enter to insert a line break."
          checked={settings.enterToSend}
          onChange={(val) => updateSettings({ enterToSend: val })}
        />
        <SettingsToggle
          id="pref-stream"
          label="Streaming response presentation"
          description="Display responses progressively when a backend model is connected."
          checked={settings.streamPresentation}
          onChange={(val) => updateSettings({ streamPresentation: val })}
        />
        <SettingsToggle
          id="pref-citations"
          label="Show inline reference notes"
          description="Include explicit source references when reviewing documents."
          checked={settings.includeCitations}
          onChange={(val) => updateSettings({ includeCitations: val })}
        />
        <SettingsToggle
          id="pref-code"
          label="Auto-format code blocks"
          description="Display language headers and copy actions on code snippets."
          checked={settings.autoFormatCode}
          onChange={(val) => updateSettings({ autoFormatCode: val })}
        />
      </section>
    </ResponsiveContainer>
  );
}

/* ---------------- Custom Instructions Screen ---------------- */

const instructionsSchema = z.object({
  roleFocus: z.string().max(300, 'Keep focus under 300 characters'),
  responseStyle: z.string().max(600, 'Keep style guide under 600 characters'),
  constraints: z.string().max(600, 'Keep constraints under 600 characters'),
});

export function CustomInstructionsScreen() {
  const { instructions, setInstructions, pushToast, navigate } = useAppState();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<z.infer<typeof instructionsSchema>>({
    resolver: zodResolver(instructionsSchema),
    defaultValues: {
      roleFocus: instructions.roleFocus,
      responseStyle: instructions.responseStyle,
      constraints: instructions.constraints,
    },
  });

  const styleValue = watch('responseStyle') || '';
  const constraintsValue = watch('constraints') || '';

  const onSubmit = (data: z.infer<typeof instructionsSchema>) => {
    setInstructions((prev) => ({ ...prev, ...data }));
    pushToast({
      title: 'Custom instructions saved locally',
      description: 'Stored in browser preferences.',
      variant: 'success',
    });
  };

  return (
    <ResponsiveContainer size="reading" className="py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            Custom instructions
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Provide optional context about your work and how you prefer responses structured.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('preferences')}
          className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          Back to preferences
        </button>
      </div>

      <div className="mb-5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-1">
        <SettingsToggle
          id="custom-instructions-enabled"
          label="Enable custom instructions"
          description="Apply these context notes across new conversations."
          checked={instructions.enabled}
          onChange={(val) => setInstructions((prev) => ({ ...prev, enabled: val }))}
        />
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className={cn(
          'space-y-5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 transition-opacity',
          !instructions.enabled && 'opacity-60'
        )}
      >
        <div>
          <label
            htmlFor="ci-role"
            className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
          >
            Primary domain &amp; role focus
          </label>
          <input
            id="ci-role"
            type="text"
            placeholder="Describe your focus area or role..."
            className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
            {...register('roleFocus')}
          />
          {errors.roleFocus && (
            <p className="mt-1 text-xs text-[var(--status-danger)]">{errors.roleFocus.message}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="ci-style" className="text-xs font-medium text-[var(--text-primary)]">
              Response style &amp; structure
            </label>
            <span className="text-[11px] tabular-nums text-[var(--text-secondary)]">
              {styleValue.length}/600
            </span>
          </div>
          <textarea
            id="ci-style"
            rows={4}
            placeholder="Describe how you prefer answers organized..."
            className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
            {...register('responseStyle')}
          />
          {errors.responseStyle && (
            <p className="mt-1 text-xs text-[var(--status-danger)]">
              {errors.responseStyle.message}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="ci-constraints"
              className="text-xs font-medium text-[var(--text-primary)]"
            >
              Constraints &amp; things to avoid
            </label>
            <span className="text-[11px] tabular-nums text-[var(--text-secondary)]">
              {constraintsValue.length}/600
            </span>
          </div>
          <textarea
            id="ci-constraints"
            rows={4}
            placeholder="List formatting rules or topics to avoid..."
            className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
            {...register('constraints')}
          />
          {errors.constraints && (
            <p className="mt-1 text-xs text-[var(--status-danger)]">
              {errors.constraints.message}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            onClick={() => {
              reset(DEFAULT_INSTRUCTIONS);
              setInstructions(DEFAULT_INSTRUCTIONS);
              pushToast({ title: 'Custom instructions cleared' });
            }}
            className="rounded-lg border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            Clear fields
          </button>

          <button
            type="submit"
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
          >
            Save instructions
          </button>
        </div>
      </form>
    </ResponsiveContainer>
  );
}

/* ---------------- Memory Management Screen ---------------- */

export function MemoryManagementScreen() {
  const { settings, updateSettings } = useAppState();
  const [backendModalOpen, setBackendModalOpen] = useState(false);

  return (
    <ResponsiveContainer size="reading" className="py-8 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            Memory management
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage remembered context notes and memory suggestion preferences.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setBackendModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
        >
          <Plus size={14} />
          <span>Add note</span>
        </button>
      </div>

      <div className="mt-6 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-1">
        <SettingsToggle
          id="memory-suggestions-toggle"
          label="Memory suggestions"
          description="Allow suggesting helpful recurring preferences to remember across sessions."
          checked={settings.memorySuggestions}
          onChange={(val) => updateSettings({ memorySuggestions: val })}
        />
      </div>

      <div className="mt-6">
        <EmptyState
          icon={Brain}
          title="No notes saved yet."
          description="Saved memory notes will appear here once a persistent storage backend is connected."
        />
      </div>

      <Modal
        open={backendModalOpen}
        onClose={() => setBackendModalOpen(false)}
        title="Backend required for memory storage"
        description="Saving memory notes is currently unavailable."
        maxWidthClass="max-w-md"
        footer={
          <button
            type="button"
            onClick={() => setBackendModalOpen(false)}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
          >
            Close
          </button>
        }
      >
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Memory persistence requires a connected database so notes can be stored and retrieved
          across sessions.
        </p>
      </Modal>
    </ResponsiveContainer>
  );
}

/* ---------------- Connected Tools Screen ---------------- */

export function ConnectedToolsScreen() {
  const { navigate } = useAppState();

  return (
    <ResponsiveContainer size="reading" className="py-8 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            Connected tools
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage external services and tool integrations available to the assistant.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('tool-permissions')}
          className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <ShieldCheck size={14} />
          <span>Tool permissions</span>
        </button>
      </div>

      <div className="mt-6">
        <EmptyState
          icon={Wrench}
          title="No tools connected."
          description="External integrations will appear here once OAuth or server-side tool providers are configured."
        />
      </div>
    </ResponsiveContainer>
  );
}

/* ---------------- Tool Permissions Screen ---------------- */

export function ToolPermissionsScreen() {
  const { settings, updateSettings, navigate, pushToast } = useAppState();
  const modes: { id: ToolPermissionMode; label: string }[] = [
    { id: 'ask', label: 'Ask first' },
    { id: 'allow', label: 'Allow' },
    { id: 'disabled', label: 'Disabled' },
  ];

  return (
    <ResponsiveContainer size="reading" className="py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            Tool permissions
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Set the default confirmation policy for external tools.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('tools')}
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          Back to connected tools
        </button>
      </div>

      <div className="mb-6 flex flex-col gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Default permission policy
          </p>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Applied when newly connected tools are invoked.
          </p>
        </div>

        <div className="flex w-fit shrink-0 items-center gap-1 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                updateSettings({ defaultToolPermission: m.id });
                pushToast({ title: `Default permission set to ${m.label}` });
              }}
              className={cn(
                'rounded-[7px] px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap',
                settings.defaultToolPermission === m.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <EmptyState
        icon={ShieldCheck}
        title="No tools connected."
        description="Per-tool permission overrides will appear here once tools are connected."
      />
    </ResponsiveContainer>
  );
}
