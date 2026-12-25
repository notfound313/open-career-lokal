import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { getPipelineInbox, getRootDir, getApplicationById } from '@/lib/store';
import { jobIdFor } from '@/lib/jobs';
import { updateStatus } from '../../../../../../scripts/store.mjs';

function isLocal(request: Request) {
  const host = request.headers.get('host') || '';
  return host.startsWith('127.0.0.1') || host.startsWith('localhost');
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  if (!isLocal(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const action = body.action;
    if (action !== 'skip' && action !== 'restore') {
      return NextResponse.json({ error: 'Aksi harus skip atau restore' }, { status: 400 });
    }

    // Job list item: lives in data/pipeline.md, skip toggles [ ] <-> [x]
    const inbox = getPipelineInbox();
    const item = inbox.find(i => jobIdFor(i) === params.id);
    if (item) {
      const pipelineFile = path.join(getRootDir(), 'data', 'pipeline.md');
      const lines = fs.readFileSync(pipelineFile, 'utf-8').split('\n');
      const updated = lines.map(line => {
        const m = line.match(/^- \[( |x)\] (.*?) \| (.*?) \| (.*?) \| (.*?) \| (.*?) \| (.*?)$/);
        if (!m) return line;
        const candidate = {
          url: m[2].trim(),
          perusahaan: m[3].trim(),
          posisi: m[4].trim(),
          lokasi: m[5].trim(),
          sumber: m[6].trim(),
          tanggal: m[7].trim(),
        };
        if (jobIdFor(candidate) !== params.id) return line;
        const mark = action === 'skip' ? 'x' : ' ';
        return line.replace(/^- \[( |x)\]/, `- [${mark}]`);
      });
      const tmp = `${pipelineFile}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      fs.writeFileSync(tmp, updated.join('\n'), 'utf-8');
      fs.renameSync(tmp, pipelineFile);
      return NextResponse.json({ success: true, id: params.id, action });
    }

    // Application item: skip / restore via store.mjs
    const app = getApplicationById(params.id);
    if (!app) {
      return NextResponse.json({ error: 'Lowongan tidak ditemukan' }, { status: 404 });
    }
    const status = action === 'skip' ? 'skipped' : 'evaluated';
    const updated = updateStatus(params.id, status, 'web-user');
    return NextResponse.json({ success: true, application: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
