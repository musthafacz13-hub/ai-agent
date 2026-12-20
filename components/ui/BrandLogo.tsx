'use client';

import { Asterisk } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export function BrandLogo({ size = 'md', showWordmark = true, className }: BrandLogoProps) {
  const iconBox =
    size === 'sm'
      ? 'h-6 w-6 rounded-md'
      : size === 'lg'
        ? 'h-11 w-11 rounded-xl'
        : 'h-7 w-7 rounded-lg';

  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 22 : 16;

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center bg-[var(--accent)] text-[var(--accent-foreground)]',
          iconBox
        )}
        aria-hidden="true"
      >
        <Asterisk size={iconSize} strokeWidth={2.25} />
      </span>
      {showWordmark && (
        <span
          className={cn(
            'font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap',
            size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-[15px]'
          )}
        >
          Alder
        </span>
      )}
    </span>
  );
}
