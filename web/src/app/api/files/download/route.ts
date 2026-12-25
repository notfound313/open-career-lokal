import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

export async function GET(request: Request) {
  const host = request.headers.get('host') || '';
  if (!host.startsWith('127.0.0.1') && !host.startsWith('localhost')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const filePathParam = searchParams.get('path');
  if (!filePathParam) {
    return NextResponse.json({ error: 'Path required' }, { status: 400 });
  }

  const rootDir = path.resolve(process.cwd(), '..');
  const absolutePath = path.resolve(rootDir, filePathParam);

  if (!absolutePath.startsWith(rootDir)) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 403 });
  }

  if (!fs.existsSync(absolutePath)) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  const fileBuffer = fs.readFileSync(absolutePath);
  const ext = path.extname(absolutePath).toLowerCase();
  let contentType = 'application/octet-stream';
  if (ext === '.pdf') contentType = 'application/pdf';
  else if (ext === '.txt' || ext === '.md') contentType = 'text/plain; charset=utf-8';

  return new NextResponse(fileBuffer, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="${path.basename(absolutePath)}"`,
    },
  });
}
