import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ProviderRequestError } from '@/lib/ai/providers/groq';
import { hasAnyConfiguredProvider, resolveProviderForModel } from '@/lib/ai/registry';
import { SUPPORTED_LANGUAGES } from '@/lib/config';

const chatRequestSchema = z.object({
  modelId: z.string().trim().min(1, 'Select an available model before sending a message.'),
  language: z.enum(SUPPORTED_LANGUAGES as [string, ...string[]]).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1, 'Message cannot be empty').max(32000),
      })
    )
    .min(1, 'At least one message is required')
    .max(60, 'Conversation context limit exceeded'),
});

export async function POST(req: NextRequest) {
  if (!hasAnyConfiguredProvider()) {
    return NextResponse.json(
      {
        error:
          'GROQ_API_KEY is not configured. Add GROQ_API_KEY to your server environment variables to enable chat.',
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request payload.' }, { status: 400 });
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid chat request.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { modelId, messages, language } = parsed.data;

  const lastMessage = messages[messages.length - 1];
  if (lastMessage.role !== 'user') {
    return NextResponse.json(
      { error: 'The final message in the request must be a user prompt.' },
      { status: 400 }
    );
  }

  let adapter;
  try {
    adapter = await resolveProviderForModel(modelId);
  } catch (err) {
    if (err instanceof ProviderRequestError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: 'Unable to verify model availability with the configured provider.' },
      { status: 502 }
    );
  }

  if (!adapter) {
    return NextResponse.json(
      {
        error: `Model "${modelId}" is not available on your configured provider. Refresh Models and select an active model.`,
      },
      { status: 400 }
    );
  }

  const systemInstruction =
    language && language !== 'English'
      ? `You are Alder, a clear, thoughtful personal AI assistant. Respond in ${language}.`
      : 'You are Alder, a clear, thoughtful personal AI assistant.';

  try {
    const stream = await adapter.streamChat({
      modelId,
      messages,
      systemInstruction,
      signal: req.signal,
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    if (req.signal.aborted) {
      return new Response(null, { status: 499 });
    }
    if (err instanceof ProviderRequestError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message =
      err instanceof Error ? err.message : 'Unexpected server error while streaming response.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
