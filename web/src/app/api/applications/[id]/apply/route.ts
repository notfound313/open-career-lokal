import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import yaml from 'js-yaml';
import { getApplicationById } from '@/lib/store';
import { updateStatus, calculateHash } from '../../../../../../../scripts/store.mjs';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const host = request.headers.get('host') || '';
  if (!host.startsWith('127.0.0.1') && !host.startsWith('localhost')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const app = getApplicationById(params.id);
  if (!app) {
    return NextResponse.json({ error: 'Lamaran tidak ditemukan' }, { status: 404 });
  }

  if (app.status !== 'reviewed') {
    return NextResponse.json({ error: 'Hanya lamaran berstatus reviewed yang dapat di-apply' }, { status: 400 });
  }

  // Check hash
  const currentHash = calculateHash(app);
  if (app.review?.hash && app.review.hash !== currentHash) {
    return NextResponse.json({ error: 'CV, cover letter, atau draf berubah setelah direview. Persetujuan batal.' }, { status: 400 });
  }

  try {
    updateStatus(params.id, 'applying', 'web-user');
    // In local system, trigger apply agent or open browser
    // Return 202 Accepted
    return NextResponse.json({ success: true, message: 'Proses apply dimulai, silakan pantau browser.' }, { status: 202 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
