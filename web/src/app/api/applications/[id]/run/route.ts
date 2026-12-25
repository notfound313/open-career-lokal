import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getApplicationById } from '@/lib/store';
import { isLocalRequest, forbid } from '@/lib/server';
import { updateStatus } from '../../../../../../../scripts/store.mjs';

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  if (!isLocalRequest(request)) return forbid();
  if (!ID_RE.test(params.id)) return forbid('ID tidak valid');

  let app: any = getApplicationById(params.id);
  if (!app) {
    return NextResponse.json({ error: 'Lamaran tidak ditemukan' }, { status: 404 });
  }

  const rootDir = path.resolve(process.cwd(), '..');
  const logPath = path.join(rootDir, 'data', 'runs', `${params.id}.log`);
  let log = '';
  if (fs.existsSync(logPath)) {
    log = fs.readFileSync(logPath, 'utf-8');
  }

  // Desain A7: proses yang mati saat `applying` diubah ke `needs_action` saat web dibuka.
  if (app.status === 'applying' && !app.apply_run?.status) {
    try {
      app = updateStatus(params.id, 'needs_action', 'apply');
    } catch {
      // biarkan status apa adanya; endpoint tetap mengembalikan data
    }
  }

  return NextResponse.json({
    id: params.id,
    status: app.status,
    run: app.apply_run || null,
    log,
  });
}
