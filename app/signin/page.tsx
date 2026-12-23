'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MagicLinkAuthScreen } from '@/components/auth/MagicLinkAuthScreen';
import { ToastViewport } from '@/components/ui/Toast';
import { useAppState } from '@/context/AppStateContext';

export default function SignInPage() {
  const router = useRouter();
  const { authStatus } = useAppState();

  useEffect(() => {
    if (authStatus === 'authenticated') {
      router.replace('/');
    }
  }, [authStatus, router]);

  if (authStatus === 'authenticated') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-main)] px-4 text-xs text-[var(--text-secondary)]">
        Opening your Alder workspace…
      </div>
    );
  }

  return (
    <>
      <MagicLinkAuthScreen />
      <ToastViewport />
    </>
  );
}
