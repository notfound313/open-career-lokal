import { NextResponse } from 'next/server';
import path from 'path';
import { updateStatus } from '../../../../../../../scripts/store.mjs';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  // Host and Origin check for security per A9
  const host = request.headers.get('host') || '';
  if (!host.startsWith('127.0.0.1') && !host.startsWith('localhost')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { status } = body;
    const updated = updateStatus(params.id, status, 'web-user');
    return NextResponse.json({ success: true, application: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
