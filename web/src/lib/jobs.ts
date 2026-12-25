import { getPipelineInbox } from './store';

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function jobIdFor(item: { tanggal: string; perusahaan: string; posisi: string }) {
  const date = (item.tanggal || '').replace(/-/g, '');
  return `${date}-${slugify(item.perusahaan)}-${slugify(item.posisi)}`;
}

export function getJobList() {
  return getPipelineInbox()
    .filter(i => !i.done)
    .map(i => ({ ...i, id: jobIdFor(i) }));
}
