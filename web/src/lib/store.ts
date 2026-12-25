import path from 'path';
import fs from 'fs';
import yaml from 'js-yaml';

// Root directory is one level up from web/
const rootDir = path.resolve(process.cwd(), '..');
const appsDir = path.join(rootDir, 'data', 'applications');

export interface Application {
  id: string;
  url: string;
  perusahaan: string;
  posisi: string;
  lokasi: string;
  skor: number;
  status: 'evaluated' | 'reviewed' | 'applying' | 'applied' | 'interview' | 'offer' | 'needs_action' | 'failed' | 'discarded' | 'rejected';
  bahasa: string;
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
  riwayat?: Array<{
    waktu: string;
    dari: string | null;
    ke: string;
    oleh: string;
  }>;
  catatan_sistem?: string;
}

export function getAllApplications(): Application[] {
  if (!fs.existsSync(appsDir)) return [];
  const files = fs.readdirSync(appsDir).filter(f => f.endsWith('.yaml'));
  return files.map(f => {
    const content = fs.readFileSync(path.join(appsDir, f), 'utf-8');
    return yaml.load(content) as Application;
  });
}

export function getApplicationById(id: string): Application | null {
  const filePath = path.join(appsDir, `${id}.yaml`);
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, 'utf-8');
  return yaml.load(content) as Application;
}
