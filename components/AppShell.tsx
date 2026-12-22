'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ActiveConversationView } from '@/components/chat/ActiveConversationView';
import { ConversationList } from '@/components/chat/ConversationList';
import { ConversationSearch } from '@/components/chat/ConversationSearch';
import { WelcomePanel } from '@/components/chat/WelcomePanel';
import {
  AssistantPreferencesScreen,
  ConnectedToolsScreen,
  CustomInstructionsScreen,
  MemoryManagementScreen,
  ModelSelectionScreen,
  ToolPermissionsScreen,
} from '@/components/controls/AssistantControlScreens';
import { AppHeader } from '@/components/layout/AppHeader';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { MobileSidebar } from '@/components/layout/MobileSidebar';
import {
  AccountSettingsScreen,
  AppearanceSettingsScreen,
  GeneralSettingsScreen,
  HelpSupportScreen,
  NotificationSettingsScreen,
  PrivacySettingsScreen,
} from '@/components/settings/SettingsScreens';
import { ToastViewport } from '@/components/ui/Toast';
import {
  ArtifactsOverviewScreen,
  ArtifactViewerScreen,
  ProjectDetailScreen,
  ProjectsOverviewScreen,
} from '@/components/workspace/WorkspaceScreens';
import { useAppState } from '@/context/AppStateContext';
import { designTokens } from '@/lib/tokens';

export function AppShell() {
  const {
    activeScreen,
    navigate,
    sidebarCollapsed,
    setSidebarCollapsed,
    startNewChat,
  } = useAppState();

  useEffect(() => {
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
  }, [navigate, setSidebarCollapsed, sidebarCollapsed, startNewChat]);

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
        return <ConversationList mode="history" />;
      case 'archived':
        return <ConversationList mode="archived" />;
      case 'projects':
        return <ProjectsOverviewScreen />;
      case 'project-detail':
        return <ProjectDetailScreen />;
      case 'artifacts':
        return <ArtifactsOverviewScreen />;
      case 'artifact-viewer':
        return <ArtifactViewerScreen />;
      case 'models':
        return <ModelSelectionScreen />;
      case 'preferences':
        return <AssistantPreferencesScreen />;
      case 'instructions':
        return <CustomInstructionsScreen />;
      case 'memory':
        return <MemoryManagementScreen />;
      case 'tools':
        return <ConnectedToolsScreen />;
      case 'tool-permissions':
        return <ToolPermissionsScreen />;
      case 'settings-general':
        return <GeneralSettingsScreen />;
      case 'settings-appearance':
        return <AppearanceSettingsScreen />;
      case 'settings-notifications':
        return <NotificationSettingsScreen />;
      case 'settings-privacy':
        return <PrivacySettingsScreen />;
      case 'settings-account':
        return <AccountSettingsScreen />;
      case 'help':
        return <HelpSupportScreen />;
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-[var(--bg-main)] text-[var(--text-primary)]">
      <AppSidebar />
      <MobileSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main className="min-w-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeScreen}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: designTokens.motion.durationFast,
                ease: designTokens.motion.easeEditorial,
              }}
            >
              {renderScreen()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <ToastViewport />
    </div>
  );
}
