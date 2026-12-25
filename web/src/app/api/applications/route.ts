import { NextResponse } from 'next/server';
import { getAllApplications } from '@/lib/store';

export async function GET(request: Request) {
  const host = request.headers.get('host') || '';
  if (!host.startsWith('127.0.0.1') && !host.startsWith('localhost')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const applications = getAllApplications();
    return NextResponse.json({ success: true, applications });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
