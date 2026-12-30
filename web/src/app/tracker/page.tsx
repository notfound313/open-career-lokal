'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/Sidebar';
import {
  Panel,
  PageHeader,
  Pill,
  StatusPill,
  ScoreBar,
  Initials,
  GhostButton,
  PrimaryButton,
  OutlineButton,
  Card,
  PILL_DOT,
} from '@/components/ui';
import type { Application, ApplicationReadError } from '@/lib/store';

interface JobItem {
  id: string;
  url: string;
  perusahaan: string;
  posisi: string;
  lokasi: string;
  sumber: string;
  tanggal: string;
}

type TabKey = 'job_list' | 'evaluated' | 'review' | 'applied' | 'skip' | 'reject';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'job_list', label: 'Job list' },
  { key: 'evaluated', label: 'Evaluated' },
  { key: 'review', label: 'Review' },
  { key: 'applied', label: 'Applied' },
  { key: 'skip', label: 'Skip' },
  { key: 'reject', label: 'Reject' },
];

const STATUS_BY_TAB: Record<TabKey, string[]> = {
  job_list: [],
  evaluated: ['evaluated'],
  review: ['reviewed', 'applying', 'needs_action', 'failed'],
  applied: ['applied', 'interview', 'offer'],
  skip: ['skipped', 'discarded'],
  reject: ['rejected'],
};

const TAB_EMPTY: Record<TabKey, string> = {
  job_list: 'Belum ada lowongan. Jalankan mode scan di CLI.',
  evaluated: 'Belum ada lamaran yang dievaluasi. Jalankan mode pipeline di CLI.',
  review: 'Belum ada lamaran yang siap direview.',
  applied: 'Belum ada lamaran yang terkirim.',
  skip: 'Belum ada lowongan yang di-skip.',
  reject: 'Belum ada lamaran yang ditolak.',
};

function StatusDot({ status }: { status: string }) {
  const color =
    status === 'evaluated' ? 'blue' :
    status === 'reviewed' ? 'green' :
    status === 'needs_action' || status === 'applying' || status === 'failed' ? 'yellow' :
    status === 'applied' || status === 'interview' || status === 'offer' ? 'blue' :
    status === 'rejected' ? 'red' : 'gray';
  return <span className={`w-2 h-2 rounded-pill ${PILL_DOT[color]} absolute -top-0.5 -right-0.5 ring-2 ring-surface`} aria-hidden="true"></span>;
}

export default function TrackerPage() {
  const [apps, setApps] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [tab, setTab] = useState<TabKey>('evaluated');
  const [search, setSearch] = useState('');
  const [workType, setWorkType] = useState('all');
  const [sortBy, setSortBy] = useState<'score' | 'date' | 'company'>('score');
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loadErrors, setLoadErrors] = useState<ApplicationReadError[]>([]);

  function refresh() {
    Promise.all([
      fetch('/api/applications').then(async r => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Gagal membaca daftar lamaran');
        return data;
      }),
      fetch('/api/jobs').then(async r => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Gagal membaca daftar lowongan');
        return data;
      }).catch(error => ({
        jobs: [],
        requestError: error instanceof Error ? error.message : 'Gagal membaca daftar lowongan',
      })),
    ])
      .then(([appData, jobData]) => {
        if (appData.applications) setApps(appData.applications);
        if (jobData.jobs) setJobs(jobData.jobs);
        setLoadErrors(Array.isArray(appData.errors) ? appData.errors : []);
        setLoadError(jobData.requestError || '');
      })
      .catch(error => setLoadError(error instanceof Error ? error.message : 'Gagal memuat data tracker'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 5000);
    return () => clearInterval(interval);
  }, []);

  const counts = useMemo(() => {
    const c: Record<TabKey, number> = { job_list: jobs.length, evaluated: 0, review: 0, applied: 0, skip: 0, reject: 0 };
    for (const app of apps) {
      for (const key of Object.keys(STATUS_BY_TAB) as TabKey[]) {
        if (STATUS_BY_TAB[key].includes(app.status)) c[key]++;
      }
    }
    return c;
  }, [apps, jobs]);

  const summary = useMemo(() => ({
    jobList: jobs.length,
    perluReview: apps.filter(a => a.status === 'evaluated' || a.status === 'reviewed').length,
    terkirim: apps.filter(a => ['applied', 'interview', 'offer'].includes(a.status)).length,
    perluTindakan: apps.filter(a => a.status === 'needs_action' || a.status === 'failed').length,
  }), [apps, jobs]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = apps.filter(a => STATUS_BY_TAB[tab].includes(a.status));
    if (workType !== 'all') list = list.filter(a => (a.tipe_kerja || '').toLowerCase() === workType.toLowerCase());
    if (q) {
      list = list.filter(a =>
        (a.perusahaan || '').toLowerCase().includes(q) ||
        (a.posisi || '').toLowerCase().includes(q) ||
        (a.lokasi || '').toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      if (sortBy === 'score') return (b.skor || 0) - (a.skor || 0);
      if (sortBy === 'company') return (a.perusahaan || '').localeCompare(b.perusahaan || '');
      return (b.ditemukan || '').localeCompare(a.ditemukan || '');
    });
  }, [apps, tab, search, workType, sortBy]);

  const filteredJobs = useMemo(() => {
    if (tab !== 'job_list') return [];
    const q = search.trim().toLowerCase();
    let list = [...jobs];
    if (q) {
      list = list.filter(j =>
        (j.perusahaan || '').toLowerCase().includes(q) ||
        (j.posisi || '').toLowerCase().includes(q) ||
        (j.lokasi || '').toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => {
      if (sortBy === 'company') return (a.perusahaan || '').localeCompare(b.perusahaan || '');
      if (sortBy === 'score') return (b.tanggal || '').localeCompare(a.tanggal || '');
      return (b.tanggal || '').localeCompare(a.tanggal || '');
    });
  }, [jobs, tab, search, sortBy]);

  const isEmpty = tab === 'job_list' ? filteredJobs.length === 0 : filteredApps.length === 0;

  async function setStatus(id: string, status: string) {
    setBusyId(id);
    setMessage('');
    try {
      const res = await fetch(`/api/applications/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage(data.error || 'Gagal mengubah status');
      } else {
        refresh();
      }
    } catch (err: any) {
      setMessage(err.message);
    } finally {
      setBusyId('');
    }
  }

  async function jobAction(id: string, action: 'skip' | 'restore') {
    setBusyId(id);
    setMessage('');
    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage(data.error || 'Gagal mengubah lowongan');
      } else {
        refresh();
      }
    } catch (err: any) {
      setMessage(err.message);
    } finally {
      setBusyId('');
    }
  }

  const tabClass = (active: boolean) =>
    `inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-pill font-label text-label-md transition-colors duration-state-change ${
      active ? 'bg-active text-on-active' : 'bg-inset text-muted hover:text-text'
    }`;

  return (
    <AppShell active="tracker">
      <Panel>
        <PageHeader
          title="Tracker"
          subtitle={`${jobs.length + apps.length} lowongan · apa yang baru, menunggu review, dan terkirim`}
        />

        {message && (
          <div className="text-on-pill-red bg-pill-red rounded-control px-gutter-md py-gutter-sm font-body text-body-md">{message}</div>
        )}

        {loadError && (
          <div role="alert" className="text-on-pill-red bg-pill-red rounded-control px-gutter-md py-gutter-sm font-body text-body-md">
            Gagal memuat data tracker: {loadError}
          </div>
        )}

        {loadErrors.length > 0 && (
          <div role="alert" className="text-on-pill-yellow bg-pill-yellow rounded-control px-gutter-md py-gutter-sm font-body text-body-md">
            <p>Hasil valid tetap ditampilkan, tetapi file berikut tidak dapat dibaca:</p>
            <ul className="list-disc pl-gutter-lg">
              {loadErrors.map(error => (
                <li key={error.file}><code>{error.file}</code>: {error.message}</li>
              ))}
            </ul>
          </div>
        )}

        <section aria-label="Ringkasan status lamaran" className="grid grid-cols-2 lg:grid-cols-4 border border-border rounded-card bg-surface overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-border">
          <div className="p-gutter-lg flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-muted uppercase">JOB LIST</span>
            <span className="font-headline text-headline-lg text-text tabular-nums">{summary.jobList}</span>
          </div>
          <div className="p-gutter-lg flex flex-col gap-gutter-xs border-l border-border lg:border-l-0">
            <span className="font-label text-label-sm text-muted uppercase">PERLU REVIEW</span>
            <span className="font-headline text-headline-lg text-text tabular-nums">{summary.perluReview}</span>
          </div>
          <div className="p-gutter-lg flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-muted uppercase">TERKIRIM</span>
            <span className="font-headline text-headline-lg text-text tabular-nums">{summary.terkirim}</span>
          </div>
          <div className="p-gutter-lg flex flex-col gap-gutter-xs border-l border-border lg:border-l-0">
            <span className="font-label text-label-sm text-muted uppercase">PERLU TINDAKAN</span>
            <span className="font-headline text-headline-lg text-on-pill-yellow tabular-nums">{summary.perluTindakan}</span>
          </div>
        </section>

        <section aria-label="Filter dan pencarian lamaran" className="flex flex-col gap-gutter-md">
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-gutter-md">
            <div role="tablist" aria-label="Tab status lamaran" className="flex flex-wrap items-center gap-gutter-xs">
              {TABS.map(t => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className={tabClass(tab === t.key)}
                >
                  <span>{t.label}</span>
                  <span className="tabular-nums">{counts[t.key]}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-gutter-sm shrink-0">
              <div className="relative flex-1 sm:w-56">
                <span className="material-symbols-outlined text-[18px] text-muted absolute left-gutter-md top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">search</span>
                <input
                  type="search"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Cari posisi atau perusahaan"
                  aria-label="Cari posisi atau perusahaan"
                  className="w-full rounded-control border border-border bg-surface pl-9 pr-gutter-md py-gutter-xs font-body text-body-md text-text placeholder:text-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
              <div className="inline-flex items-center rounded-control border border-border bg-surface p-0.5 shrink-0" role="group" aria-label="Mode tampilan">
                <button
                  type="button"
                  aria-pressed={view === 'grid'}
                  aria-label="Tampilan grid"
                  onClick={() => setView('grid')}
                  className={`inline-flex items-center justify-center w-8 h-7 rounded-control transition-colors duration-state-change ${view === 'grid' ? 'bg-inset text-text' : 'text-muted hover:text-text'}`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">grid_view</span>
                </button>
                <button
                  type="button"
                  aria-pressed={view === 'table'}
                  aria-label="Tampilan tabel"
                  onClick={() => setView('table')}
                  className={`inline-flex items-center justify-center w-8 h-7 rounded-control transition-colors duration-state-change ${view === 'table' ? 'bg-inset text-text' : 'text-muted hover:text-text'}`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">view_list</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md pt-gutter-xs border-t border-border">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-label text-label-md text-muted">Tipe kerja</span>
              <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="Filter tipe kerja">
                {['all', 'Remote', 'Hybrid', 'Onsite'].map(wt => (
                  <button
                    key={wt}
                    type="button"
                    aria-pressed={workType === wt}
                    onClick={() => setWorkType(wt)}
                    className={`px-gutter-md py-gutter-xs rounded-pill font-label text-label-md transition-colors duration-state-change ${
                      workType === wt
                        ? 'bg-active text-on-active'
                        : 'bg-surface border border-border text-muted hover:text-text hover:bg-inset'
                    }`}
                  >
                    {wt === 'all' ? 'Semua' : wt}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-gutter-sm shrink-0">
              <span className="font-label text-label-md text-muted">Urutkan:</span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as 'score' | 'date' | 'company')}
                className="rounded-control border border-border bg-surface pl-gutter-md pr-8 py-gutter-xs font-label text-label-md text-text focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              >
                <option value="score">Skor</option>
                <option value="date">Terbaru</option>
                <option value="company">Perusahaan</option>
              </select>
            </label>
          </div>
        </section>

        {loading ? (
          <div className="text-muted font-body text-body-md">Memuat...</div>
        ) : isEmpty ? (
          <div className="border border-border rounded-card bg-inset p-gutter-2xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[24px] text-muted" aria-hidden="true">inbox</span>
            <p className="font-body text-body-md text-muted">{TAB_EMPTY[tab]}</p>
          </div>
        ) : tab === 'job_list' ? (
          view === 'table' ? (
            <section aria-label="Tabel lowongan" className="border border-border rounded-card overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-inset border-b border-border">
                  <tr>
                    <th className="px-gutter-lg py-gutter-md font-label text-label-md text-muted">Posisi & Perusahaan</th>
                    <th className="px-gutter-md py-gutter-md font-label text-label-md text-muted">Lokasi</th>
                    <th className="px-gutter-md py-gutter-md font-label text-label-md text-muted">Sumber</th>
                    <th className="px-gutter-md py-gutter-md font-label text-label-md text-muted">Tanggal</th>
                    <th className="px-gutter-lg py-gutter-md font-label text-label-md text-muted text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredJobs.map(job => (
                    <tr key={job.id} className="hover:bg-inset transition-colors duration-state-change">
                      <td className="px-gutter-lg py-gutter-md">
                        <div className="font-body text-body-medium text-text">{job.posisi}</div>
                        <div className="font-label text-label-md text-muted">{job.perusahaan}</div>
                      </td>
                      <td className="px-gutter-md py-gutter-md font-label text-label-md text-text">{job.lokasi}</td>
                      <td className="px-gutter-md py-gutter-md font-label text-label-md text-text">{job.sumber}</td>
                      <td className="px-gutter-md py-gutter-md font-label text-label-md text-text tabular-nums">{job.tanggal}</td>
                      <td className="px-gutter-lg py-gutter-md text-right">
                        <div className="inline-flex items-center gap-gutter-sm">
                          <GhostButton disabled={busyId === job.id} onClick={() => jobAction(job.id, 'skip')}>Skip</GhostButton>
                          <a href={job.url} target="_blank" rel="noopener noreferrer" className="px-gutter-md py-gutter-xs rounded-control bg-surface border border-border text-text font-label text-label-md hover:bg-inset transition-colors duration-state-change">
                            Buka lowongan
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : (
            <section aria-label="Daftar lowongan" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
              {filteredJobs.map(job => (
                <Card key={job.id}>
                  <header className="flex items-start justify-between gap-gutter-md">
                    <div className="flex items-start gap-gutter-md min-w-0">
                      <div className="relative w-10 h-10 rounded-control bg-inset border border-border flex items-center justify-center shrink-0">
                        <span className="font-body text-body-medium text-text">{Initials({ name: job.perusahaan })}</span>
                        <span className="w-2 h-2 rounded-pill bg-on-pill-gray absolute -top-0.5 -right-0.5 ring-2 ring-surface" aria-hidden="true"></span>
                      </div>
                      <div className="flex flex-col gap-gutter-xs min-w-0">
                        <h2 className="font-title text-title-md text-text">{job.posisi}</h2>
                        <p className="font-body text-body-md text-muted">{job.perusahaan} · {job.lokasi}</p>
                        <p className="font-label text-label-md text-muted">{job.sumber} · ditemukan {job.tanggal}</p>
                      </div>
                    </div>
                    <Pill color="gray" className="shrink-0">Job list</Pill>
                  </header>
                  <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs mt-auto">
                    <GhostButton disabled={busyId === job.id} onClick={() => jobAction(job.id, 'skip')}>Skip</GhostButton>
                    <a href={job.url} target="_blank" rel="noopener noreferrer" className="px-gutter-md py-gutter-xs rounded-control bg-surface border border-border text-text font-label text-label-md hover:bg-inset transition-colors duration-state-change">
                      Buka lowongan
                    </a>
                  </footer>
                </Card>
              ))}
            </section>
          )
        ) : view === 'table' ? (
          <section aria-label="Tabel lowongan" className="border border-border rounded-card overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-inset border-b border-border">
                <tr>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-md text-muted">Posisi & Perusahaan</th>
                  <th className="px-gutter-md py-gutter-md font-label text-label-md text-muted">Tipe</th>
                  <th className="px-gutter-md py-gutter-md font-label text-label-md text-muted">Skor</th>
                  <th className="px-gutter-md py-gutter-md font-label text-label-md text-muted">Status</th>
                  <th className="px-gutter-lg py-gutter-md font-label text-label-md text-muted text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredApps.map(app => (
                  <tr key={app.id} className="hover:bg-inset transition-colors duration-state-change">
                    <td className="px-gutter-lg py-gutter-md">
                      <Link href={`/lamaran/${app.id}`} className="font-body text-body-medium text-text hover:underline">{app.posisi}</Link>
                      <div className="font-label text-label-md text-muted">{app.perusahaan} · {app.lokasi}</div>
                    </td>
                    <td className="px-gutter-md py-gutter-md font-label text-label-md text-text">{app.tipe_kerja || '—'}</td>
                    <td className="px-gutter-md py-gutter-md font-body text-body-medium text-text tabular-nums">
                      {app.skor != null ? `${app.skor.toFixed(1).replace('.', ',')} / 5` : '—'}
                    </td>
                    <td className="px-gutter-md py-gutter-md"><StatusPill status={app.status} /></td>
                    <td className="px-gutter-lg py-gutter-md text-right">
                      {app.status === 'evaluated' && (
                        <PrimaryButton disabled={busyId === app.id} onClick={() => setStatus(app.id, 'reviewed')}>Tandai direview</PrimaryButton>
                      )}
                      {app.status === 'reviewed' && (
                        <Link href={`/lamaran/${app.id}`} className="font-label text-label-md text-text underline">Buka detail</Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : (
          <section aria-label="Daftar lowongan" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
            {filteredApps.map(app => (
              <Card key={app.id}>
                <header className="flex items-start justify-between gap-gutter-md">
                  <div className="flex items-start gap-gutter-md min-w-0">
                    <div className="relative w-10 h-10 rounded-control bg-inset border border-border flex items-center justify-center shrink-0">
                      <span className="font-body text-body-medium text-text">{Initials({ name: app.perusahaan })}</span>
                      <StatusDot status={app.status} />
                    </div>
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        <h2 className="font-title text-title-md text-text">
                          <Link href={`/lamaran/${app.id}`} className="hover:underline">{app.posisi}</Link>
                        </h2>
                        {app.tipe_kerja && <Pill color="gray">{app.tipe_kerja}</Pill>}
                      </div>
                      <p className="font-body text-body-md text-muted">{app.perusahaan} · {app.lokasi}</p>
                      <p className="font-label text-label-md text-muted">
                        {app.sumber || '—'}{app.ditemukan ? ` · ditemukan ${app.ditemukan}` : ''}
                      </p>
                    </div>
                  </div>
                  <StatusPill status={app.status} className="shrink-0" />
                </header>

                <div className="bg-inset rounded-inset px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-text">Role target: {app.role_target || app.posisi}</span>
                  <span className="font-label text-label-md text-muted">CV: {app.bahasa === 'en' ? 'Bahasa Inggris' : 'Bahasa Indonesia'}</span>
                </div>

                <div className="grid grid-cols-3 gap-gutter-sm pt-gutter-xs border-t border-border">
                  <div className="flex flex-col">
                    <span className="font-label text-label-md text-muted">Skor</span>
                    <span className="font-body text-body-medium text-text tabular-nums">
                      {app.skor != null ? app.skor.toFixed(1).replace('.', ',') : '—'}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-md text-muted">Gaji</span>
                    <span className="font-body text-body-medium text-text tabular-nums">{app.gaji || 'Tidak disebut'}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-md text-muted">Level</span>
                    <span className="font-body text-body-medium text-text">{app.level || '—'}</span>
                  </div>
                </div>

                {app.skor != null && <ScoreBar score={app.skor} />}

                <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs mt-auto">
                  {['evaluated', 'reviewed'].includes(app.status) && (
                    <GhostButton disabled={busyId === app.id} onClick={() => setStatus(app.id, 'skipped')}>Skip</GhostButton>
                  )}
                  {['skipped', 'discarded'].includes(app.status) && (
                    <OutlineButton disabled={busyId === app.id} onClick={() => setStatus(app.id, 'evaluated')}>Pulihkan</OutlineButton>
                  )}
                  {app.status === 'evaluated' && (
                    <PrimaryButton disabled={busyId === app.id} onClick={() => setStatus(app.id, 'reviewed')}>Tandai direview</PrimaryButton>
                  )}
                  {app.status === 'reviewed' && (
                    <Link href={`/lamaran/${app.id}`}>
                      <PrimaryButton>Buka & Apply</PrimaryButton>
                    </Link>
                  )}
                  {['applying', 'needs_action', 'failed', 'applied', 'interview', 'offer', 'rejected'].includes(app.status) && (
                    <Link href={`/lamaran/${app.id}`} className="px-gutter-md py-gutter-xs rounded-control bg-surface border border-border text-text font-label text-label-md hover:bg-inset transition-colors duration-state-change">
                      Lihat detail
                    </Link>
                  )}
                </footer>
              </Card>
            ))}
          </section>
        )}
      </Panel>
    </AppShell>
  );
}
