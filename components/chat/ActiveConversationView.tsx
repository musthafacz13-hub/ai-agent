'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, MessageSquare, SquarePen } from 'lucide-react';
import { ChatComposer } from '@/components/chat/ChatComposer';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { EmptyState } from '@/components/ui/EmptyState';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';

export function ActiveConversationView() {
  const { activeConversation, startNewChat, regenerateResponse, isGenerating } = useAppState();
  const bottomRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);
  const [showJumpButton, setShowJumpButton] = useState(false);

  const checkNearBottom = useCallback(() => {
    const threshold = 120;
    const distance =
      document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
    const nearBottom = distance <= threshold;
    autoScrollRef.current = nearBottom;
    setShowJumpButton(!nearBottom);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', checkNearBottom, { passive: true });
    return () => window.removeEventListener('scroll', checkNearBottom);
  }, [checkNearBottom]);

  const lastMessage = activeConversation?.messages[activeConversation.messages.length - 1];
  const lastContentLength = lastMessage?.content.length ?? 0;

  useEffect(() => {
    if (autoScrollRef.current) {
      bottomRef.current?.scrollIntoView({
        behavior: isGenerating ? 'auto' : 'smooth',
        block: 'end',
      });
    }
  }, [activeConversation?.messages.length, lastContentLength, isGenerating]);

  const scrollToBottom = () => {
    autoScrollRef.current = true;
    setShowJumpButton(false);
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  if (!activeConversation) {
    return (
      <ResponsiveContainer size="reading" className="py-10 sm:py-14">
        <EmptyState
          icon={MessageSquare}
          title="No conversation selected."
          description="Select a saved conversation from History or start a new one."
          action={
            <button
              type="button"
              onClick={() => startNewChat()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <SquarePen size={14} />
              <span>New chat</span>
            </button>
          }
        />
      </ResponsiveContainer>
    );
  }

  let lastAssistantId: string | null = null;
  for (let i = activeConversation.messages.length - 1; i >= 0; i--) {
    if (activeConversation.messages[i].role === 'assistant') {
      lastAssistantId = activeConversation.messages[i].id;
      break;
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] w-full min-w-0 flex-col">
      <div className="min-w-0 flex-1 py-5 sm:py-8">
        <ResponsiveContainer size="reading">
          <div className="space-y-6 sm:space-y-7">
            {activeConversation.messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isLastAssistant={msg.id === lastAssistantId}
                onRegenerate={() => void regenerateResponse(activeConversation.id)}
              />
            ))}
          </div>
          <div ref={bottomRef} className="h-4" />
        </ResponsiveContainer>
      </div>

      <div className="sticky bottom-0 z-20 border-t border-[var(--border-subtle)] bg-[var(--bg-main)]/95 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:py-4">
        <ResponsiveContainer size="reading" className="relative">
          {showJumpButton && (
            <div className="mb-2 flex justify-center">
              <button
                type="button"
                onClick={scrollToBottom}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-sm)] transition-colors hover:bg-[var(--bg-hover)]"
              >
                <ArrowDown size={13} />
                <span>Jump to latest</span>
              </button>
            </div>
          )}
          <ChatComposer placeholder="Reply..." />
        </ResponsiveContainer>
      </div>
    </div>
  );
}
