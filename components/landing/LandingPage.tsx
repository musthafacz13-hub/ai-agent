'use client';

import Link from 'next/link';
import { AlertCircle, ArrowRight, RotateCcw, X } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import { HeroVisual } from '@/components/landing/HeroVisual';
import { LandingNav } from '@/components/landing/LandingNav';
import { ProductExperiencePreview } from '@/components/landing/ProductExperiencePreview';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAppState } from '@/context/AppStateContext';

const FEATURES = [
  {
    index: '01',
    title: 'Focused conversations and clean code blocks',
    description:
      'Responses stream word by word with structured Markdown, tables, blockquotes, and syntax-highlighted code blocks with one-click copy and regeneration.',
  },
  {
    index: '02',
    title: 'Organized, searchable thread history',
    description:
      'Pin ongoing discussions, archive completed work without deleting it, rename conversations inline, and search across titles and message contents via ⌘K.',
  },
  {
    index: '03',
    title: 'Verified server-side providers and models',
    description:
      'Check live provider health and choose directly from configured Groq and OpenRouter models while keeping provider keys strictly on the server.',
  },
  {
    index: '04',
    title: 'Passwordless Magic Link sign-in and reading comfort',
    description:
      'Sign in with a one-time email Magic Link via Supabase PKCE. Adjust Warm Light or Charcoal Dark themes, reading font scale, language instruction, and reduced motion.',
  },
];

export function LandingPage() {
  const { authStatus, authError, retryAuth, clearAuthNotice, settings } = useAppState();

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      <div
        id="top"
        className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)]"
      >
        <LandingNav />

        {authStatus === 'error' && authError && (
          <div className="border-b border-[var(--border-subtle)] bg-[var(--status-warning-bg)] px-4 py-2.5 sm:px-6">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
                <AlertCircle
                  size={15}
                  className="shrink-0 text-[var(--status-warning)]"
                />
                <span>{authError}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void retryAuth()}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <RotateCcw size={12} />
                  <span>Retry session</span>
                </button>
                <button
                  type="button"
                  onClick={clearAuthNotice}
                  aria-label="Dismiss session error"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        <main>
          {/* Hero Section */}
          <section className="mx-auto max-w-6xl px-4 pt-10 pb-16 sm:px-6 sm:pt-16 sm:pb-24 lg:px-8 lg:pt-20 lg:pb-28">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6">
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="text-[11px] font-medium tracking-[0.16em] text-[var(--accent)] uppercase"
                >
                  YOUR PERSONAL AI WORKSPACE
                </motion.p>

                <motion.h1
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.42,
                    delay: 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="font-serif-editorial mt-4 text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.08] font-medium tracking-[-0.02em] text-[var(--text-primary)]"
                >
                  A clearer way to think, create and get things done.
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.42,
                    delay: 0.11,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg"
                >
                  One thoughtful workspace for your ideas, conversations and everyday
                  work.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.42,
                    delay: 0.16,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
                >
                  <Link
                    href="/signin"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] bg-[var(--accent)] px-6 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <span>Get started</span>
                    <ArrowRight size={16} />
                  </Link>

                  <a
                    href="#product"
                    className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                  >
                    Explore Alder
                  </a>
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: 0.5,
                  delay: 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="lg:col-span-6"
              >
                <HeroVisual />
              </motion.div>
            </div>
          </section>

          {/* Product Introduction */}
          <section
            id="product"
            className="scroll-mt-20 border-t border-[var(--border-subtle)]"
          >
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
            >
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-5">
                  <p className="text-[11px] font-medium tracking-[0.14em] text-[var(--text-secondary)] uppercase">
                    Product
                  </p>
                  <h2 className="font-serif-editorial mt-3 text-2xl leading-snug font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
                    Built for sustained thinking, not noisy feeds.
                  </h2>
                </div>

                <div className="space-y-4 text-base leading-relaxed text-[var(--text-secondary)] lg:col-span-7">
                  <p>
                    Alder strips away toolbars, prompt templates, and clutter so you can
                    open a conversation, draft ideas, inspect code, and pick up where
                    you left off across sessions.
                  </p>
                  <p>
                    Every conversation, pin, archive state, and reading preference syncs
                    to your own authenticated workspace—protected per user and streamed
                    directly from server-side model providers.
                  </p>
                </div>
              </div>

              <div className="mt-14 grid grid-cols-1 gap-8 border-t border-[var(--border-subtle)] pt-8 sm:grid-cols-3">
                <div>
                  <h3 className="text-sm font-medium text-[var(--text-primary)]">
                    Editorial readability
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    Warm daylight and charcoal dark palettes with three reading scales.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-[var(--text-primary)]">
                    Keyboard-friendly workflow
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    Jump to search with ⌘K, toggle the sidebar with ⌘B, or start fresh
                    with ⌘⇧O.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-[var(--text-primary)]">
                    Passwordless access
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    One-time email Magic Links keep access straightforward without
                    managing another password.
                  </p>
                </div>
              </div>
            </motion.div>
          </section>

          {/* Features */}
          <section
            id="features"
            className="scroll-mt-20 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)]/45"
          >
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
            >
              <div className="max-w-2xl">
                <p className="text-[11px] font-medium tracking-[0.14em] text-[var(--text-secondary)] uppercase">
                  Features
                </p>
                <h2 className="font-serif-editorial mt-3 text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  Everything needed for focused daily work.
                </h2>
              </div>

              <div className="mt-12 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {FEATURES.map((feature) => (
                  <div
                    key={feature.index}
                    className="grid grid-cols-1 gap-4 py-7 sm:py-8 md:grid-cols-12 md:items-baseline md:gap-8"
                  >
                    <div className="font-mono-code text-xs text-[var(--accent)] md:col-span-2">
                      {feature.index}
                    </div>
                    <h3 className="text-base font-medium tracking-tight text-[var(--text-primary)] md:col-span-4">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)] md:col-span-6">
                      {feature.description}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </section>

          {/* Product Experience */}
          <section
            id="experience"
            className="scroll-mt-20 border-t border-[var(--border-subtle)]"
          >
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
            >
              <div className="mb-10 max-w-2xl sm:mb-12">
                <p className="text-[11px] font-medium tracking-[0.14em] text-[var(--text-secondary)] uppercase">
                  Workflow
                </p>
                <h2 className="font-serif-editorial mt-3 text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  From a first question to organized reference.
                </h2>
              </div>

              <ProductExperiencePreview />
            </motion.div>
          </section>

          {/* About & Final CTA */}
          <section
            id="about"
            className="scroll-mt-20 border-t border-[var(--border-subtle)] bg-[var(--bg-muted)]/45"
          >
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
            >
              <div className="grid grid-cols-1 gap-8 border-b border-[var(--border-subtle)] pb-14 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-5">
                  <p className="text-[11px] font-medium tracking-[0.14em] text-[var(--text-secondary)] uppercase">
                    About Alder
                  </p>
                  <h2 className="font-serif-editorial mt-3 text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
                    Software that stays out of your way.
                  </h2>
                </div>
                <p className="text-base leading-relaxed text-[var(--text-secondary)] lg:col-span-7">
                  Alder is designed around quiet typography, predictable controls, and
                  clear session ownership—so whether you are drafting prose, reviewing
                  technical notes, or testing an idea, the interface remains calm and
                  legible on both desktop and phone.
                </p>
              </div>

              <div className="pt-14 text-center sm:pt-16">
                <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
                  Make room for better thinking.
                </h2>
                <p className="mt-3 text-base text-[var(--text-secondary)]">
                  Your workspace starts here.
                </p>
                <div className="mt-7 flex justify-center">
                  <Link
                    href="/signin"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] bg-[var(--accent)] px-7 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <span>Get started</span>
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </motion.div>
          </section>
        </main>

        {/* Minimal Footer */}
        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-main)]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <BrandLogo size="sm" showWordmark />

            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--text-secondary)]"
            >
              <a
                href="#product"
                className="py-1 transition-colors hover:text-[var(--text-primary)]"
              >
                Product
              </a>
              <a
                href="#features"
                className="py-1 transition-colors hover:text-[var(--text-primary)]"
              >
                Features
              </a>
              <a
                href="#about"
                className="py-1 transition-colors hover:text-[var(--text-primary)]"
              >
                About
              </a>
              <Link
                href="/signin"
                className="py-1 font-medium text-[var(--text-primary)] transition-colors hover:text-[var(--accent)]"
              >
                Sign in
              </Link>
            </nav>

            <p className="text-xs text-[var(--text-tertiary)]">© 2026 Alder</p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
