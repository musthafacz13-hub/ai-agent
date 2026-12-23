'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useAppState } from '@/context/AppStateContext';

const AlderSculptureCanvas = dynamic(
  () => import('@/components/landing/AlderSculptureCanvas'),
  { ssr: false }
);

function SculptureFallbackGraphic() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-full w-full items-center justify-center p-8"
    >
      <div className="relative aspect-square w-full max-w-[340px]">
        <div className="absolute inset-0 rounded-full border border-[var(--border-strong)]/70" />
        <div className="absolute inset-[13%] rotate-12 rounded-full border border-[var(--border-strong)]" />
        <div className="absolute inset-[25%] -rotate-12 rounded-full border border-[var(--accent)]/55" />
        <div className="absolute inset-[34%] rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-md)]" />
        <div className="absolute inset-[45%] rounded-full bg-[var(--accent)]/90" />
      </div>
    </div>
  );
}

export function HeroVisual() {
  const { resolvedTheme, settings } = useAppState();
  const [mounted, setMounted] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const probe = document.createElement('canvas');
        const hasGl = Boolean(
          probe.getContext('webgl2') || probe.getContext('webgl')
        );
        setWebglSupported(hasGl);
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        setPrefersReducedMotion(mq.matches);
      } catch {
        setWebglSupported(false);
      }
      setMounted(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const effectiveReduceMotion = settings.reduceMotion || prefersReducedMotion;

  return (
    <div className="relative mx-auto aspect-[4/3] w-full max-w-[520px] overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 sm:aspect-[5/4] lg:aspect-square">
      {mounted && webglSupported ? (
        <AlderSculptureCanvas
          theme={resolvedTheme}
          reduceMotion={effectiveReduceMotion}
          onWebGLError={() => setWebglSupported(false)}
        />
      ) : (
        <SculptureFallbackGraphic />
      )}
    </div>
  );
}
