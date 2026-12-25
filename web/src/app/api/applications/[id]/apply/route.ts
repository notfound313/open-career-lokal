import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import yaml from 'js-yaml';
import { getApplicationById } from '@/lib/store';
import { isLocalRequest, isSameOrigin, forbid } from '@/lib/server';
import { updateStatus, calculateHash } from '../../../../../../../scripts/store.mjs';

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;

interface AgentConfig {
  command: string[];
}

function readAgentCommand(rootDir: string): AgentConfig {
  const file = path.join(rootDir, 'config', 'app.yml');
  if (!fs.existsSync(file)) {
    throw new Error('config/app.yml tidak ditemukan.');
  }
  const config = yaml.load(fs.readFileSync(file, 'utf-8')) as {
    agent?: string;
    agents?: Record<string, AgentConfig>;
  };
  const agent = config?.agent || '';
  const entry = config?.agents?.[agent];
  if (!entry || !Array.isArray(entry.command) || entry.command.length === 0) {
    throw new Error(`Perintah agen "${agent}" tidak ditemukan di config/app.yml.`);
  }
  return entry;
}

function promptFor(id: string): string {
  return `Jalankan mode apply untuk lamaran ${id}. Baca modes/apply.md dan AGENTS.md, lalu ikuti langkahnya.`;
}

function logLine(file: string, line: string) {
  fs.appendFileSync(file, `${new Date().toISOString()} ${line}\n`, 'utf-8');
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  if (!isLocalRequest(request)) return forbid();
  if (!isSameOrigin(request)) return forbid('Origin tidak sesuai');
  if (!ID_RE.test(params.id)) return forbid('ID tidak valid');

  const app = getApplicationById(params.id);
  if (!app) {
    return NextResponse.json({ error: 'Lamaran tidak ditemukan' }, { status: 404 });
  }

  if (app.status !== 'reviewed') {
    return NextResponse.json({ error: 'Hanya lamaran berstatus reviewed yang dapat di-apply' }, { status: 400 });
  }

  // F-53: persetujuan batal bila CV, cover letter, atau draf berubah setelah direview.
  const currentHash = calculateHash(app);
  if (app.review?.hash && app.review.hash !== currentHash) {
    return NextResponse.json({ error: 'CV, cover letter, atau draf berubah setelah direview. Persetujuan batal.' }, { status: 400 });
  }

  const rootDir = path.resolve(process.cwd(), '..');
  const runsDir = path.join(rootDir, 'data', 'runs');
  if (!fs.existsSync(runsDir)) fs.mkdirSync(runsDir, { recursive: true });
  const logPath = path.join(runsDir, `${params.id}.log`);

  // Refuse to start a second run while one is already active.
  if (app.apply_run?.status === 'running') {
    return NextResponse.json({ error: 'Proses apply untuk lamaran ini masih berjalan.' }, { status: 409 });
  }

  let command: string[];
  try {
    command = readAgentCommand(rootDir).command;
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }

  const args = command.map(arg => arg.replace('{prompt}', promptFor(params.id)));
  const run = { status: 'running', mulai: new Date().toISOString(), pid: null as number | null, selesai: null as string | null, kode: null as number | null };

  try {
    const updated: any = updateStatus(params.id, 'applying', 'apply');
    updated.apply_run = run;
    const { saveApplication } = await import('../../../../../../../scripts/store.mjs');
    saveApplication(params.id, updated);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }

  fs.writeFileSync(logPath, '', 'utf-8');
  logLine(logPath, `start ${args[0]} (${args.length} argumen)`);

  let child;
  try {
    child = spawn(args[0], args.slice(1), {
      cwd: rootDir,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
  } catch (err: any) {
    logLine(logPath, `gagal spawn: ${err.message}`);
    try { updateStatus(params.id, 'failed', 'apply'); } catch {}
    return NextResponse.json({ error: `Gagal menjalankan agen: ${err.message}` }, { status: 500 });
  }

  run.pid = child.pid ?? null;
  child.stdout?.on('data', chunk => logLine(logPath, String(chunk).trimEnd()));
  child.stderr?.on('data', chunk => logLine(logPath, String(chunk).trimEnd()));

  const finish = (kode: number | null) => {
    logLine(logPath, `selesai exit ${kode}`);
    const latest = getApplicationById(params.id);
    if (!latest) return;
    const finished = { ...(latest.apply_run || run), status: 'selesai', selesai: new Date().toISOString(), kode };
    try {
      const { saveApplication } = require('../../../../../../../scripts/store.mjs');
      saveApplication(params.id, { ...latest, apply_run: finished });
    } catch {}
    // The agent sets the final status itself. If it exited without changing
    // `applying`, the run is indeterminate and needs the user (F-55).
    if (latest.status === 'applying') {
      try { updateStatus(params.id, 'needs_action', 'apply'); } catch {}
    }
  };

  child.on('error', err => {
    logLine(logPath, `error: ${err.message}`);
    try { updateStatus(params.id, 'failed', 'apply'); } catch {}
  });
  child.on('exit', code => finish(code));

  return NextResponse.json(
    { success: true, message: 'Proses apply dimulai. Pantau log untuk hasilnya.' },
    { status: 202 }
  );
}
