'use client';

import { useIsHydrated } from '@/lib/use-hydrated';

interface FormattedTimestampProps {
  iso: string;
  className?: string;
}

const UTC_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

const UTC_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});

function parseValidDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Renders a deterministic UTC date during SSR/hydration, then upgrades to the
 * browser's local locale and timezone after hydration completes.
 */
export function FormattedDate({ iso, className }: FormattedTimestampProps) {
  const hydrated = useIsHydrated();
  const date = parseValidDate(iso);
  if (!date) return null;

  const label = hydrated
    ? date.toLocaleDateString([], { month: 'short', day: 'numeric' })
    : UTC_DATE_FORMATTER.format(date);

  return <span className={className}>{label}</span>;
}

/**
 * Renders a deterministic UTC time during SSR/hydration, then upgrades to the
 * browser's local locale and timezone after hydration completes.
 */
export function FormattedTime({ iso, className }: FormattedTimestampProps) {
  const hydrated = useIsHydrated();
  const date = parseValidDate(iso);
  if (!date) return null;

  const label = hydrated
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : UTC_TIME_FORMATTER.format(date);

  return <span className={className}>{label}</span>;
}
