'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/Sidebar';
import { Panel, PageHeader, PrimaryButton, Card, Pill, Initials, GhostButton, OutlineButton } from '@/components/ui';
import type { Profile, Portal } from '@/lib/store';

const LEVELS = ['Junior', 'Mid', 'Senior'];
const WORK_TYPES = ['Remote', 'Hybrid', 'Onsite'];

interface ScanCard {
  id: string;
  perusahaan: string;
  posisi: string;
  lokasi: string;
  sumber: string;
  tanggal: string;
  url: string;
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-pill bg-inset border border-border text-text font-label text-label-md">
      <span>{label}</span>
      <button
        type="button"
        aria-label={`Hapus ${label}`}
        onClick={onRemove}
        className="inline-flex items-center justify-center text-muted hover:text-text rounded-pill focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
      >
        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">close</span>
      </button>
    </span>
  );
}

function ChipInput({ placeholder, onAdd }: { placeholder: string; onAdd: (v: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <input
      type="text"
      value={value}
      placeholder={placeholder}
      aria-label={placeholder}
      onChange={e => setValue(e.target.value)}
      onKeyDown={e => {
        if (e.key === 'Enter' && value.trim() !== '') {
          e.preventDefault();
          onAdd(value.trim());
          setValue('');
        }
      }}
      className="w-28 rounded-pill border border-border bg-surface px-gutter-md py-gutter-xs font-label text-label-md text-text placeholder:text-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
    />
  );
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile>({ identitas: {}, target: {}, jawaban_tetap: {} });
  const [portals, setPortals] = useState<Portal[]>([]);
  const [maxAgeDays, setMaxAgeDays] = useState(7);
  const [scoreThreshold, setScoreThreshold] = useState(4.0);
  const [followupDays, setFollowupDays] = useState(7);
  const [jobs, setJobs] = useState<ScanCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/profile').then(r => r.json()),
      fetch('/api/jobs').then(r => r.json()).catch(() => ({ jobs: [] })),
    ])
      .then(([profileData, jobData]) => {
        if (profileData.profile) setProfile(profileData.profile);
        if (profileData.portals) setPortals(profileData.portals);
        if (typeof profileData.max_age_days === 'number') setMaxAgeDays(profileData.max_age_days);
        if (typeof profileData.score_threshold === 'number') setScoreThreshold(profileData.score_threshold);
        if (typeof profileData.followup_days === 'number') setFollowupDays(profileData.followup_days);
        if (jobData.jobs) setJobs(jobData.jobs);
      })
      .finally(() => setLoading(false));
  }, []);

  function edit(mutator: (p: Profile) => Profile) {
    setProfile(prev => mutator(prev));
    setDirty(true);
    setSaved(false);
    setError('');
  }

  function toggleList(list: string[], value: string) {
    return list.includes(value) ? list.filter(v => v !== value) : [...list, value];
  }

  async function handleSave() {
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, portals, max_age_days: maxAgeDays, score_threshold: scoreThreshold, followup_days: followupDays }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal menyimpan');
        return;
      }
      if (data.profile) setProfile(data.profile);
      if (data.portals) setPortals(data.portals);
      if (typeof data.max_age_days === 'number') setMaxAgeDays(data.max_age_days);
      if (typeof data.score_threshold === 'number') setScoreThreshold(data.score_threshold);
      if (typeof data.followup_days === 'number') setFollowupDays(data.followup_days);
      setDirty(false);
      setSaved(true);
    } catch (err: any) {
      setError(err.message);
    }
  }

  const identitas = profile.identitas || {};
  const target = profile.target || {};
  const jawaban = profile.jawaban_tetap || {};

  const inputClass =
    'w-full rounded-control border border-border bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-text placeholder:text-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change';

  return (
    <AppShell active="profile">
      <Panel>
        <PageHeader
          title="Profile"
          subtitle="Preferensi kerja, jawaban tetap, dan daftar situs lowongan untuk proses scan berikutnya."
        >
          <div className="flex items-center gap-gutter-md shrink-0">
            {dirty && (
              <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-pill bg-pill-yellow text-on-pill-yellow font-label text-label-md">
                <span className="w-1.5 h-1.5 rounded-pill bg-on-pill-yellow" aria-hidden="true"></span>
                Perubahan belum disimpan
              </span>
            )}
            {saved && !dirty && (
              <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-pill bg-pill-green text-on-pill-green font-label text-label-md">
                Tersimpan
              </span>
            )}
            <PrimaryButton onClick={handleSave} disabled={loading}>
              Simpan
            </PrimaryButton>
          </div>
        </PageHeader>

        {error && <div className="text-on-pill-red bg-pill-red rounded-control px-gutter-md py-gutter-sm font-body text-body-md">{error}</div>}

        <section aria-label="Pengaturan profil dan preferensi" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
          {/* Data diri */}
          <Card>
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-text">Data diri</h2>
              <span className="font-label text-label-md text-muted">config/profile.yml</span>
            </header>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs sm:col-span-2">
                <span className="font-label text-label-md text-muted">Nama lengkap</span>
                <input
                  type="text"
                  value={identitas.nama || ''}
                  onChange={e => edit(p => ({ ...p, identitas: { ...p.identitas, nama: e.target.value } }))}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-muted">Email</span>
                <input
                  type="email"
                  value={identitas.email || ''}
                  onChange={e => edit(p => ({ ...p, identitas: { ...p.identitas, email: e.target.value } }))}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-muted">Telepon</span>
                <input
                  type="tel"
                  value={identitas.telepon || ''}
                  onChange={e => edit(p => ({ ...p, identitas: { ...p.identitas, telepon: e.target.value } }))}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-muted">Kota</span>
                <input
                  type="text"
                  value={identitas.kota || ''}
                  onChange={e => edit(p => ({ ...p, identitas: { ...p.identitas, kota: e.target.value } }))}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-muted">LinkedIn</span>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[18px] text-muted absolute left-gutter-md pointer-events-none" aria-hidden="true">link</span>
                  <input
                    type="url"
                    value={identitas.linkedin || ''}
                    onChange={e => edit(p => ({ ...p, identitas: { ...p.identitas, linkedin: e.target.value } }))}
                    className={`${inputClass} pl-9 pr-gutter-md`}
                  />
                </div>
              </label>
            </div>
          </Card>

          {/* Preferensi kerja */}
          <Card>
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-text">Preferensi kerja</h2>
              <span className="font-label text-label-md text-muted">Filter scan</span>
            </header>
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-muted">Target role</span>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {(target.roles || []).map(role => (
                    <Chip key={role} label={role} onRemove={() => edit(p => ({ ...p, target: { ...p.target, roles: (p.target.roles || []).filter(r => r !== role) } }))} />
                  ))}
                  <ChipInput placeholder="+ Tambah role" onAdd={v => edit(p => ({ ...p, target: { ...p.target, roles: [...(p.target.roles || []), v] } }))} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-muted">Level</span>
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    {LEVELS.map(level => {
                      const active = (target.posisi || []).map(s => s.toLowerCase()).includes(level.toLowerCase());
                      return (
                        <button
                          key={level}
                          type="button"
                          aria-pressed={active}
                          onClick={() => edit(p => ({ ...p, target: { ...p.target, posisi: toggleList(p.target.posisi || [], level.toLowerCase()) } }))}
                          className={`inline-flex items-center px-gutter-md py-gutter-xs rounded-pill font-label text-label-md transition-colors duration-state-change ${
                            active ? 'bg-active text-on-active' : 'bg-surface border border-border text-muted hover:text-text hover:bg-inset'
                          }`}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-muted">Tipe kerja</span>
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    {WORK_TYPES.map(type => {
                      const active = (target.tipe_kerja || []).map(s => s.toLowerCase()).includes(type.toLowerCase());
                      return (
                        <button
                          key={type}
                          type="button"
                          aria-pressed={active}
                          onClick={() => edit(p => ({ ...p, target: { ...p.target, tipe_kerja: toggleList(p.target.tipe_kerja || [], type.toLowerCase()) } }))}
                          className={`inline-flex items-center px-gutter-md py-gutter-xs rounded-pill font-label text-label-md transition-colors duration-state-change ${
                            active ? 'bg-active text-on-active' : 'bg-surface border border-border text-muted hover:text-text hover:bg-inset'
                          }`}
                        >
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-muted">Lokasi</span>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {(target.lokasi || []).map(loc => (
                    <Chip key={loc} label={loc} onRemove={() => edit(p => ({ ...p, target: { ...p.target, lokasi: (p.target.lokasi || []).filter(l => l !== loc) } }))} />
                  ))}
                  <ChipInput placeholder="+ Tambah kota" onAdd={v => edit(p => ({ ...p, target: { ...p.target, lokasi: [...(p.target.lokasi || []), v] } }))} />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-muted">Kata dikecualikan</span>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {(target.kecualikan || []).map(word => (
                    <Chip key={word} label={word} onRemove={() => edit(p => ({ ...p, target: { ...p.target, kecualikan: (p.target.kecualikan || []).filter(w => w !== word) } }))} />
                  ))}
                  <ChipInput placeholder="+ Kecualikan" onAdd={v => edit(p => ({ ...p, target: { ...p.target, kecualikan: [...(p.target.kecualikan || []), v] } }))} />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-border">
                <label className="flex items-center justify-between gap-gutter-md">
                  <span className="font-label text-label-md text-text font-medium">Batas lama postingan (hari)</span>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={maxAgeDays}
                    onChange={e => {
                      setMaxAgeDays(Number(e.target.value) || 7);
                      setDirty(true);
                      setSaved(false);
                    }}
                    className="w-20 rounded-control border border-border bg-surface px-gutter-sm py-1 font-label text-label-md text-text tabular-nums text-center focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
                <label className="flex items-center justify-between gap-gutter-md pt-gutter-xs">
                  <span className="font-label text-label-md text-text font-medium">Ambang batas skor (1.0 - 5.0)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="1.0"
                    max="5.0"
                    value={scoreThreshold}
                    onChange={e => {
                      setScoreThreshold(Number(e.target.value) || 4.0);
                      setDirty(true);
                      setSaved(false);
                    }}
                    className="w-20 rounded-control border border-border bg-surface px-gutter-sm py-1 font-label text-label-md text-text tabular-nums text-center focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
                <label className="flex items-center justify-between gap-gutter-md pt-gutter-xs">
                  <span className="font-label text-label-md text-text font-medium">Batas hari follow-up (hari)</span>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={followupDays}
                    onChange={e => {
                      setFollowupDays(Number(e.target.value) || 7);
                      setDirty(true);
                      setSaved(false);
                    }}
                    className="w-20 rounded-control border border-border bg-surface px-gutter-sm py-1 font-label text-label-md text-text tabular-nums text-center focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
              </div>
            </div>
          </Card>

          {/* Jawaban tetap */}
          <Card>
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-text">Jawaban tetap</h2>
              <span className="font-label text-label-md text-muted">Draf form otomatis</span>
            </header>
            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-muted">Ekspektasi gaji</span>
                <input
                  type="text"
                  value={jawaban.ekspektasi_gaji || ''}
                  onChange={e => edit(p => ({ ...p, jawaban_tetap: { ...p.jawaban_tetap, ekspektasi_gaji: e.target.value } }))}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-muted">Notice period</span>
                  <input
                    type="text"
                    value={jawaban.notice_period || ''}
                    onChange={e => edit(p => ({ ...p, jawaban_tetap: { ...p.jawaban_tetap, notice_period: e.target.value } }))}
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-muted">Izin kerja</span>
                  <input
                    type="text"
                    value={jawaban.izin_kerja || ''}
                    onChange={e => edit(p => ({ ...p, jawaban_tetap: { ...p.jawaban_tetap, izin_kerja: e.target.value } }))}
                    className={inputClass}
                  />
                </label>
              </div>
            </div>
          </Card>

          {/* Situs lowongan */}
          <Card>
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-text">Situs lowongan</h2>
              <span className="font-label text-label-md text-muted">config/portals.yml</span>
            </header>
            <div className="flex flex-col gap-gutter-sm">
              {portals.map((portal, idx) => (
                <div key={idx} className="bg-inset border border-border rounded-inset p-gutter-md flex flex-col sm:flex-row sm:items-center gap-gutter-sm">
                  <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                    <input
                      type="text"
                      value={portal.nama}
                      aria-label={`Nama situs ${idx + 1}`}
                      onChange={e => {
                        const next = [...portals];
                        next[idx] = { ...next[idx], nama: e.target.value };
                        setPortals(next);
                        setDirty(true);
                        setSaved(false);
                      }}
                      className="font-body text-body-medium text-text bg-transparent border-0 p-0 focus:outline-none"
                    />
                    <input
                      type="url"
                      value={portal.url}
                      aria-label={`URL ${portal.nama}`}
                      onChange={e => {
                        const next = [...portals];
                        next[idx] = { ...next[idx], url: e.target.value };
                        setPortals(next);
                        setDirty(true);
                        setSaved(false);
                      }}
                      className="w-full rounded-control border border-border bg-surface px-gutter-sm py-1 font-label text-label-md text-muted focus:text-text focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-gutter-md shrink-0">
                    <label className="flex items-center gap-gutter-xs">
                      <span className="font-label text-label-md text-muted">Maks</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={portal.maks_halaman}
                        aria-label={`Maks halaman ${portal.nama}`}
                        onChange={e => {
                          const next = [...portals];
                          next[idx] = { ...next[idx], maks_halaman: Number(e.target.value) || 1 };
                          setPortals(next);
                          setDirty(true);
                          setSaved(false);
                        }}
                        className="w-14 rounded-control border border-border bg-surface px-gutter-sm py-1 font-label text-label-md text-text tabular-nums text-center focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </label>
                    <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={portal.aktif}
                        onChange={e => {
                          const next = [...portals];
                          next[idx] = { ...next[idx], aktif: e.target.checked };
                          setPortals(next);
                          setDirty(true);
                          setSaved(false);
                        }}
                        className="rounded border-border text-primary focus:ring-primary"
                      />
                      <span className="font-label text-label-md text-text">Aktif</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-gutter-xs">
              <OutlineButton
                onClick={() => {
                  setPortals([...portals, { nama: '', url: '', aktif: true, maks_halaman: 3 }]);
                  setDirty(true);
                  setSaved(false);
                }}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
                Tambah situs
              </OutlineButton>
            </div>
          </Card>
        </section>

        {/* Hasil scan terbaru */}
        <section aria-labelledby="recent-scan-heading" className="flex flex-col gap-gutter-lg pt-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 id="recent-scan-heading" className="font-headline text-headline-md text-text">Hasil scan terbaru</h2>
              <p className="font-body text-body-md text-muted">6 lowongan terbaru dari Job list yang menunggu evaluasi agen.</p>
            </div>
            <Link href="/tracker" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-control text-text font-label text-body-medium hover:bg-inset transition-colors duration-state-change shrink-0">
              Lihat semua
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
            </Link>
          </div>

          {jobs.length === 0 ? (
            <div className="border border-border rounded-card bg-inset p-gutter-2xl text-center flex flex-col items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[24px] text-muted" aria-hidden="true">inbox</span>
              <p className="font-body text-body-md text-muted">Belum ada lowongan. Jalankan mode scan di CLI.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
              {jobs.slice(0, 6).map(job => (
                <Card key={job.id}>
                  <header className="flex items-start justify-between gap-gutter-md">
                    <div className="flex items-start gap-gutter-md min-w-0">
                      <div className="relative w-10 h-10 rounded-control bg-inset border border-border flex items-center justify-center shrink-0">
                        <span className="font-body text-body-medium text-text">{Initials({ name: job.perusahaan })}</span>
                        <span className="w-2 h-2 rounded-pill bg-on-pill-gray absolute -top-0.5 -right-0.5 ring-2 ring-surface" aria-hidden="true"></span>
                      </div>
                      <div className="flex flex-col gap-gutter-xs min-w-0">
                        <div className="flex flex-wrap items-center gap-gutter-xs">
                          <h3 className="font-title text-title-md text-text">{job.posisi}</h3>
                        </div>
                        <p className="font-body text-body-md text-muted">{job.perusahaan} · {job.lokasi}</p>
                        <p className="font-label text-label-md text-muted">{job.sumber} · ditemukan {job.tanggal}</p>
                      </div>
                    </div>
                    <Pill color="gray" className="shrink-0">Job list</Pill>
                  </header>
                  <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs mt-auto">
                    <GhostButton>Skip</GhostButton>
                    <a href={job.url} target="_blank" rel="noopener noreferrer" className="px-gutter-md py-gutter-xs rounded-control bg-surface border border-border text-text font-label text-label-md hover:bg-inset transition-colors duration-state-change">
                      Buka lowongan
                    </a>
                  </footer>
                </Card>
              ))}
            </div>
          )}
        </section>
      </Panel>
    </AppShell>
  );
}
