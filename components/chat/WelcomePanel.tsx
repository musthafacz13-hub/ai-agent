'use client';

import { motion } from 'motion/react';
import { FolderKanban, Layers, MessageSquare } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ChatComposer } from '@/components/chat/ChatComposer';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { useAppState } from '@/context/AppStateContext';
import { designTokens } from '@/lib/tokens';

interface WelcomePanelProps {
  mode: 'home' | 'new-chat';
}

export function WelcomePanel({ mode }: WelcomePanelProps) {
  const { navigate } = useAppState();

  return (
    <div className="flex min-h-[calc(100vh-3.25rem)] flex-col justify-between py-8 sm:py-12">
      <ResponsiveContainer size="reading" className="my-auto flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: designTokens.motion.durationNormal,
            ease: designTokens.motion.easeEditorial,
          }}
          className="w-full"
        >
          <div className="mb-8 text-center">
            <div className="mb-4 flex justify-center">
              <BrandLogo size="md" showWordmark={false} />
            </div>
            <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-[32px]">
              {mode === 'home' ? 'How can I help today?' : 'New conversation'}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {mode === 'home'
                ? 'Personal AI assistant interface. Connect an AI provider to begin conversing.'
                : 'Composer ready. Connect a backend AI provider to send messages.'}
            </p>
          </div>

          <ChatComposer
            autoFocus={mode === 'new-chat'}
            placeholder="Write a message..."
          />

          <p className="mt-3 text-center text-[11px] text-[var(--text-secondary)]">
            No AI backend connected · Responses and saved history require server integration.
          </p>

          {mode === 'home' && (
            <div className="mt-10 border-t border-[var(--border-subtle)] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <MessageSquare size={14} />
                  <span>No conversations yet.</span>
                </div>

                <div className="flex items-center gap-4 text-xs">
                  <button
                    type="button"
                    onClick={() => navigate('projects')}
                    className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    <FolderKanban size={13} />
                    <span>Projects</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('artifacts')}
                    className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    <Layers size={13} />
                    <span>Artifacts</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </ResponsiveContainer>
    </div>
  );
}
