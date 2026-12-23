'use client';

import { useEffect } from 'react';
import { MagicLinkAuthScreen } from '@/components/auth/MagicLinkAuthScreen';
import { SplashScreen } from '@/components/auth/SplashScreen';
import { ActiveConversationView } from '@/components/chat/ActiveConversationView';
import { ConversationList } from '@/components/chat/ConversationList';
import { ConversationSearch } from '@/components/chat/ConversationSearch';
import { WelcomePanel } from '@/components/chat/WelcomePanel';
import { AppHeader } from '@/components/layout/AppHeader';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { MobileSidebar } from '@/components/layout/MobileSidebar';
import { ModelConfigScreen } from '@/components/settings/ModelConfigScreen';
import {
  AppearanceSettingsScreen,
  GeneralSettingsScreen,
} from '@/components/settings/SettingsScreens';
import { ToastViewport } from '@/components/ui/Toast';
import { useAppState } from '@/context/AppStateContext';

export function AppShell() {
  const {
    authStatus,
    activeScreen,
    navigate,
    sidebarCollapsed,
    setSidebarCollapsed,
    startNewChat,
  } = useAppState();

  useEffect(() => {
    if (authStatus !== 'authenticated') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        navigate('search');
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarCollapsed(!sidebarCollapsed);
      } else if (e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        startNewChat();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authStatus, navigate, setSidebarCollapsed, sidebarCollapsed, startNewChat]);

  if (authStatus === 'initializing' || authStatus === 'error' || authStatus === 'unconfigured') {
    return (
      <>
        <SplashScreen />
        <ToastViewport />
      </>
    );
  }

  if (authStatus === 'unauthenticated') {
    return (
      <>
        <MagicLinkAuthScreen />
        <ToastViewport />
      </>
    );
  }

  const renderScreen = () => {
    switch (activeScreen) {
      case 'home':
        return <WelcomePanel mode="home" />;
      case 'new-chat':
        return <WelcomePanel mode="new-chat" />;
      case 'chat':
        return <ActiveConversationView />;
      case 'search':
        return <ConversationSearch />;
      case 'history':
        return <ConversationList />;
      case 'models':
        return <ModelConfigScreen />;
      case 'settings-general':
        return <GeneralSettingsScreen />;
      case 'settings-appearance':
        return <AppearanceSettingsScreen />;
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-[var(--bg-main)] text-[var(--text-primary)]">
      <AppSidebar />
      <MobileSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main className="min-w-0 flex-1">
          <div key={activeScreen} className="animate-in fade-in duration-150">
            {renderScreen()}
          </div>
        </main>
      </div>

      <ToastViewport />
    </div>
  );
}
