'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { DEFAULT_INSTRUCTIONS, DEFAULT_SETTINGS } from '@/lib/config';
import {
  Artifact,
  ConnectedTool,
  Conversation,
  CustomInstructionsState,
  MemoryItem,
  Project,
  ScreenId,
  SettingsState,
  ToastItem,
} from '@/lib/types';

const STORAGE_KEY = 'alder_workspace_preferences_v1';

interface AppContextValue {
  // Navigation & UI state
  activeScreen: ScreenId;
  navigate: (screen: ScreenId) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: (v: boolean) => void;
  resolvedTheme: 'light' | 'dark';

  // Data collections (empty without backend)
  conversations: Conversation[];
  activeConversation: Conversation | null;
  projects: Project[];
  activeProject: Project | null;
  artifacts: Artifact[];
  activeArtifact: Artifact | null;
  memories: MemoryItem[];
  tools: ConnectedTool[];
  startNewChat: () => void;

  // Assistant controls & local UI preferences
  instructions: CustomInstructionsState;
  setInstructions: React.Dispatch<React.SetStateAction<CustomInstructionsState>>;
  settings: SettingsState;
  updateSettings: (partial: Partial<SettingsState>) => void;
  resetLocalPreferences: () => void;

  // Notifications
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppStateContext = createContext<AppContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const systemPrefersDark = useSyncExternalStore(
    (onStoreChange) => {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      media.addEventListener('change', onStoreChange);
      return () => media.removeEventListener('change', onStoreChange);
    },
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
    () => false
  );

  // Empty data collections — no mock, demo, or fabricated records
  const conversations: Conversation[] = [];
  const activeConversation: Conversation | null = null;
  const projects: Project[] = [];
  const activeProject: Project | null = null;
  const artifacts: Artifact[] = [];
  const activeArtifact: Artifact | null = null;
  const memories: MemoryItem[] = [];
  const tools: ConnectedTool[] = [];

  const [instructions, setInstructions] = useState<CustomInstructionsState>(DEFAULT_INSTRUCTIONS);
  const [settings, setSettings] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate persisted UI preferences asynchronously after mount
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.settings) {
            setSettings((prev) => ({ ...prev, ...parsed.settings }));
          }
          if (parsed.instructions) {
            setInstructions((prev) => ({ ...prev, ...parsed.instructions }));
          }
          if (parsed.sidebarCollapsed !== undefined) {
            setSidebarCollapsed(Boolean(parsed.sidebarCollapsed));
          }
        }
      } catch {
        // Ignore malformed localStorage
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  // Persist frontend UI preferences locally
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          settings,
          instructions,
          sidebarCollapsed,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [settings, instructions, sidebarCollapsed, hydrated]);

  const resolvedTheme: 'light' | 'dark' =
    settings.theme === 'system'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    if (settings.reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }

    root.dataset.fontScale = settings.fontScale;
  }, [resolvedTheme, settings.reduceMotion, settings.fontScale]);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const navigate = useCallback((screen: ScreenId) => {
    setActiveScreen(screen);
    setMobileDrawerOpen(false);
  }, []);

  const startNewChat = useCallback(() => {
    setActiveScreen('new-chat');
    setMobileDrawerOpen(false);
  }, []);

  const updateSettings = useCallback((partial: Partial<SettingsState>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const resetLocalPreferences = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setInstructions(DEFAULT_INSTRUCTIONS);
    setSidebarCollapsed(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    pushToast({ title: 'Local preferences reset to defaults', variant: 'success' });
  }, [pushToast]);

  const value: AppContextValue = {
    activeScreen,
    navigate,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    resolvedTheme,
    conversations,
    activeConversation,
    projects,
    activeProject,
    artifacts,
    activeArtifact,
    memories,
    tools,
    startNewChat,
    instructions,
    setInstructions,
    settings,
    updateSettings,
    resetLocalPreferences,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return ctx;
}
