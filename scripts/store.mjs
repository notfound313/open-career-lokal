import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import crypto from 'node:crypto';

const DATA_DIR = path.resolve('data');
const APPS_DIR = path.join(DATA_DIR, 'applications');
const PIPELINE_FILE = path.join(DATA_DIR, 'pipeline.md');

// Simple atomic write with temp file
function atomicWriteYaml(filePath, data) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  const content = yaml.dump(data, { indent: 2, lineWidth: -1 });
  fs.writeFileSync(tempPath, content, 'utf-8');
  fs.renameSync(tempPath, filePath);
}

export function getApplication(id) {
  const filePath = path.join(APPS_DIR, `${id}.yaml`);
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, 'utf-8');
  return yaml.load(content);
}

export function saveApplication(id, data) {
  const filePath = path.join(APPS_DIR, `${id}.yaml`);
  atomicWriteYaml(filePath, data);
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

export function updateStatus(id, newStatus, actor = 'user') {
  const app = getApplication(id);
  if (!app) throw new Error(`Application ${id} not found`);

  const oldStatus = app.status;

  // Validation rules per desain A5 & F-53
  if (newStatus === 'reviewed') {
    // Check if CV contains [isi sendiri
    if (app.file?.cv) {
      const cvPath = path.resolve(app.file.cv);
      if (fs.existsSync(cvPath)) {
        const cvText = fs.readFileSync(cvPath, 'utf-8');
        if (cvText.includes('[isi sendiri')) {
          throw new Error('CV masih memuat "[isi sendiri". Tidak bisa direview.');
        }
      }
    }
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

  saveApplication(id, app);
  return app;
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
