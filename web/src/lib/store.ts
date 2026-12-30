import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import yaml from 'js-yaml';

// Root directory is one level up from web/
const rootDir = path.resolve(process.cwd(), '..');
const appsDir = path.join(rootDir, 'data', 'applications');
const configDir = path.join(rootDir, 'config');
const cvDir = path.join(rootDir, 'cv');
const pipelineFile = path.join(rootDir, 'data', 'pipeline.md');

export interface Application {
  id: string;
  url: string;
  perusahaan: string;
  posisi: string;
  lokasi: string;
  skor?: number;
  triage?: {
    skor?: number;
    alasan?: string;
  };
  status: 'pre-evaluated' | 'evaluated' | 'reviewed' | 'applying' | 'applied' | 'interview' | 'offer' | 'needs_action' | 'failed' | 'skipped' | 'discarded' | 'rejected';
  bahasa: string;
  tipe_kerja?: string;
  gaji?: string;
  level?: string;
  role_target?: string;
  sumber?: string;
  ditemukan?: string;
  file: {
    laporan?: string;
    cv?: string;
    cover?: string | null;
  };
  draf_form?: Array<{
    pertanyaan: string;
    jawaban: string;
    wajib: boolean;
    sumber: string;
  }>;
  review?: {
    disetujui_pada?: string | null;
    hash?: string | null;
  };
  apply_run?: {
    status?: string;
    mulai?: string;
    pid?: number | null;
    selesai?: string | null;
    kode?: number | null;
  };
  riwayat?: Array<{
    waktu: string;
    dari: string | null;
    ke: string;
    oleh: string;
  }>;
  catatan_sistem?: string;
}

export interface ApplicationReadError {
  file: string;
  message: string;
}

export interface ApplicationsResult {
  applications: Application[];
  errors: ApplicationReadError[];
}

type StoredApplication = Application & {
  path_laporan?: string;
  path_cv?: string;
  path_cover?: string | null;
  score?: number;
};

export interface Profile {
  identitas: {
    nama?: string;
    email?: string;
    telepon?: string;
    kota?: string;
    linkedin?: string;
  };
  target: {
    roles?: string[];
    posisi?: string[];
    lokasi?: string[];
    tipe_kerja?: string[];
    kecualikan?: string[];
  };
  jawaban_tetap: {
    ekspektasi_gaji?: string;
    notice_period?: string;
    izin_kerja?: string;
  };
}

export interface Portal {
  nama: string;
  url: string;
  aktif: boolean;
  maks_halaman: number;
}

export interface PipelineItem {
  url: string;
  perusahaan: string;
  posisi: string;
  lokasi: string;
  sumber: string;
  tanggal: string;
  done: boolean;
}

export function getRootDir(): string {
  return rootDir;
}

function normalizeApplication(content: string): Application {
  const parsed: unknown = yaml.load(content);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Data lamaran harus berupa YAML object');
  }

  const app = parsed as StoredApplication;
  if (app && app.triage && app.skor == null) {
    app.skor = app.triage.skor;
  }
  if (app.skor == null && app.score != null) {
    app.skor = app.score;
  }

  const storedFiles = app.file && typeof app.file === 'object' && !Array.isArray(app.file)
    ? app.file
    : {};
  app.file = {
    ...storedFiles,
    laporan: storedFiles.laporan || app.path_laporan || (app.id ? `reports/${app.id}.md` : undefined),
    cv: storedFiles.cv || app.path_cv || (app.id ? `output/${app.id}/cv.txt` : undefined),
    cover: storedFiles.cover ?? app.path_cover ?? null,
  };

  if (app.file.cv?.toLowerCase().endsWith('.pdf')) {
    const textPath = app.file.cv.replace(/\.pdf$/i, '.txt');
    if (fs.existsSync(path.resolve(rootDir, textPath))) {
      app.file.cv = textPath;
    }
  }

  return app;
}

export function getAllApplications(): ApplicationsResult {
  if (!fs.existsSync(appsDir)) return { applications: [], errors: [] };
  const files = fs.readdirSync(appsDir).filter(f => f.endsWith('.yaml'));
  const applications: Application[] = [];
  const errors: ApplicationReadError[] = [];

  for (const file of files) {
    try {
      const content = fs.readFileSync(path.join(appsDir, file), 'utf-8');
      applications.push(normalizeApplication(content));
    } catch (error) {
      errors.push({
        file,
        message: error instanceof Error ? error.message.split('\n')[0] : 'Gagal membaca data lamaran',
      });
    }
  }

  return { applications, errors };
}

export function getApplicationById(id: string): Application | null {
  if (!/^[A-Za-z0-9._-]+$/.test(id)) return null;
  const filePath = path.join(appsDir, `${id}.yaml`);
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, 'utf-8');
  return normalizeApplication(content);
}

export function getPipelineInbox(): PipelineItem[] {
  if (!fs.existsSync(pipelineFile)) return [];
  const lines = fs.readFileSync(pipelineFile, 'utf-8').split('\n');
  return lines
    .map(line => {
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
      };
    })
    .filter(Boolean) as PipelineItem[];
}

export function getProfile(): Profile {
  const file = path.join(configDir, 'profile.yml');
  if (!fs.existsSync(file)) {
    return { identitas: {}, target: {}, jawaban_tetap: {} };
  }
  const data = yaml.load(fs.readFileSync(file, 'utf-8')) as Profile;
  return {
    identitas: data?.identitas || {},
    target: data?.target || {},
    jawaban_tetap: data?.jawaban_tetap || {},
  };
}

export function getPortals(): Portal[] {
  const file = path.join(configDir, 'portals.yml');
  if (!fs.existsSync(file)) return [];
  const data = yaml.load(fs.readFileSync(file, 'utf-8')) as { portals?: Portal[] };
  return data?.portals || [];
}

function atomicWrite(filePath: string, content: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, content, 'utf-8');
  fs.renameSync(tempPath, filePath);
}

export function saveProfile(profile: Profile) {
  const clean: Profile = {
    identitas: {
      nama: String(profile.identitas?.nama || ''),
      email: String(profile.identitas?.email || ''),
      telepon: String(profile.identitas?.telepon || ''),
      kota: String(profile.identitas?.kota || ''),
      linkedin: String(profile.identitas?.linkedin || ''),
    },
    target: {
      roles: Array.isArray(profile.target?.roles) ? profile.target.roles.map(String) : [],
      posisi: Array.isArray(profile.target?.posisi) ? profile.target.posisi.map(String) : [],
      lokasi: Array.isArray(profile.target?.lokasi) ? profile.target.lokasi.map(String) : [],
      tipe_kerja: Array.isArray(profile.target?.tipe_kerja) ? profile.target.tipe_kerja.map(String) : [],
      kecualikan: Array.isArray(profile.target?.kecualikan) ? profile.target.kecualikan.map(String) : [],
    },
    jawaban_tetap: {
      ekspektasi_gaji: String(profile.jawaban_tetap?.ekspektasi_gaji || ''),
      notice_period: String(profile.jawaban_tetap?.notice_period || ''),
      izin_kerja: String(profile.jawaban_tetap?.izin_kerja || ''),
    },
  };
  atomicWrite(path.join(configDir, 'profile.yml'), yaml.dump(clean, { indent: 2, lineWidth: -1 }));
}

export function savePortals(portals: Portal[]) {
  const clean = (portals || []).map(p => ({
    nama: String(p.nama || ''),
    url: String(p.url || ''),
    aktif: Boolean(p.aktif),
    maks_halaman: Math.max(1, Math.min(10, Number(p.maks_halaman) || 3)),
  }));
  atomicWrite(path.join(configDir, 'portals.yml'), yaml.dump({ portals: clean }, { indent: 2, lineWidth: -1 }));
}

export interface CvInfo {
  lang: string;
  fileName: string;
  content: string;
  updatedAt: string;
  incomplete: string[];
  pdf: boolean;
}

export function listCvFiles(): CvInfo[] {
  const defaultCvPath = path.join(rootDir, 'cv.md');
  const results: CvInfo[] = [];
  if (fs.existsSync(defaultCvPath)) {
    const content = fs.readFileSync(defaultCvPath, 'utf-8');
    const stat = fs.statSync(defaultCvPath);
    const incomplete = Array.from(content.matchAll(/\[isi sendiri[^\]]*\]/g)).map(m => m[0]);
    results.push({
      lang: 'id',
      fileName: 'cv.md',
      content,
      updatedAt: stat.mtime.toISOString(),
      incomplete,
      pdf: fs.existsSync(path.join(rootDir, 'cv.pdf'))
    });
  }

  if (fs.existsSync(cvDir)) {
    const files = fs.readdirSync(cvDir).filter(f => /^cv\.[^.]+\.md$/.test(f));
    for (const f of files) {
      const full = path.join(cvDir, f);
      const content = fs.readFileSync(full, 'utf-8');
      const stat = fs.statSync(full);
      const incomplete = Array.from(content.matchAll(/\[isi sendiri[^\]]*\]/g)).map(m => m[0]);
      const lang = f.split('.')[1];
      const pdf = fs.existsSync(path.join(cvDir, `cv.${lang}.pdf`));
      results.push({
        lang,
        fileName: `cv/${f}`,
        content,
        updatedAt: stat.mtime.toISOString(),
        incomplete,
        pdf,
      });
    }
  }
  return results.sort((a, b) => (a.lang === 'id' ? -1 : b.lang === 'id' ? 1 : a.lang.localeCompare(b.lang)));
}

export function getCvFile(lang: string): CvInfo | null {
  if (!/^[a-zA-Z-]+$/.test(lang)) return null;
  const full = path.join(cvDir, `cv.${lang}.md`);
  if (!fs.existsSync(full)) return null;
  const content = fs.readFileSync(full, 'utf-8');
  const stat = fs.statSync(full);
  const incomplete = Array.from(content.matchAll(/\[isi sendiri[^\]]*\]/g)).map(m => m[0]);
  return {
    lang,
    fileName: `cv/cv.${lang}.md`,
    content,
    updatedAt: stat.mtime.toISOString(),
    incomplete,
    pdf: fs.existsSync(path.join(cvDir, `cv.${lang}.pdf`)),
  };
}

export function getScoreThreshold(): number {
  const file = path.join(configDir, 'app.yml');
  if (!fs.existsSync(file)) return 4.0;
  const data = yaml.load(fs.readFileSync(file, 'utf-8')) as { score_threshold?: number };
  return typeof data?.score_threshold === 'number' ? data.score_threshold : 4.0;
}

export function getFollowupDays(): number {
  const file = path.join(configDir, 'app.yml');
  if (!fs.existsSync(file)) return 7;
  const data = yaml.load(fs.readFileSync(file, 'utf-8')) as { followup_days?: number };
  return typeof data?.followup_days === 'number' ? data.followup_days : 7;
}

export function saveFollowupDays(days: number) {
  const file = path.join(configDir, 'app.yml');
  let data: any = {};
  if (fs.existsSync(file)) {
    data = yaml.load(fs.readFileSync(file, 'utf-8')) || {};
  }
  data.followup_days = Math.max(1, Math.min(90, Number(days) || 7));
  atomicWrite(file, yaml.dump(data, { indent: 2, lineWidth: -1 }));
}

export function getMaxAgeDays(): number {
  const file = path.join(configDir, 'app.yml');
  if (!fs.existsSync(file)) return 7;
  const data = yaml.load(fs.readFileSync(file, 'utf-8')) as { max_age_days?: number };
  return typeof data?.max_age_days === 'number' ? data.max_age_days : 7;
}

export function saveMaxAgeDays(days: number) {
  const file = path.join(configDir, 'app.yml');
  let data: any = {};
  if (fs.existsSync(file)) {
    data = yaml.load(fs.readFileSync(file, 'utf-8')) || {};
  }
  data.max_age_days = Math.max(1, Math.min(90, Number(days) || 7));
  atomicWrite(file, yaml.dump(data, { indent: 2, lineWidth: -1 }));
}

export function updateStatus(id: string, newStatus: string, by: string = 'web-user') {
  if (!/^[A-Za-z0-9._-]+$/.test(id)) throw new Error('ID tidak valid');
  const filePath = path.join(appsDir, `${id}.yaml`);
  if (!fs.existsSync(filePath)) throw new Error('Lamaran tidak ditemukan');
  const content = fs.readFileSync(filePath, 'utf-8');
  const app = yaml.load(content) as any;
  const oldStatus = app.status;
  if (oldStatus === newStatus) return app;
  app.status = newStatus;
  if (!Array.isArray(app.riwayat)) app.riwayat = [];
  app.riwayat.push({
    waktu: new Date().toISOString(),
    dari: oldStatus,
    ke: newStatus,
    oleh: by,
  });
  atomicWrite(filePath, yaml.dump(app, { indent: 2, lineWidth: -1 }));
  return app;
}

export function saveScoreThreshold(threshold: number) {
  const file = path.join(configDir, 'app.yml');
  let data: any = {};
  if (fs.existsSync(file)) {
    data = yaml.load(fs.readFileSync(file, 'utf-8')) || {};
  }
  data.score_threshold = Math.max(1.0, Math.min(5.0, Number(threshold) || 4.0));
  atomicWrite(file, yaml.dump(data, { indent: 2, lineWidth: -1 }));
}

export function calculateHash(app: any): string {
  const dataToHash = {
    cv: app.file?.cv || '',
    cover: app.file?.cover || '',
    draf_form: app.draf_form || [],
  };
  return crypto.createHash('sha256').update(JSON.stringify(dataToHash)).digest('hex');
}

export function saveApplication(id: string, appData: any) {
  if (!/^[A-Za-z0-9._-]+$/.test(id)) throw new Error('ID tidak valid');
  const filePath = path.join(appsDir, `${id}.yaml`);
  atomicWrite(filePath, yaml.dump(appData, { indent: 2, lineWidth: -1 }));
}

