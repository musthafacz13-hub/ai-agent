'use client';

import { useState } from 'react';
import { ArrowLeft, Code2, Eye, FolderKanban, FolderPlus, Layers } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';
import { cn } from '@/lib/utils';

/* ---------------- Projects Overview ---------------- */

export function ProjectsOverviewScreen() {
  const { navigate } = useAppState();
  const [search, setSearch] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <ResponsiveContainer size="wide" className="py-8 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            Projects
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Dedicated workspaces with scoped instructions, reference files, and conversations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setInfoOpen(true)}
          className="inline-flex items-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
        >
          <FolderPlus size={15} />
          <span>New project</span>
        </button>
      </div>

      <div className="mt-6 max-w-sm">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter projects..."
          className="w-full rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      <div className="mt-6">
        <EmptyState
          icon={FolderKanban}
          title="Your projects will appear here."
          description="Create workspaces to organize related conversations, instructions, and files once a backend database is connected."
          action={
            <button
              type="button"
              onClick={() => navigate('project-detail')}
              className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              Preview project workspace layout
            </button>
          }
        />
      </div>

      <Modal
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        title="Backend required for projects"
        description="Project creation is currently unavailable."
        maxWidthClass="max-w-md"
        footer={
          <button
            type="button"
            onClick={() => setInfoOpen(false)}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
          >
            Close
          </button>
        }
      >
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Saving projects, custom project instructions, and uploaded reference files requires a
          connected database and storage backend.
        </p>
      </Modal>
    </ResponsiveContainer>
  );
}

/* ---------------- Individual Project Workspace ---------------- */

export function ProjectDetailScreen() {
  const { navigate } = useAppState();

  return (
    <ResponsiveContainer size="wide" className="py-8 sm:py-10">
      <button
        type="button"
        onClick={() => navigate('projects')}
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={14} />
        <span>All projects</span>
      </button>

      <EmptyState
        icon={FolderKanban}
        title="No project selected."
        description="Your projects will appear here once created with a connected backend."
        action={
          <button
            type="button"
            onClick={() => navigate('projects')}
            className="rounded-[10px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
          >
            Back to Projects
          </button>
        }
      />
    </ResponsiveContainer>
  );
}

/* ---------------- Artifacts Overview ---------------- */

export function ArtifactsOverviewScreen() {
  const { navigate } = useAppState();
  const [filter, setFilter] = useState<'all' | 'code' | 'document' | 'specification'>('all');

  return (
    <ResponsiveContainer size="wide" className="py-8 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            Artifacts
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Standalone documents, code files, and specifications generated during conversations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'document', label: 'Documents' },
              { id: 'code', label: 'Code' },
              { id: 'specification', label: 'Specs' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                'rounded-[7px] px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap',
                filter === tab.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <EmptyState
          icon={Layers}
          title="No artifacts created yet."
          description="Generated documents, code snippets, and specifications will appear here once an AI backend is connected."
          action={
            <button
              type="button"
              onClick={() => navigate('artifact-viewer')}
              className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-main)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              Open artifact viewer
            </button>
          }
        />
      </div>
    </ResponsiveContainer>
  );
}

/* ---------------- Individual Artifact Viewer ---------------- */

export function ArtifactViewerScreen() {
  const { navigate } = useAppState();
  const [viewMode, setViewMode] = useState<'preview' | 'source'>('preview');

  return (
    <ResponsiveContainer size="wide" className="py-8 sm:py-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('artifacts')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft size={14} />
          <span>All artifacts</span>
        </button>

        <div className="flex items-center gap-1 rounded-[9px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1 text-xs font-medium',
              viewMode === 'preview'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                : 'text-[var(--text-secondary)]'
            )}
          >
            <Eye size={13} />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('source')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1 text-xs font-medium',
              viewMode === 'source'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                : 'text-[var(--text-secondary)]'
            )}
          >
            <Code2 size={13} />
            <span>Source</span>
          </button>
        </div>
      </div>

      <EmptyState
        icon={Layers}
        title="No artifacts created yet."
        description={`Artifact ${viewMode} will render here once you open a generated document or code file.`}
        action={
          <button
            type="button"
            onClick={() => navigate('artifacts')}
            className="rounded-[10px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
          >
            Back to Artifacts
          </button>
        }
      />
    </ResponsiveContainer>
  );
}
