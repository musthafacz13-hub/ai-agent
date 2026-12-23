'use client';

import { useState } from 'react';
import {
  Archive,
  ArrowUp,
  Check,
  Copy,
  Cpu,
  Pin,
  RotateCcw,
  Search,
  Square,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { cn } from '@/lib/utils';

type StageId = 'compose' | 'refine' | 'organize';

interface WorkflowStage {
  id: StageId;
  step: string;
  title: string;
  description: string;
}

const STAGES: WorkflowStage[] = [
  {
    id: 'compose',
    step: '01',
    title: 'Start with a clear prompt',
    description:
      'Open a clean composer, pick any verified model available on Groq or OpenRouter, and send with Enter or a tap.',
  },
  {
    id: 'refine',
    step: '02',
    title: 'Read, stream, and iterate',
    description:
      'Watch answers stream live with structured Markdown and syntax-highlighted code blocks, or stop and regenerate anytime.',
  },
  {
    id: 'organize',
    step: '03',
    title: 'Organize and find past work',
    description:
      'Pin active threads, archive older sessions, rename titles, and search across titles and message contents with ⌘K.',
  },
];

export function ProductExperiencePreview() {
  const [activeStage, setActiveStage] = useState<StageId>('compose');

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
      {/* Stage selector */}
      <div className="lg:col-span-5">
        <div
          role="tablist"
          aria-label="Alder workflow steps"
          className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]"
        >
          {STAGES.map((stage) => {
            const selected = activeStage === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveStage(stage.id)}
                className={cn(
                  'flex w-full items-start gap-4 px-2 py-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                  selected
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                <span
                  className={cn(
                    'font-mono-code mt-0.5 text-xs tabular-nums transition-colors',
                    selected ? 'text-[var(--accent)]' : 'text-[var(--text-tertiary)]'
                  )}
                >
                  {stage.step}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-medium tracking-tight text-[var(--text-primary)]">
                    {stage.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {stage.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Structural workspace surface built from Alder design tokens */}
      <div className="lg:col-span-7">
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-md)]">
          {/* Top workspace bar */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-3">
            <BrandLogo size="sm" showWordmark />
            <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Search size={13} />
                <kbd className="font-mono-code text-[11px] text-[var(--text-tertiary)]">
                  ⌘K
                </kbd>
              </span>
              <span className="h-3.5 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5">
                <Cpu size={13} />
                <span>Models</span>
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            {activeStage === 'compose' && (
              <div className="space-y-6">
                <div className="space-y-1.5 text-center">
                  <h4 className="font-serif-editorial text-xl font-medium text-[var(--text-primary)] sm:text-2xl">
                    How can I help today?
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    A calm workspace for focused writing, research, and code.
                  </p>
                </div>

                {/* Actual ChatComposer structural layout */}
                <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3.5 shadow-[var(--shadow-xs)]">
                  <div className="min-h-[64px] text-sm text-[var(--text-tertiary)]">
                    Ask a question, draft text, or paste code...
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <span className="text-[11px] text-[var(--text-tertiary)]">
                      Enter to send · Shift+Enter for new line
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]">
                        <Cpu size={12} />
                        <span>Select model</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)]"
                      >
                        <ArrowUp size={15} strokeWidth={2.2} />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeStage === 'refine' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Response layout &amp; streaming controls</span>
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
                    <Square size={11} fill="currentColor" />
                    <span>Stop generation</span>
                  </span>
                </div>

                <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4">
                  <div className="space-y-2">
                    <div className="h-3 w-3/4 rounded bg-[var(--border-strong)]/60" />
                    <div className="h-3 w-full rounded bg-[var(--border-subtle)]" />
                    <div className="h-3 w-5/6 rounded bg-[var(--border-subtle)]" />
                  </div>

                  {/* Syntax-highlighted code container anatomy */}
                  <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-code)]">
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-1.5 text-[11px] text-[var(--text-secondary)]">
                      <span className="font-mono-code">typescript</span>
                      <span className="inline-flex items-center gap-1">
                        <Copy size={11} />
                        <span>Copy</span>
                      </span>
                    </div>
                    <div className="space-y-1.5 px-3 py-3">
                      <div className="h-2.5 w-2/3 rounded bg-[var(--accent)]/35" />
                      <div className="h-2.5 w-1/2 rounded bg-[var(--border-strong)]/70" />
                    </div>
                  </div>

                  <div className="flex items-center gap-4 pt-1 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Copy size={13} />
                      <span>Copy reply</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <RotateCcw size={13} />
                      <span>Regenerate</span>
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeStage === 'organize' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 py-2.5 text-xs text-[var(--text-tertiary)]">
                  <Search size={14} className="text-[var(--text-secondary)]" />
                  <span>Search by keyword across titles and messages...</span>
                </div>

                <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)]">
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                      <Pin size={13} className="text-[var(--accent)]" />
                      <span>Pinned conversation</span>
                    </div>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Synced via RLS
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
                      <Check size={13} className="text-[var(--status-success)]" />
                      <span>Active thread</span>
                    </div>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Rename · Pin · Delete
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <Archive size={13} />
                      <span>Archived view</span>
                    </div>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Restore anytime
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
