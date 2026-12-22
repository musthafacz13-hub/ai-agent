import { NextResponse } from 'next/server';
import { getProviderStatus } from '@/lib/ai/registry';

export const dynamic = 'force-dynamic';

export async function GET() {
  const status = await getProviderStatus();
  return NextResponse.json(status);
}
