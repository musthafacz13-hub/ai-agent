'use client';

import { MessageSquare, SquarePen } from 'lucide-react';
import { ChatComposer } from '@/components/chat/ChatComposer';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { EmptyState } from '@/components/ui/EmptyState';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';

export function ActiveConversationView() {
  const { activeConversation, startNewChat } = useAppState();

  if (!activeConversation) {
    return (
      <ResponsiveContainer size="reading" className="py-12 sm:py-16">
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet."
          description="Conversations will appear here once an AI backend is connected and you start a thread."
          action={
            <button
              type="button"
              onClick={() => startNewChat()}
              className="inline-flex items-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <SquarePen size={14} />
              <span>Open new chat</span>
            </button>
          }
        />
      </ResponsiveContainer>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-3.25rem)] flex-col">
      <div className="flex-1 py-6 sm:py-8">
        <ResponsiveContainer size="reading">
          <div className="space-y-7">
            {activeConversation.messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
          </div>
        </ResponsiveContainer>
      </div>

      <div className="sticky bottom-0 z-20 border-t border-[var(--border-subtle)] bg-[var(--bg-main)]/95 py-3 backdrop-blur-sm sm:py-4">
        <ResponsiveContainer size="reading">
          <ChatComposer placeholder="Reply in this conversation..." />
        </ResponsiveContainer>
      </div>
    </div>
  );
}
