'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEFAULT_SETTINGS, UI_PREFERENCES_STORAGE_KEY } from '@/lib/config';
import { useSystemPrefersDark } from '@/lib/use-hydrated';
import { generateTitleFromMessage } from '@/lib/storage/conversations';
import { restoreAuthSession, signOutSession } from '@/lib/supabase/auth';
import { getCallbackNoticeFromQueryParam } from '@/lib/supabase/auth-helpers';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import {
  clearAllConversationRows,
  createConversationRow,
  deleteConversationRow,
  deleteMessageRow,
  listConversationsWithMessages,
  updateConversationRow,
  upsertMessageRow,
} from '@/lib/supabase/repositories/conversations';
import { ensureProfile } from '@/lib/supabase/repositories/profiles';
import { loadUserSettings, saveUserSettings } from '@/lib/supabase/repositories/settings';
import {
  AuthStatus,
  ChatMessage,
  Conversation,
  ProviderId,
  ProviderModel,
  ProviderStatusResponse,
  ScreenId,
  SettingsState,
  StorageBackend,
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

  // Supabase auth & persistence status (Magic Link authentication + legacy anonymous continuity)
  authStatus: AuthStatus;
  authError: string | null;
  authEmail: string | null;
  isAnonymousUser: boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  proceedToSignIn: () => void;
  signOut: () => Promise<void>;
  storageBackend: StorageBackend;
  dataLoading: boolean;
  retryAuth: () => Promise<void>;

  // Provider & model status (verified from server)
  providerStatus: ProviderStatusResponse | null;
  providerLoading: boolean;
  providerError: string | null;
  availableModels: ProviderModel[];
  isProviderConfigured: boolean;
  refreshProviderStatus: () => Promise<void>;
  selectedModelId: string;
  selectedProviderId: ProviderId | null;
  setSelectedModel: (modelId: string, providerId?: ProviderId) => void;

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
  togglePinConversation: (id: string) => void;
  toggleArchiveConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  clearAllConversations: () => void;

  // Settings
  settings: SettingsState;
  updateSettings: (partial: Partial<SettingsState>) => void;
  resetPreferences: () => void;

  // Toasts
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppStateContext = createContext<AppContextValue | null>(null);

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // RFC 4122 v4 fallback for environments without crypto.randomUUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

function sortConversations(list: Conversation[]): Conversation[] {
  return [...list].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

interface ActiveStreamMeta {
  controller: AbortController;
  conversationId: string;
  assistantMsgId: string;
  modelId: string;
  providerId?: ProviderId;
  createdAt: string;
  getContent: () => string;
  markFinalized: () => boolean;
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const systemPrefersDark = useSystemPrefersDark();

  const [authStatus, setAuthStatus] = useState<AuthStatus>('initializing');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [isAnonymousUser, setIsAnonymousUser] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  const [providerStatus, setProviderStatus] = useState<ProviderStatusResponse | null>(null);
  const [providerLoading, setProviderLoading] = useState(true);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const [selectedProviderId, setSelectedProviderId] = useState<ProviderId | null>(null);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const [settings, setSettings] = useState<SettingsState>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [uiHydrated, setUiHydrated] = useState(false);

  const activeStreamRef = useRef<ActiveStreamMeta | null>(null);
  const conversationsRef = useRef<Conversation[]>([]);
  const settingsRef = useRef<SettingsState>(DEFAULT_SETTINGS);
  const authUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    authUserIdRef.current = authUserId;
  }, [authUserId]);

  const storageBackend: StorageBackend =
    authStatus === 'authenticated' ? 'supabase' : 'unconfigured';

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = makeUuid();
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const availableModels = useMemo(
    () =>
      providerStatus?.providers
        .filter((p) => p.configured)
        .flatMap((p) => p.models) ?? [],
    [providerStatus]
  );

  const isProviderConfigured = availableModels.length > 0;

  const setSelectedModel = useCallback(
    (modelId: string, providerId?: ProviderId) => {
      setSelectedModelId(modelId);
      if (providerId) {
        setSelectedProviderId(providerId);
        return;
      }
      const match = availableModels.find((m) => m.id === modelId);
      setSelectedProviderId(match?.providerId ?? null);
    },
    [availableModels]
  );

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

      setSelectedModelId((prevModelId) => {
        const currentMatch = prevModelId
          ? liveModels.find((m) => m.id === prevModelId)
          : undefined;
        if (currentMatch) {
          setSelectedProviderId(currentMatch.providerId);
          return currentMatch.id;
        }
        const defaultMatch = data.defaultModelId
          ? liveModels.find((m) => m.id === data.defaultModelId)
          : liveModels[0];
        setSelectedProviderId(defaultMatch?.providerId ?? null);
        return defaultMatch?.id ?? '';
      });
    } catch (err) {
      setProviderError(err instanceof Error ? err.message : 'Unable to reach server.');
    } finally {
      setProviderLoading(false);
    }
  }, []);

  const hydrateUserData = useCallback(
    async (userId: string) => {
      setDataLoading(true);
      try {
        // Ensure profile row exists without overwriting existing profile fields
        const profileRes = await ensureProfile(userId);
        if (!profileRes.ok && profileRes.error) {
          pushToast({ title: profileRes.error, variant: 'warning' });
        }

        // Load settings without overwriting saved DB values with defaults on init
        const [settingsRes, convRes] = await Promise.all([
          loadUserSettings(userId),
          listConversationsWithMessages(userId, { limit: 100, offset: 0 }),
        ]);

        if (settingsRes.ok && settingsRes.data) {
          setSettings(settingsRes.data);
        } else if (!settingsRes.ok && settingsRes.error) {
          pushToast({ title: settingsRes.error, variant: 'warning' });
        }

        if (convRes.ok) {
          setConversations(sortConversations(convRes.data));
        } else if (convRes.error) {
          pushToast({ title: convRes.error, variant: 'warning' });
        }
      } finally {
        setDataLoading(false);
      }
    },
    [pushToast]
  );

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
    setAuthError(null);
  }, []);

  const proceedToSignIn = useCallback(() => {
    setAuthError(null);
    setAuthStatus('unauthenticated');
  }, []);

  const initializeAuth = useCallback(async () => {
    setAuthStatus('initializing');
    setAuthError(null);

    const result = await restoreAuthSession();
    if (result.status === 'authenticated' && result.userId) {
      authUserIdRef.current = result.userId;
      setAuthUserId(result.userId);
      setAuthEmail(result.email);
      setIsAnonymousUser(result.isAnonymous);
      setAuthStatus('authenticated');
      setAuthError(null);
      await Promise.all([hydrateUserData(result.userId), refreshProviderStatus()]);
      return;
    }

    authUserIdRef.current = null;
    setAuthUserId(null);
    setAuthEmail(null);
    setIsAnonymousUser(false);
    setConversations([]);
    setActiveConversationId(null);
    setAuthStatus(result.status);
    setAuthError(result.error);
  }, [hydrateUserData, refreshProviderStatus]);

  // Restore UI-only preferences (sidebar collapse) after mount
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(UI_PREFERENCES_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            sidebarCollapsed?: boolean;
          };
          if (parsed.sidebarCollapsed !== undefined) {
            setSidebarCollapsed(Boolean(parsed.sidebarCollapsed));
          }
        }
      } catch {
        // Ignore malformed UI state
      }
      setUiHydrated(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  // Persist UI-only preferences
  useEffect(() => {
    if (!uiHydrated) return;
    try {
      window.localStorage.setItem(
        UI_PREFERENCES_STORAGE_KEY,
        JSON.stringify({ sidebarCollapsed })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [sidebarCollapsed, uiHydrated]);

  // Restore Supabase session (without auto-creating anonymous users) after mount
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const url = new URL(window.location.href);
        const callbackErr = getCallbackNoticeFromQueryParam(url.searchParams.get('auth_error'));
        if (callbackErr) {
          setAuthNotice(callbackErr);
          url.searchParams.delete('auth_error');
          window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
        }
      } catch {
        // Ignore URL parsing errors
      }
      void initializeAuth();
    }, 0);
    return () => window.clearTimeout(id);
  }, [initializeAuth]);

  // Listen for session sign-in, email linking, token refresh, or sign-out events
  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) return;

    const { data: subscription } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        if (activeStreamRef.current) {
          activeStreamRef.current.controller.abort();
          activeStreamRef.current = null;
          setIsGenerating(false);
        }
        authUserIdRef.current = null;
        setAuthUserId(null);
        setAuthEmail(null);
        setIsAnonymousUser(false);
        setConversations([]);
        setActiveConversationId(null);
        setActiveScreen('home');
        setSettings(DEFAULT_SETTINGS);
        setAuthStatus('unauthenticated');
        setAuthError(null);
      } else if (
        (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') &&
        session?.user?.id
      ) {
        const prevUserId = authUserIdRef.current;
        const nextUserId = session.user.id;
        authUserIdRef.current = nextUserId;
        setAuthUserId(nextUserId);
        setAuthEmail(session.user.email ?? null);
        setIsAnonymousUser(Boolean(session.user.is_anonymous));
        setAuthStatus('authenticated');
        setAuthError(null);
        setAuthNotice(null);

        if (prevUserId !== nextUserId) {
          void hydrateUserData(nextUserId);
          void refreshProviderStatus();
        }
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [hydrateUserData, refreshProviderStatus]);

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

  const persistAssistantMessage = useCallback(
    async (
      conversationId: string,
      message: ChatMessage
    ) => {
      const userId = authUserIdRef.current;
      if (!userId) return;

      const res = await upsertMessageRow(userId, conversationId, message);
      if (!res.ok && res.error) {
        pushToast({
          title: 'Failed to save reply to database',
          description: res.error,
          variant: 'warning',
        });
      }
    },
    [pushToast]
  );

  const stopGeneration = useCallback(() => {
    const active = activeStreamRef.current;
    if (!active) {
      setIsGenerating(false);
      return;
    }

    activeStreamRef.current = null;
    active.controller.abort();
    setIsGenerating(false);

    const partialContent = active.getContent();
    const shouldFinalize = active.markFinalized();

    setConversations((prev) =>
      prev.map((c) =>
        c.id === active.conversationId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === active.assistantMsgId
                  ? {
                      ...m,
                      content: partialContent,
                      status: partialContent.trim().length > 0 ? 'complete' : 'error',
                      error:
                        partialContent.trim().length > 0
                          ? undefined
                          : 'Generation stopped before any text was received.',
                    }
                  : m
              ),
            }
          : c
      )
    );

    if (shouldFinalize) {
      const finalizedMsg: ChatMessage = {
        id: active.assistantMsgId,
        role: 'assistant',
        content: partialContent,
        createdAt: active.createdAt,
        modelId: active.modelId,
        providerId: active.providerId,
        status: partialContent.trim().length > 0 ? 'complete' : 'error',
        error:
          partialContent.trim().length > 0
            ? undefined
            : 'Generation stopped before any text was received.',
      };
      void persistAssistantMessage(active.conversationId, finalizedMsg);
    }
  }, [persistAssistantMessage]);

  const signOut = useCallback(async () => {
    if (activeStreamRef.current) {
      stopGeneration();
    }
    await signOutSession();
    authUserIdRef.current = null;
    setAuthUserId(null);
    setAuthEmail(null);
    setIsAnonymousUser(false);
    setConversations([]);
    setActiveConversationId(null);
    setActiveScreen('home');
    setMobileDrawerOpen(false);
    setSettings(DEFAULT_SETTINGS);
    setAuthError(null);
    setAuthNotice(null);
    setAuthStatus('unauthenticated');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    pushToast({ title: 'Signed out' });
  }, [pushToast, stopGeneration]);

  const runAssistantStream = useCallback(
    async (
      conversationId: string,
      historyForApi: Array<{ role: 'user' | 'assistant'; content: string }>,
      assistantMsg: ChatMessage,
      modelId: string,
      providerId?: ProviderId
    ) => {
      if (activeStreamRef.current) {
        stopGeneration();
      }

      const controller = new AbortController();
      let accumulatedContent = '';
      let finalized = false;

      const markFinalized = () => {
        if (finalized) return false;
        finalized = true;
        return true;
      };

      activeStreamRef.current = {
        controller,
        conversationId,
        assistantMsgId: assistantMsg.id,
        modelId,
        providerId,
        createdAt: assistantMsg.createdAt,
        getContent: () => accumulatedContent,
        markFinalized,
      };
      setIsGenerating(true);

      const updateAssistantUi = (updater: (msg: ChatMessage) => ChatMessage) => {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  updatedAt: new Date().toISOString(),
                  messages: c.messages.map((m) =>
                    m.id === assistantMsg.id ? updater(m) : m
                  ),
                }
              : c
          )
        );
      };

      const finalizeAssistant = async (
        status: 'complete' | 'error',
        errorMessage?: string
      ) => {
        if (!markFinalized()) return;
        const finalMsg: ChatMessage = {
          ...assistantMsg,
          content: accumulatedContent,
          status,
          error: errorMessage,
        };
        updateAssistantUi(() => finalMsg);
        await persistAssistantMessage(conversationId, finalMsg);
      };

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            providerId,
            modelId,
            language: settingsRef.current.language,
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
          await finalizeAssistant('error', errText);
          return;
        }

        if (!res.body) {
          await finalizeAssistant('error', 'Server returned an empty response stream.');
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
                accumulatedContent += event.text;
                const snapshot = accumulatedContent;
                updateAssistantUi((m) => ({
                  ...m,
                  content: snapshot,
                }));
              } else if (event.type === 'error') {
                await finalizeAssistant('error', event.message || 'Streaming interrupted.');
                return;
              } else if (event.type === 'done') {
                await finalizeAssistant('complete');
                return;
              }
            } catch {
              // Ignore malformed SSE chunk
            }
          }
        }

        await finalizeAssistant('complete');
      } catch (err) {
        if (controller.signal.aborted) {
          const finalStatus = accumulatedContent.trim().length > 0 ? 'complete' : 'error';
          const finalError =
            finalStatus === 'error'
              ? 'Generation stopped before any text was received.'
              : undefined;
          await finalizeAssistant(finalStatus, finalError);
          return;
        }
        const message =
          err instanceof Error ? err.message : 'Network error while streaming response.';
        await finalizeAssistant('error', message);
      } finally {
        if (activeStreamRef.current?.controller === controller) {
          activeStreamRef.current = null;
        }
        setIsGenerating(false);
      }
    },
    [persistAssistantMessage, stopGeneration]
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const content = rawText.trim();
      if (!content || isGenerating) return;

      const selectedModel =
        availableModels.find((m) => m.id === selectedModelId) ?? availableModels[0];

      if (!selectedModel) {
        pushToast({
          title: 'Provider setup required',
          description:
            'Configure GROQ_API_KEY or OPENROUTER_API_KEY and select an available model first.',
          variant: 'warning',
        });
        return;
      }

      const modelId = selectedModel.id;
      const providerId = selectedModel.providerId;
      const nowIso = new Date().toISOString();
      const assistantCreatedAt = new Date(Date.now() + 1).toISOString();

      const userMsg: ChatMessage = {
        id: makeUuid(),
        role: 'user',
        content,
        createdAt: nowIso,
        status: 'complete',
      };

      const assistantMsg: ChatMessage = {
        id: makeUuid(),
        role: 'assistant',
        content: '',
        createdAt: assistantCreatedAt,
        modelId,
        providerId,
        status: 'streaming',
      };

      let targetId = activeScreen === 'chat' ? activeConversationId : null;
      let priorMessages: ChatMessage[] = [];
      let createdNewConv: Conversation | null = null;

      if (targetId) {
        const existing = conversationsRef.current.find((c) => c.id === targetId);
        if (existing) {
          priorMessages = existing.messages.filter(
            (m) => m.content.trim().length > 0 && m.status !== 'error'
          );
          setConversations((prev) =>
            sortConversations(
              prev.map((c) =>
                c.id === targetId
                  ? {
                      ...c,
                      modelId,
                      providerId,
                      updatedAt: nowIso,
                      messages: [...c.messages, userMsg, assistantMsg],
                    }
                  : c
              )
            )
          );
        } else {
          targetId = null;
        }
      }

      if (!targetId) {
        const newId = makeUuid();
        targetId = newId;
        createdNewConv = {
          id: newId,
          title: generateTitleFromMessage(content),
          createdAt: nowIso,
          updatedAt: nowIso,
          modelId,
          providerId,
          isPinned: false,
          isArchived: false,
          messages: [userMsg, assistantMsg],
        };
        setConversations((prev) => sortConversations([createdNewConv!, ...prev]));
        setActiveConversationId(newId);
        setActiveScreen('chat');
      }

      // Persist conversation, user message, and initial pending assistant row before streaming
      const userId = authUserIdRef.current;
      if (userId) {
        if (createdNewConv) {
          const convRes = await createConversationRow(userId, createdNewConv);
          if (!convRes.ok && convRes.error) {
            pushToast({ title: 'Could not save conversation', description: convRes.error, variant: 'warning' });
          }
        } else {
          void updateConversationRow(userId, targetId, { modelId });
        }

        const userMsgRes = await upsertMessageRow(userId, targetId, userMsg);
        if (!userMsgRes.ok && userMsgRes.error) {
          pushToast({ title: 'Could not save message', description: userMsgRes.error, variant: 'warning' });
        }

        await upsertMessageRow(userId, targetId, assistantMsg);
      }

      const apiHistory = [
        ...priorMessages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user' as const, content },
      ];

      await runAssistantStream(targetId, apiHistory, assistantMsg, modelId, providerId);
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

      const selectedModel =
        availableModels.find((m) => m.id === selectedModelId) ??
        availableModels.find((m) => m.id === conv.modelId) ??
        availableModels[0];

      if (!selectedModel) {
        pushToast({
          title: 'Provider setup required',
          description:
            'Configure GROQ_API_KEY or OPENROUTER_API_KEY and verify an available model to regenerate.',
          variant: 'warning',
        });
        return;
      }

      const modelId = selectedModel.id;
      const providerId = selectedModel.providerId;

      let baseMessages = [...conv.messages];
      const removedAssistant =
        baseMessages[baseMessages.length - 1]?.role === 'assistant'
          ? baseMessages[baseMessages.length - 1]
          : null;
      if (removedAssistant) {
        baseMessages = baseMessages.slice(0, -1);
      }

      const lastUser = baseMessages[baseMessages.length - 1];
      if (!lastUser || lastUser.role !== 'user') return;

      const nowIso = new Date().toISOString();
      const assistantMsg: ChatMessage = {
        id: makeUuid(),
        role: 'assistant',
        content: '',
        createdAt: nowIso,
        modelId,
        providerId,
        status: 'streaming',
      };

      setConversations((prev) =>
        sortConversations(
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  modelId,
                  providerId,
                  updatedAt: nowIso,
                  messages: [...baseMessages, assistantMsg],
                }
              : c
          )
        )
      );

      const userId = authUserIdRef.current;
      if (userId) {
        if (removedAssistant) {
          void deleteMessageRow(userId, removedAssistant.id);
        }
        void updateConversationRow(userId, conversationId, { modelId });
        await upsertMessageRow(userId, conversationId, assistantMsg);
      }

      const apiHistory = baseMessages
        .filter((m) => m.content.trim().length > 0 && m.status !== 'error')
        .map((m) => ({ role: m.role, content: m.content }));

      await runAssistantStream(conversationId, apiHistory, assistantMsg, modelId, providerId);
    },
    [isGenerating, availableModels, selectedModelId, runAssistantStream, pushToast]
  );

  const renameConversation = useCallback(
    (id: string, nextTitle: string) => {
      const trimmed = nextTitle.trim();
      if (!trimmed) return;

      const previous = conversationsRef.current;
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: trimmed } : c))
      );

      const userId = authUserIdRef.current;
      if (!userId) {
        pushToast({ title: 'Conversation renamed', variant: 'success' });
        return;
      }

      void updateConversationRow(userId, id, { title: trimmed }).then((res) => {
        if (!res.ok) {
          setConversations(previous);
          pushToast({
            title: 'Failed to rename conversation',
            description: res.error,
            variant: 'warning',
          });
          return;
        }
        pushToast({ title: 'Conversation renamed', variant: 'success' });
      });
    },
    [pushToast]
  );

  const togglePinConversation = useCallback(
    (id: string) => {
      const target = conversationsRef.current.find((c) => c.id === id);
      if (!target) return;

      const nextPinned = !target.isPinned;
      const previous = conversationsRef.current;

      setConversations((prev) =>
        sortConversations(
          prev.map((c) => (c.id === id ? { ...c, isPinned: nextPinned } : c))
        )
      );

      const userId = authUserIdRef.current;
      if (!userId) {
        pushToast({ title: nextPinned ? 'Pinned conversation' : 'Unpinned conversation' });
        return;
      }

      void updateConversationRow(userId, id, { isPinned: nextPinned }).then((res) => {
        if (!res.ok) {
          setConversations(previous);
          pushToast({
            title: 'Failed to update pin status',
            description: res.error,
            variant: 'warning',
          });
          return;
        }
        pushToast({ title: nextPinned ? 'Pinned conversation' : 'Unpinned conversation' });
      });
    },
    [pushToast]
  );

  const toggleArchiveConversation = useCallback(
    (id: string) => {
      const target = conversationsRef.current.find((c) => c.id === id);
      if (!target) return;

      const nextArchived = !target.isArchived;
      const previous = conversationsRef.current;

      setConversations((prev) =>
        sortConversations(
          prev.map((c) => (c.id === id ? { ...c, isArchived: nextArchived } : c))
        )
      );

      if (nextArchived && activeConversationId === id) {
        setActiveConversationId(null);
        setActiveScreen('history');
      }

      const userId = authUserIdRef.current;
      if (!userId) {
        pushToast({ title: nextArchived ? 'Conversation archived' : 'Conversation restored' });
        return;
      }

      void updateConversationRow(userId, id, { isArchived: nextArchived }).then((res) => {
        if (!res.ok) {
          setConversations(previous);
          pushToast({
            title: 'Failed to update archive status',
            description: res.error,
            variant: 'warning',
          });
          return;
        }
        pushToast({ title: nextArchived ? 'Conversation archived' : 'Conversation restored' });
      });
    },
    [activeConversationId, pushToast]
  );

  const deleteConversation = useCallback(
    (id: string) => {
      const previous = conversationsRef.current;
      const previousActiveId = activeConversationId;
      const previousScreen = activeScreen;

      if (activeConversationId === id) {
        if (isGenerating) stopGeneration();
        setActiveConversationId(null);
        setActiveScreen('history');
      }
      setConversations((prev) => prev.filter((c) => c.id !== id));

      const userId = authUserIdRef.current;
      if (!userId) {
        pushToast({ title: 'Conversation deleted' });
        return;
      }

      void deleteConversationRow(userId, id).then((res) => {
        if (!res.ok) {
          setConversations(previous);
          setActiveConversationId(previousActiveId);
          setActiveScreen(previousScreen);
          pushToast({
            title: 'Failed to delete conversation',
            description: res.error,
            variant: 'warning',
          });
          return;
        }
        pushToast({ title: 'Conversation deleted' });
      });
    },
    [activeConversationId, activeScreen, isGenerating, stopGeneration, pushToast]
  );

  const clearAllConversations = useCallback(() => {
    const previous = conversationsRef.current;
    if (isGenerating) stopGeneration();
    setConversations([]);
    setActiveConversationId(null);

    const userId = authUserIdRef.current;
    if (!userId) {
      pushToast({ title: 'All session conversations cleared', variant: 'success' });
      return;
    }

    void clearAllConversationRows(userId).then((res) => {
      if (!res.ok) {
        setConversations(previous);
        pushToast({
          title: 'Failed to clear conversations',
          description: res.error,
          variant: 'warning',
        });
        return;
      }
      pushToast({ title: 'All conversations cleared', variant: 'success' });
    });
  }, [isGenerating, stopGeneration, pushToast]);

  const updateSettings = useCallback(
    (partial: Partial<SettingsState>) => {
      const previous = settingsRef.current;
      const next: SettingsState = { ...previous, ...partial };
      setSettings(next);

      const userId = authUserIdRef.current;
      if (!userId) return;

      void saveUserSettings(userId, next).then((res) => {
        if (!res.ok) {
          setSettings(previous);
          pushToast({
            title: 'Failed to save settings',
            description: res.error,
            variant: 'warning',
          });
        }
      });
    },
    [pushToast]
  );

  const resetPreferences = useCallback(() => {
    const previous = settingsRef.current;
    setSettings(DEFAULT_SETTINGS);
    setSidebarCollapsed(false);
    try {
      window.localStorage.removeItem(UI_PREFERENCES_STORAGE_KEY);
    } catch {
      // Ignore
    }

    const userId = authUserIdRef.current;
    if (!userId) {
      pushToast({ title: 'Preferences reset to defaults', variant: 'success' });
      return;
    }

    void saveUserSettings(userId, DEFAULT_SETTINGS).then((res) => {
      if (!res.ok) {
        setSettings(previous);
        pushToast({
          title: 'Failed to reset settings in database',
          description: res.error,
          variant: 'warning',
        });
        return;
      }
      pushToast({ title: 'Preferences reset to defaults', variant: 'success' });
    });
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
    authStatus,
    authError,
    authEmail,
    isAnonymousUser,
    authNotice,
    clearAuthNotice,
    proceedToSignIn,
    signOut,
    storageBackend,
    dataLoading,
    retryAuth: initializeAuth,
    providerStatus,
    providerLoading,
    providerError,
    availableModels,
    isProviderConfigured,
    refreshProviderStatus,
    selectedModelId,
    selectedProviderId,
    setSelectedModel,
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
    togglePinConversation,
    toggleArchiveConversation,
    deleteConversation,
    clearAllConversations,
    settings,
    updateSettings,
    resetPreferences,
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
