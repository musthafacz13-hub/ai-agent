'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { designTokens } from '@/lib/tokens';
import { useIsHydrated } from '@/lib/use-hydrated';
import { cn } from '@/lib/utils';

interface DropdownProps {
  trigger: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: 'left' | 'right';
  direction?: 'up' | 'down';
  className?: string;
  menuClassName?: string;
}

export function Dropdown({
  trigger,
  children,
  align = 'left',
  direction = 'down',
  className,
  menuClassName,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const isHydrated = useIsHydrated();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      {trigger({ open, toggle: () => setOpen((prev) => !prev) })}
      {isHydrated && (
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: direction === 'down' ? -4 : 4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: direction === 'down' ? -4 : 4, scale: 0.98 }}
              transition={{
                duration: designTokens.motion.durationFast,
                ease: designTokens.motion.easeEditorial,
              }}
              className={cn(
                'absolute z-40 min-w-[210px] rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-md)]',
                align === 'right' ? 'right-0' : 'left-0',
                direction === 'up' ? 'bottom-full mb-2' : 'top-full mt-2',
                menuClassName
              )}
            >
              {children(() => setOpen(false))}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
