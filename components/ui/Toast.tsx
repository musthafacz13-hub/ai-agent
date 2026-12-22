'use client';

import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useAppState } from '@/context/AppStateContext';
import { designTokens } from '@/lib/tokens';
import { useIsHydrated } from '@/lib/use-hydrated';

export function ToastViewport() {
  const { toasts, dismissToast } = useAppState();
  const isHydrated = useIsHydrated();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 sm:bottom-6 sm:right-6"
    >
      {isHydrated && (
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{
                duration: designTokens.motion.durationFast,
                ease: designTokens.motion.easeEditorial,
              }}
              className="pointer-events-auto flex items-start gap-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-md)]"
            >
              <span className="mt-0.5 shrink-0">
                {toast.variant === 'success' ? (
                  <CheckCircle2 size={16} className="text-[var(--status-success)]" />
                ) : toast.variant === 'warning' ? (
                  <AlertCircle size={16} className="text-[var(--status-warning)]" />
                ) : (
                  <Info size={16} className="text-[var(--accent)]" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--text-primary)]">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <X size={14} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      )}
    </div>
  );
}
