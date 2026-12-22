'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { DEFAULT_SETTINGS, PREFERENCES_STORAGE_KEY } from '@/lib/config';
import {
  generateTitleFromMessage,
  localConversationStorage,
} from '@/lib/storage/conversations';
import {
  ChatMessage,
  Conversation,
  ProviderModel,
  ProviderStatusResponse,
  ScreenId,
  SettingsState,
  ToastItem,
} from '@/lib/types';

interface AppContextValue {
  // Navigation & UI state
  activeScreen: ScreenId;
  navigate: (screen: ScreenId) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: (v: boolean) => void;
  resolvedTheme: 'light' | 'dark';

  // Provider & model status (verified from server)
  providerStatus: ProviderStatusResponse | null;
  providerLoading: boolean;
  providerError: string | null;
  availableModels: ProviderModel[];
  isProviderConfigured: boolean;
  refreshProviderStatus: () => Promise<void>;
  selectedModelId: string;
  setSelectedModelId: (id: string) => void;

  // Conversations & streaming
  conversations: Conversation[];
  activeConversationId: string | null;
  activeConversation: Conversation | null;
  isGenerating: boolean;
  selectConversation: (id: string) => void;
  startNewChat: () => void;
  sendMessage: (content: string) => Promise<void>;
  stopGeneration: () => void;
  regenerateResponse: (conversationId: string) => Promise<void>;
  renameConversation: (id: string, nextTitle: string) => void;
  deleteConversation: (id: string) => void;
  clearAllConversations: () => void;

  // Settings
  settings: SettingsState;
  updateSettings: (partial: Partial<SettingsState>) => void;
  resetLocalPreferences: () => void;

  // Toasts
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppStateContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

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

  const [providerStatus, setProviderStatus] = useState<ProviderStatusResponse | null>(null);
  const [providerLoading, setProviderLoading] = useState(true);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string>('');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const [settings, setSettings] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const conversationsRef = useRef<Conversation[]>([]);
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshProviderStatus = useCallback(async () => {
    setProviderLoading(true);
    setProviderError(null);
    try {
      const res = await fetch('/api/providers', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error('Failed to check AI provider configuration.');
      }
      const data = (await res.json()) as ProviderStatusResponse;
      setProviderStatus(data);

      const liveModels = data.providers
        .filter((p) => p.configured)
        .flatMap((p) => p.models);

      setSelectedModelId((prev) => {
        if (prev && liveModels.some((m) => m.id === prev)) {
          return prev;
        }
        return data.defaultModelId ?? '';
      });
    } catch (err) {
      setProviderError(err instanceof Error ? err.message : 'Unable to reach server.');
    } finally {
      setProviderLoading(false);
    }
  }, []);

  // Hydrate persisted UI preferences and conversations asynchronously after mount
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            settings?: Partial<SettingsState>;
            selectedModelId?: string;
            sidebarCollapsed?: boolean;
          };
          if (parsed.settings) {
            setSettings((prev) => ({ ...prev, ...parsed.settings }));
          }
          if (typeof parsed.selectedModelId === 'string' && parsed.selectedModelId) {
            setSelectedModelId(parsed.selectedModelId);
          }
          if (parsed.sidebarCollapsed !== undefined) {
            setSidebarCollapsed(Boolean(parsed.sidebarCollapsed));
          }
        }
      } catch {
        // Ignore malformed preferences
      }

      const loaded = localConversationStorage.loadAll();
      if (loaded.ok) {
        setConversations(loaded.data);
      } else if (loaded.error) {
        pushToast({ title: loaded.error, variant: 'warning' });
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, [pushToast]);

  // Verify provider status on mount
  useEffect(() => {
    const id = window.setTimeout(() => {
      void refreshProviderStatus();
    }, 0);
    return () => window.clearTimeout(id);
  }, [refreshProviderStatus]);

  // Persist preferences
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        PREFERENCES_STORAGE_KEY,
        JSON.stringify({
          settings,
          selectedModelId,
          sidebarCollapsed,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [settings, selectedModelId, sidebarCollapsed, hydrated]);

  // Persist conversations whenever updated after hydration
  useEffect(() => {
    if (!hydrated) return;
    const res = localConversationStorage.saveAll(conversations);
    if (!res.ok && res.error) {
      const errorMsg = res.error;
      const id = window.setTimeout(() => {
        pushToast({ title: errorMsg, variant: 'warning' });
      }, 0);
      return () => window.clearTimeout(id);
    }
  }, [conversations, hydrated, pushToast]);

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

  const availableModels = useMemo(
    () =>
      providerStatus?.providers
        .filter((p) => p.configured)
        .flatMap((p) => p.models) ?? [],
    [providerStatus]
  );

  const isProviderConfigured = availableModels.length > 0;

  const navigate = useCallback((screen: ScreenId) => {
    setActiveScreen(screen);
    setMobileDrawerOpen(false);
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveConversationId(id);
    setActiveScreen('chat');
    setMobileDrawerOpen(false);
  }, []);

  const startNewChat = useCallback(() => {
    setActiveConversationId(null);
    setActiveScreen('new-chat');
    setMobileDrawerOpen(false);
  }, []);

  const stopGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsGenerating(false);
    setConversations((prev) =>
      prev.map((c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.status === 'streaming' ? { ...m, status: 'complete' } : m
        ),
      }))
    );
  }, []);

  const runAssistantStream = useCallback(
    async (
      conversationId: string,
      historyForApi: Array<{ role: 'user' | 'assistant'; content: string }>,
      assistantMsgId: string,
      modelId: string
    ) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;
      setIsGenerating(true);

      const updateAssistant = (updater: (msg: ChatMessage) => ChatMessage) => {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  updatedAt: new Date().toISOString(),
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? updater(m) : m
                  ),
                }
              : c
          )
        );
      };

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            modelId,
            language: settings.language,
            messages: historyForApi,
          }),
        });

        if (!res.ok) {
          let errText = `Request failed (${res.status}).`;
          try {
            const payload = (await res.json()) as { error?: string };
            if (payload.error) errText = payload.error;
          } catch {
            // Keep default HTTP error message
          }
          updateAssistant((m) => ({ ...m, status: 'error', error: errText }));
          return;
        }

        if (!res.body) {
          updateAssistant((m) => ({
            ...m,
            status: 'error',
            error: 'Server returned an empty response stream.',
          }));
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() ?? '';

          for (const block of blocks) {
            const dataLine = block
              .split('\n')
              .find((l) => l.startsWith('data: '));
            if (!dataLine) continue;

            try {
              const event = JSON.parse(dataLine.slice(6)) as {
                type: 'delta' | 'done' | 'error';
                text?: string;
                message?: string;
              };

              if (event.type === 'delta' && event.text) {
                const chunk = event.text;
                updateAssistant((m) => ({
                  ...m,
                  content: m.content + chunk,
                }));
              } else if (event.type === 'error') {
                updateAssistant((m) => ({
                  ...m,
                  status: 'error',
                  error: event.message || 'Streaming interrupted.',
                }));
                return;
              } else if (event.type === 'done') {
                updateAssistant((m) => ({
                  ...m,
                  status: 'complete',
                }));
                return;
              }
            } catch {
              // Ignore malformed SSE chunk
            }
          }
        }

        updateAssistant((m) =>
          m.status === 'streaming' ? { ...m, status: 'complete' } : m
        );
      } catch (err) {
        if (controller.signal.aborted) {
          updateAssistant((m) => ({ ...m, status: 'complete' }));
          return;
        }
        const message =
          err instanceof Error ? err.message : 'Network error while streaming response.';
        updateAssistant((m) => ({
          ...m,
          status: 'error',
          error: message,
        }));
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsGenerating(false);
      }
    },
    [settings.language]
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const content = rawText.trim();
      if (!content || isGenerating) return;

      const modelId =
        availableModels.find((m) => m.id === selectedModelId)?.id ??
        availableModels[0]?.id ??
        '';

      if (!modelId) {
        pushToast({
          title: 'Provider setup required',
          description: 'Configure GROQ_API_KEY and select an available model first.',
          variant: 'warning',
        });
        return;
      }

      const nowIso = new Date().toISOString();

      const userMsg: ChatMessage = {
        id: makeId('msg'),
        role: 'user',
        content,
        createdAt: nowIso,
        status: 'complete',
      };

      const assistantMsg: ChatMessage = {
        id: makeId('msg'),
        role: 'assistant',
        content: '',
        createdAt: nowIso,
        modelId,
        status: 'streaming',
      };

      let targetId = activeScreen === 'chat' ? activeConversationId : null;
      let priorMessages: ChatMessage[] = [];

      if (targetId) {
        const existing = conversationsRef.current.find((c) => c.id === targetId);
        if (existing) {
          priorMessages = existing.messages.filter(
            (m) => m.content.trim().length > 0 && m.status !== 'error'
          );
          setConversations((prev) =>
            prev.map((c) =>
              c.id === targetId
                ? {
                    ...c,
                    modelId,
                    updatedAt: nowIso,
                    messages: [...c.messages, userMsg, assistantMsg],
                  }
                : c
            )
          );
        } else {
          targetId = null;
        }
      }

      if (!targetId) {
        const newId = makeId('conv');
        targetId = newId;
        const newConv: Conversation = {
          id: newId,
          title: generateTitleFromMessage(content),
          createdAt: nowIso,
          updatedAt: nowIso,
          modelId,
          messages: [userMsg, assistantMsg],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(newId);
        setActiveScreen('chat');
      }

      const apiHistory = [
        ...priorMessages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user' as const, content },
      ];

      await runAssistantStream(targetId, apiHistory, assistantMsg.id, modelId);
    },
    [
      isGenerating,
      availableModels,
      selectedModelId,
      activeScreen,
      activeConversationId,
      runAssistantStream,
      pushToast,
    ]
  );

  const regenerateResponse = useCallback(
    async (conversationId: string) => {
      if (isGenerating) return;
      const conv = conversationsRef.current.find((c) => c.id === conversationId);
      if (!conv || conv.messages.length === 0) return;

      const modelId =
        availableModels.find((m) => m.id === selectedModelId)?.id ??
        availableModels.find((m) => m.id === conv.modelId)?.id ??
        availableModels[0]?.id ??
        '';

      if (!modelId) {
        pushToast({
          title: 'Provider setup required',
          description: 'Configure GROQ_API_KEY and verify an available model to regenerate.',
          variant: 'warning',
        });
        return;
      }

      let baseMessages = [...conv.messages];
      if (baseMessages[baseMessages.length - 1]?.role === 'assistant') {
        baseMessages = baseMessages.slice(0, -1);
      }
      const lastUser = baseMessages[baseMessages.length - 1];
      if (!lastUser || lastUser.role !== 'user') return;

      const nowIso = new Date().toISOString();
      const assistantMsg: ChatMessage = {
        id: makeId('msg'),
        role: 'assistant',
        content: '',
        createdAt: nowIso,
        modelId,
        status: 'streaming',
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                modelId,
                updatedAt: nowIso,
                messages: [...baseMessages, assistantMsg],
              }
            : c
        )
      );

      const apiHistory = baseMessages
        .filter((m) => m.content.trim().length > 0 && m.status !== 'error')
        .map((m) => ({ role: m.role, content: m.content }));

      await runAssistantStream(conversationId, apiHistory, assistantMsg.id, modelId);
    },
    [isGenerating, availableModels, selectedModelId, runAssistantStream, pushToast]
  );

  const renameConversation = useCallback(
    (id: string, nextTitle: string) => {
      const trimmed = nextTitle.trim();
      if (!trimmed) return;
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: trimmed } : c))
      );
      pushToast({ title: 'Conversation renamed', variant: 'success' });
    },
    [pushToast]
  );

  const deleteConversation = useCallback(
    (id: string) => {
      if (activeConversationId === id) {
        if (isGenerating) stopGeneration();
        setActiveConversationId(null);
        setActiveScreen('history');
      }
      setConversations((prev) => prev.filter((c) => c.id !== id));
      pushToast({ title: 'Conversation deleted' });
    },
    [activeConversationId, isGenerating, stopGeneration, pushToast]
  );

  const clearAllConversations = useCallback(() => {
    if (isGenerating) stopGeneration();
    setConversations([]);
    setActiveConversationId(null);
    const res = localConversationStorage.clearAll();
    if (!res.ok && res.error) {
      pushToast({ title: res.error, variant: 'warning' });
      return;
    }
    pushToast({ title: 'All local conversations cleared', variant: 'success' });
  }, [isGenerating, stopGeneration, pushToast]);

  const updateSettings = useCallback((partial: Partial<SettingsState>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const resetLocalPreferences = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setSidebarCollapsed(false);
    try {
      window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
    } catch {
      // Ignore
    }
    pushToast({ title: 'Preferences reset to defaults', variant: 'success' });
  }, [pushToast]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const value: AppContextValue = {
    activeScreen,
    navigate,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    resolvedTheme,
    providerStatus,
    providerLoading,
    providerError,
    availableModels,
    isProviderConfigured,
    refreshProviderStatus,
    selectedModelId,
    setSelectedModelId,
    conversations,
    activeConversationId,
    activeConversation,
    isGenerating,
    selectConversation,
    startNewChat,
    sendMessage,
    stopGeneration,
    regenerateResponse,
    renameConversation,
    deleteConversation,
    clearAllConversations,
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
