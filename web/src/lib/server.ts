import { NextResponse } from 'next/server';

// Only accept requests addressed to the local machine (PRD bagian 5 / desain A9).
export function isLocalRequest(request: Request): boolean {
  const host = request.headers.get('host') || '';
  return host.startsWith('127.0.0.1') || host.startsWith('localhost');
}

// Write endpoints must also come from a same-origin page: browsers cannot set
// Origin to 127.0.0.1 from another site, so this blocks cross-site triggers.
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    const host = request.headers.get('host') || '';
    return parsed.host === host;
  } catch {
    return false;
  }
}

export function forbid(reason = 'Forbidden') {
  return NextResponse.json({ error: reason }, { status: 403 });
}
