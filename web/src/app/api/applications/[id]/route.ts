import { NextResponse } from 'next/server';
import { getApplicationById } from '@/lib/store';
import fs from 'fs';
import path from 'path';

export async function GET(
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

  // Load interview markdown file if exists
  let interviewContent = '';
  const interviewFilePath = path.join(process.cwd(), '..', 'interview', `${params.id}.md`);
  if (fs.existsSync(interviewFilePath)) {
    interviewContent = fs.readFileSync(interviewFilePath, 'utf-8');
  } else {
    const localInterviewPath = path.join(process.cwd(), 'interview', `${params.id}.md`);
    if (fs.existsSync(localInterviewPath)) {
      interviewContent = fs.readFileSync(localInterviewPath, 'utf-8');
    }
  }

  return NextResponse.json({ success: true, application: { ...app, interviewContent } });
}

