import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Resolve root from this file so the module works regardless of cwd (web/ vs project root).
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const APPS_DIR = path.join(DATA_DIR, 'applications');
const PIPELINE_FILE = path.join(DATA_DIR, 'pipeline.md');
const LOCK_DIR = path.join(DATA_DIR, '.lock');

// Only one process may mutate data at a time (scan/pipeline/apply/web).
const LOCK_STALE_MS = 10 * 60 * 1000;
const LOCK_WAIT_MS = 5000;

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;

// Status transitions per desain A5. Key = actor role, value = { from: [allowed targets] }.
const TRANSITIONS = {
  user: {
    evaluated: ['reviewed', 'skipped'],
    reviewed: ['skipped'],
    applied: ['interview', 'rejected'],
    interview: ['offer', 'rejected'],
    needs_action: ['evaluated', 'applied', 'skipped'],
    failed: ['evaluated', 'skipped'],
    skipped: ['evaluated'],
  },
  apply: {
    reviewed: ['applying'],
    applying: ['applied', 'needs_action', 'failed'],
    needs_action: ['evaluated'],
    failed: ['evaluated'],
  },
  pipeline: {
    evaluated: ['evaluated'],
  },
};

// Roles that may assign a given status. `reviewed` is user-only per A5.
const ALLOWED_ROLES_BY_STATUS = {
  reviewed: ['user'],
  skipped: ['user'],
  applying: ['apply'],
  applied: ['apply', 'user'],
  needs_action: ['apply'],
  failed: ['apply'],
  interview: ['user'],
  offer: ['user'],
  rejected: ['user'],
  evaluated: ['user', 'apply', 'pipeline'],
};

export function getRootDir() {
  return ROOT_DIR;
}

function assertId(id) {
  if (typeof id !== 'string' || !ID_RE.test(id)) {
    throw new Error(`ID tidak valid: ${id}`);
  }
}

function appPath(id) {
  assertId(id);
  return path.join(APPS_DIR, `${id}.yaml`);
}

// Atomic write: temp file in the same dir, then rename.
function atomicWrite(filePath, content) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, content, 'utf-8');
  fs.renameSync(tempPath, filePath);
}

function sleep(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    // Busy wait is acceptable for a single-user local tool with short critical sections.
  }
}

function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function acquireLock() {
  const lockFile = path.join(LOCK_DIR, 'lock');
  const started = Date.now();
  for (;;) {
    try {
      fs.mkdirSync(LOCK_DIR, { recursive: true });
      fs.writeFileSync(lockFile, JSON.stringify({ pid: process.pid, at: Date.now() }), { flag: 'wx' });
      return () => {
        try { fs.unlinkSync(lockFile); } catch {}
      };
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
      let stale = false;
      try {
        const stat = fs.statSync(lockFile);
        if (Date.now() - stat.mtimeMs > LOCK_STALE_MS) stale = true;
        else {
          const info = JSON.parse(fs.readFileSync(lockFile, 'utf-8'));
          if (info?.pid && !pidAlive(info.pid)) stale = true;
        }
      } catch {
        stale = true;
      }
      if (stale) {
        try { fs.unlinkSync(lockFile); } catch {}
        continue;
      }
      if (Date.now() - started > LOCK_WAIT_MS) {
        throw new Error('Data sedang dipakai proses lain (lock). Coba lagi.');
      }
      sleep(50);
    }
  }
}

function withLock(fn) {
  const release = acquireLock();
  try {
    return fn();
  } finally {
    release();
  }
}

function assertStatus(status) {
  const known = Object.keys(ALLOWED_ROLES_BY_STATUS);
  if (!known.includes(status)) {
    throw new Error(`Status tidak dikenal: ${status}`);
  }
}

export function getApplication(id) {
  if (typeof id !== 'string' || !ID_RE.test(id)) return null;
  const filePath = appPath(id);
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, 'utf-8');
  return yaml.load(content);
}

export function saveApplication(id, data) {
  const filePath = appPath(id);
  withLock(() => atomicWrite(filePath, yaml.dump(data, { indent: 2, lineWidth: -1 })));
}

export function listApplications() {
  if (!fs.existsSync(APPS_DIR)) return [];
  const files = fs.readdirSync(APPS_DIR).filter(f => f.endsWith('.yaml'));
  return files.map(f => {
    const content = fs.readFileSync(path.join(APPS_DIR, f), 'utf-8');
    return yaml.load(content);
  });
}

export function calculateHash(appData) {
  // Hash over CV content, cover letter, and draf_form
  const hashString = JSON.stringify({
    cv: appData.file?.cv,
    cover: appData.file?.cover,
    draf_form: appData.draf_form
  });
  return crypto.createHash('sha256').update(hashString).digest('hex');
}

export function updateStatus(id, newStatus, actor = 'web-user') {
  return withLock(() => {
    const app = getApplication(id);
    if (!app) throw new Error(`Application ${id} not found`);
    assertStatus(newStatus);

    const oldStatus = app.status;
    const role = actor === 'pipeline' ? 'pipeline' : actor === 'apply' ? 'apply' : 'user';

    if (!(ALLOWED_ROLES_BY_STATUS[newStatus] || []).includes(role)) {
      throw new Error(`Peran ${role} tidak boleh memberi status ${newStatus}.`);
    }

    if (oldStatus !== newStatus) {
      const allowed = TRANSITIONS[role]?.[oldStatus] || [];
      if (!allowed.includes(newStatus)) {
        throw new Error(`Transisi ${oldStatus} -> ${newStatus} tidak diizinkan untuk ${role}.`);
      }
    }

    // F-44 / A5: CV dengan placeholder belum boleh direview.
    if (newStatus === 'reviewed' && app.file?.cv) {
      const cvPath = path.resolve(ROOT_DIR, app.file.cv);
      if (fs.existsSync(cvPath)) {
        const cvText = fs.readFileSync(cvPath, 'utf-8');
        if (cvText.includes('[isi sendiri')) {
          throw new Error('CV masih memuat "[isi sendiri". Tidak bisa direview.');
        }
      }
    }

    // F-53: persetujuan batal bila CV/cover/draf berubah setelah direview.
    if (oldStatus === 'reviewed' && newStatus !== 'skipped' && app.review?.hash && app.review.hash !== calculateHash(app)) {
      throw new Error('CV, cover letter, atau draf berubah setelah direview. Persetujuan batal.');
    }

    if (newStatus === 'reviewed') {
      app.review = {
        disetujui_pada: new Date().toISOString(),
        hash: calculateHash(app)
      };
    }

    app.status = newStatus;
    if (!app.riwayat) app.riwayat = [];
    app.riwayat.push({
      waktu: new Date().toISOString(),
      dari: oldStatus,
      ke: newStatus,
      oleh: actor
    });

    atomicWrite(appPath(id), yaml.dump(app, { indent: 2, lineWidth: -1 }));
    return app;
  });
}

export function getPipelineInbox() {
  if (!fs.existsSync(PIPELINE_FILE)) return [];
  const lines = fs.readFileSync(PIPELINE_FILE, 'utf-8').split('\n');
  return lines.map(line => {
    const match = line.match(/^- \[( |x)\] (.*?) \| (.*?) \| (.*?) \| (.*?) \| (.*?) \| (.*?)$/);
    if (!match) return null;
    return {
      done: match[1] === 'x',
      url: match[2].trim(),
      perusahaan: match[3].trim(),
      posisi: match[4].trim(),
      lokasi: match[5].trim(),
      sumber: match[6].trim(),
      tanggal: match[7].trim(),
      raw: line
    };
  }).filter(Boolean);
}
