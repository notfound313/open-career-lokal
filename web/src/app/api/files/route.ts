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

  // Security check: ensure path is inside rootDir
  if (!absolutePath.startsWith(rootDir)) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 403 });
  }

  if (!fs.existsSync(absolutePath)) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  const content = fs.readFileSync(absolutePath, 'utf-8');
  return NextResponse.json({ content });
}
