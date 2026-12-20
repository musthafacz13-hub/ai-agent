'use client';

import { Paperclip, Plus } from 'lucide-react';
import { Dropdown } from '@/components/ui/Dropdown';
import { useAppState } from '@/context/AppStateContext';

export function AttachmentMenu() {
  const { navigate } = useAppState();

  return (
    <Dropdown
      direction="up"
      align="left"
      menuClassName="w-[245px]"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-label="Attachments"
          title="Attachments"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <Plus size={18} />
        </button>
      )}
    >
      {(close) => (
        <div className="space-y-2 p-2 text-xs">
          <div className="flex items-start gap-2.5 rounded-lg bg-[var(--bg-muted)] p-2.5">
            <Paperclip size={14} className="mt-0.5 shrink-0 text-[var(--text-secondary)]" />
            <div>
              <p className="font-medium text-[var(--text-primary)]">Uploads unavailable</p>
              <p className="mt-0.5 leading-relaxed text-[var(--text-secondary)]">
                File attachments require a connected storage and AI backend.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              navigate('tools');
              close();
            }}
            className="flex w-full items-center justify-center rounded-lg border border-[var(--border-subtle)] px-2.5 py-2 font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
          >
            View connected tools
          </button>
        </div>
      )}
    </Dropdown>
  );
}
