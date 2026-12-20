'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { SidebarNavContent } from '@/components/layout/AppSidebar';
import { useAppState } from '@/context/AppStateContext';
import { designTokens } from '@/lib/tokens';

export function MobileSidebar() {
  const { mobileDrawerOpen, setMobileDrawerOpen } = useAppState();

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileDrawerOpen, setMobileDrawerOpen]);

  return (
    <AnimatePresence>
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation drawer">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: designTokens.motion.durationFast }}
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-black/35"
          />

          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{
              duration: designTokens.motion.durationNormal,
              ease: designTokens.motion.easeEditorial,
            }}
            className="relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-muted)] shadow-[var(--shadow-md)]"
          >
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-2.5 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X size={18} />
            </button>

            <SidebarNavContent isMobile />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
