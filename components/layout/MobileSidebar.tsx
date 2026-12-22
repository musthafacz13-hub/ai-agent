'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SidebarNavContent } from '@/components/layout/AppSidebar';
import { useAppState } from '@/context/AppStateContext';
import { designTokens } from '@/lib/tokens';
import { useIsHydrated } from '@/lib/use-hydrated';

export function MobileSidebar() {
  const { mobileDrawerOpen, setMobileDrawerOpen } = useAppState();
  const isHydrated = useIsHydrated();

  useEffect(() => {
    if (!mobileDrawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileDrawerOpen, setMobileDrawerOpen]);

  if (!isHydrated) return null;

  return (
    <AnimatePresence>
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: designTokens.motion.durationFast }}
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
          />

          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{
              duration: designTokens.motion.durationNormal,
              ease: designTokens.motion.easeEditorial,
            }}
            className="relative z-10 flex h-dvh w-[84vw] max-w-[320px] flex-col overflow-hidden border-r border-[var(--border-subtle)] bg-[var(--bg-muted)] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-[var(--shadow-md)]"
          >
            <SidebarNavContent
              isMobile
              onCloseMobile={() => setMobileDrawerOpen(false)}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
