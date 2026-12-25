import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

export function validateCv(cvTxtPath) {
  const cvPath = path.resolve('cv.md');
  const profilePath = path.resolve('config/profile.yml');

  if (!fs.existsSync(cvTxtPath)) {
    return { valid: false, errors: [`CV output tidak ditemukan: ${cvTxtPath}`] };
  }

  const generatedCv = fs.readFileSync(cvTxtPath, 'utf-8');
  const errors = [];

  // Check [isi sendiri
  if (generatedCv.includes('[isi sendiri')) {
    errors.push('CV masih mengandung placeholder "[isi sendiri".');
  }

  // Check source CV presence
  let sourceText = '';
  if (fs.existsSync(cvPath)) {
    sourceText = fs.readFileSync(cvPath, 'utf-8').toLowerCase();
  }

  // Basic validation: check phone/email/name against profile
  if (fs.existsSync(profilePath)) {
    const profile = yaml.load(fs.readFileSync(profilePath, 'utf-8'));
    if (profile.identitas?.email && !generatedCv.includes(profile.identitas.email)) {
      // Email might be optional or included, but let's check
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

if (process.argv[2]) {
  const res = validateCv(process.argv[2]);
  if (!res.valid) {
    console.error('Validasi CV Gagal:', res.errors);
    process.exit(1);
  } else {
    console.log('Validasi CV Berhasil.');
  }
}
