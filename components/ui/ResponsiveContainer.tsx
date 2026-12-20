'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface ResponsiveContainerProps {
  children: React.ReactNode;
  size?: 'narrow' | 'reading' | 'wide';
  className?: string;
}

export function ResponsiveContainer({
  children,
  size = 'reading',
  className,
}: ResponsiveContainerProps) {
  const maxW =
    size === 'narrow'
      ? 'max-w-[560px]'
      : size === 'wide'
        ? 'max-w-[1080px]'
        : 'max-w-[780px]';

  return (
    <div className={cn('w-full mx-auto px-4 sm:px-6 lg:px-8', maxW, className)}>
      {children}
    </div>
  );
}
