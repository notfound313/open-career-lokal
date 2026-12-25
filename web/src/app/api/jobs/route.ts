import { NextResponse } from 'next/server';
import { getJobList } from '@/lib/jobs';

export async function GET(request: Request) {
  const host = request.headers.get('host') || '';
  if (!host.startsWith('127.0.0.1') && !host.startsWith('localhost')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  return NextResponse.json({ jobs: getJobList() });
}
