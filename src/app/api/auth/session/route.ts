import { NextResponse } from 'next/server';
import { isServerAuthenticated } from '@/lib/server-auth';

export async function GET() {
  const authenticated = await isServerAuthenticated();
  return NextResponse.json({ authenticated });
}
