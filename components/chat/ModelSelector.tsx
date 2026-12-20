'use client';

import { ChevronDown, Cpu } from 'lucide-react';
import { Dropdown } from '@/components/ui/Dropdown';
import { useAppState } from '@/context/AppStateContext';
import { cn } from '@/lib/utils';

export function ModelSelector() {
  const { navigate } = useAppState();

  return (
    <Dropdown
      direction="up"
      align="right"
      menuClassName="w-[260px]"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] whitespace-nowrap"
        >
          <span className="truncate max-w-[140px] sm:max-w-none">No model selected</span>
          <ChevronDown
            size={13}
            className={cn('shrink-0 transition-transform', open && 'rotate-180')}
          />
        </button>
      )}
    >
      {(close) => (
        <div className="space-y-2 p-2 text-xs">
          <div className="flex items-start gap-2.5 rounded-lg bg-[var(--bg-muted)] p-2.5">
            <Cpu size={14} className="mt-0.5 shrink-0 text-[var(--text-secondary)]" />
            <div>
              <p className="font-medium text-[var(--text-primary)]">No models configured</p>
              <p className="mt-0.5 leading-relaxed text-[var(--text-secondary)]">
                Connect an AI provider on the backend to list available models.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              navigate('models');
              close();
            }}
            className="flex w-full items-center justify-center rounded-lg border border-[var(--border-subtle)] px-2.5 py-2 font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
          >
            Open model settings
          </button>
        </div>
      )}
    </Dropdown>
  );
}
