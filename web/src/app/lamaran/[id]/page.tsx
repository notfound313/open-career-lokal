'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { AppShell } from '@/components/Sidebar';
import {
  Panel,
  Pill,
  StatusPill,
  ScoreBar,
  Initials,
  PrimaryButton,
  OutlineButton,
  GhostButton,
  PILL_DOT,
} from '@/components/ui';
import type { Application } from '@/lib/store';

const MANUAL_STATUSES = [
  'evaluated',
  'reviewed',
  'applied',
  'interview',
  'offer',
  'needs_action',
  'failed',
  'skipped',
  'rejected',
];

export default function ApplicationDetailPage() {
  const params = useParams();
  const [app, setApp] = useState<Application | null>(null);
  const [activeTab, setActiveTab] = useState<'laporan' | 'cv' | 'cover' | 'draf'>('laporan');
  const [reportContent, setReportContent] = useState('');
  const [cvContent, setCvContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!params.id) return;
    fetch(`/api/applications/${params.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.application) {
          setApp(data.application);
          if (data.application.file?.laporan) {
            fetch(`/api/files?path=${encodeURIComponent(data.application.file.laporan)}`)
              .then(r => r.json())
              .then(d => setReportContent(d.content || ''));
          }
          if (data.application.file?.cv) {
            fetch(`/api/files?path=${encodeURIComponent(data.application.file.cv)}`)
              .then(r => r.json())
              .then(d => setCvContent(d.content || ''));
          }
        }
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  async function handleStatusChange(newStatus: string) {
    if (!app) return;
    setBusy(true);
    setErrorMessage('');
    try {
      const res = await fetch(`/api/applications/${app.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setApp(data.application);
        setActionMessage('Status berhasil diperbarui.');
      } else {
        setErrorMessage(data.error || 'Gagal mengubah status');
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleApply() {
    if (!app) return;
    setBusy(true);
    setErrorMessage('');
    try {
      const res = await fetch(`/api/applications/${app.id}/apply`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setActionMessage(data.message || 'Proses apply dimulai.');
        const refreshed = await fetch(`/api/applications/${app.id}`).then(r => r.json());
        if (refreshed.application) setApp(refreshed.application);
      } else {
        setErrorMessage(data.error || 'Gagal memulai apply');
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  const tabClass = (active: boolean) =>
    `inline-flex items-center px-gutter-md py-gutter-xs rounded-pill font-label text-label-md transition-colors duration-state-change ${
      active ? 'bg-active text-on-active' : 'bg-inset text-muted hover:text-text'
    }`;

  return (
    <AppShell active="tracker">
      <Panel>
        {loading ? (
          <div className="text-muted font-body text-body-md">Memuat...</div>
        ) : !app ? (
          <div className="text-muted font-body text-body-md">Lamaran tidak ditemukan.</div>
        ) : (
          <>
            <header className="flex flex-col gap-gutter-md pb-gutter-lg border-b border-border">
              <div className="flex items-center justify-between gap-gutter-md">
                <Link href="/tracker" className="inline-flex items-center gap-gutter-xs text-muted font-label text-label-md hover:text-text">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
                  Kembali ke tracker
                </Link>
                <a
                  href={app.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-control bg-surface border border-border text-text font-label text-label-md hover:bg-inset"
                >
                  Buka lowongan
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_new</span>
                </a>
              </div>
              <div className="flex items-start gap-gutter-md">
                <div className="relative w-10 h-10 rounded-control bg-inset border border-border flex items-center justify-center shrink-0">
                  <span className="font-body text-body-medium text-text">{Initials({ name: app.perusahaan })}</span>
                  <span className={`w-2 h-2 rounded-pill absolute -top-0.5 -right-0.5 ring-2 ring-surface ${
                    app.status === 'reviewed' || app.status === 'applied' ? PILL_DOT.green :
                    app.status === 'needs_action' || app.status === 'applying' || app.status === 'failed' ? PILL_DOT.yellow :
                    app.status === 'rejected' ? PILL_DOT.red : PILL_DOT.blue
                  }`} aria-hidden="true"></span>
                </div>
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <h1 className="font-headline text-headline-md text-text">{app.posisi}</h1>
                    <StatusPill status={app.status} />
                  </div>
                  <p className="font-body text-body-md text-muted">{app.perusahaan} · {app.lokasi}</p>
                </div>
              </div>
            </header>

            {actionMessage && (
              <div className="text-on-pill-green bg-pill-green rounded-control px-gutter-md py-gutter-sm font-body text-body-md">{actionMessage}</div>
            )}
            {errorMessage && (
              <div className="text-on-pill-red bg-pill-red rounded-control px-gutter-md py-gutter-sm font-body text-body-md">{errorMessage}</div>
            )}
            {app.catatan_sistem && (
              <div className="text-on-pill-yellow bg-pill-yellow rounded-control px-gutter-md py-gutter-sm font-body text-body-md">
                Catatan sistem: {app.catatan_sistem}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-xl items-start">
              {/* Kiri: tab isi */}
              <section className="lg:col-span-2 flex flex-col gap-gutter-md">
                <div role="tablist" aria-label="Isi lamaran" className="flex flex-wrap items-center gap-gutter-xs">
                  {([
                    ['laporan', 'Laporan'],
                    ['cv', 'CV'],
                    ['cover', 'Cover letter'],
                    ['draf', `Draf form (${app.draf_form?.length || 0})`],
                  ] as const).map(([key, label]) => (
                    <button key={key} type="button" role="tab" aria-selected={activeTab === key} onClick={() => setActiveTab(key)} className={tabClass(activeTab === key)}>
                      {label}
                    </button>
                  ))}
                </div>

                <div className="bg-surface border border-border rounded-card p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
                  {activeTab === 'laporan' && (
                    reportContent ? (
                      <div className="font-body text-body-md text-text leading-relaxed space-y-gutter-sm [&_h1]:font-headline [&_h1]:text-headline-md [&_h1]:mt-gutter-md [&_h2]:font-headline [&_h2]:text-headline-sm [&_h2]:mt-gutter-md [&_h3]:font-title [&_h3]:text-title-md [&_h3]:mt-gutter-sm [&_ul]:list-disc [&_ul]:pl-gutter-lg [&_ol]:list-decimal [&_ol]:pl-gutter-lg [&_li]:mb-gutter-xs [&_strong]:font-semibold [&_code]:bg-inset [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_pre]:bg-inset [&_pre]:p-gutter-md [&_pre]:rounded-inset [&_pre]:overflow-x-auto [&_a]:text-primary [&_a]:underline [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-border [&_th]:bg-inset [&_th]:px-gutter-sm [&_th]:py-gutter-xs [&_th]:text-left [&_td]:border [&_td]:border-border [&_td]:px-gutter-sm [&_td]:py-gutter-xs [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-gutter-md [&_blockquote]:text-muted">
                        <ReactMarkdown>{reportContent}</ReactMarkdown>
                      </div>
                    ) : (
                      <div className="font-body text-body-md text-muted">Belum ada laporan.</div>
                    )
                  )}

                  {activeTab === 'cv' && (
                    <div className="flex flex-col gap-gutter-md">
                      <div className="flex flex-wrap gap-gutter-sm">
                        {app.file?.cv && (
                          <a href={`/api/files?path=${encodeURIComponent(app.file.cv)}`} download className="px-gutter-md py-gutter-xs rounded-control bg-surface border border-border text-text font-label text-label-md hover:bg-inset">
                            Unduh teks CV
                          </a>
                        )}
                        {app.file?.cv && (
                          <a href={`/api/files/download?path=${encodeURIComponent(app.file.cv.replace('cv.txt', 'cv.pdf'))}`} target="_blank" rel="noopener noreferrer" className="px-gutter-md py-gutter-xs rounded-control bg-surface border border-border text-text font-label text-label-md hover:bg-inset">
                            Pratinjau PDF CV
                          </a>
                        )}
                      </div>
                      <pre className="font-mono text-xs bg-inset p-gutter-md rounded-inset whitespace-pre-wrap">{cvContent || 'CV tidak ditemukan.'}</pre>
                    </div>
                  )}

                  {activeTab === 'cover' && (
                    <div className="font-body text-body-md text-muted">
                      {app.file?.cover ? 'Cover letter tersedia.' : 'Tidak ada cover letter yang diminta/dibuat.'}
                    </div>
                  )}

                  {activeTab === 'draf' && (
                    <div className="flex flex-col gap-gutter-sm">
                      {app.draf_form && app.draf_form.length > 0 ? (
                        app.draf_form.map((d, i) => (
                          <div key={i} className="p-gutter-md border border-border rounded-inset bg-inset flex flex-col gap-gutter-xs">
                            <div className="font-label text-label-md text-text">
                              {d.pertanyaan} {d.wajib && <span className="text-on-pill-red">*</span>}
                            </div>
                            <div className="font-body text-body-md text-text bg-surface p-gutter-sm border border-border rounded-control">
                              {d.jawaban || <span className="text-muted italic">[Kosong]</span>}
                            </div>
                            <div className="font-label text-label-md text-muted">Sumber: {d.sumber}</div>
                          </div>
                        ))
                      ) : (
                        <p className="font-body text-body-md text-muted">Belum ada draf jawaban form.</p>
                      )}
                    </div>
                  )}
                </div>
              </section>

              {/* Kanan: panel keputusan */}
              <aside className="bg-surface border border-border rounded-card p-gutter-xl shadow-sm flex flex-col gap-gutter-lg h-fit">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-muted uppercase">Skor kecocokan</span>
                  <span className="font-headline text-headline-lg text-text tabular-nums">
                    {app.skor != null ? app.skor.toFixed(1).replace('.', ',') : '—'}
                  </span>
                  {app.skor != null && <ScoreBar score={app.skor} />}
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-muted uppercase">Status saat ini</span>
                  <div><StatusPill status={app.status} /></div>
                </div>

                <div className="flex flex-col gap-gutter-sm">
                  {app.status === 'evaluated' && (
                    <PrimaryButton disabled={busy} onClick={() => handleStatusChange('reviewed')}>
                      Tandai direview
                    </PrimaryButton>
                  )}
                  {app.status === 'reviewed' && (
                    <>
                      <PrimaryButton disabled={busy} onClick={handleApply}>
                        Apply
                      </PrimaryButton>
                      <p className="font-label text-label-md text-muted text-center">
                        Lamaran langsung dikirim ke {app.perusahaan}.
                      </p>
                    </>
                  )}
                  {app.status === 'applying' && (
                    <div className="text-on-pill-yellow bg-pill-yellow rounded-control px-gutter-md py-gutter-sm font-label text-label-md text-center">
                      Mengirim…
                    </div>
                  )}
                  {app.status === 'needs_action' && (
                    <div className="text-on-pill-yellow bg-pill-yellow rounded-control px-gutter-md py-gutter-sm font-label text-label-md">
                      Perlu tindakan manual. Periksa catatan sistem, lalu ubah status setelah selesai.
                    </div>
                  )}
                  {['evaluated', 'reviewed'].includes(app.status) && (
                    <GhostButton disabled={busy} onClick={() => handleStatusChange('skipped')}>
                      Skip
                    </GhostButton>
                  )}
                </div>

                <div className="border-t border-border pt-gutter-md flex flex-col gap-gutter-sm">
                  <label className="font-label text-label-sm text-muted uppercase" htmlFor="status-select">
                    Ubah status manual
                  </label>
                  <select
                    id="status-select"
                    value={app.status}
                    onChange={e => handleStatusChange(e.target.value)}
                    disabled={busy}
                    className="w-full rounded-control border border-border bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-text focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    {MANUAL_STATUSES.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="border-t border-border pt-gutter-md flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-sm text-muted uppercase">Riwayat</span>
                  <div className="flex flex-col gap-gutter-xs">
                    {app.riwayat?.map((r, i) => (
                      <div key={i} className="flex justify-between gap-gutter-sm font-label text-label-md text-text">
                        <span>{r.dari || 'mulai'} → <b>{r.ke}</b></span>
                        <span className="text-muted tabular-nums">
                          {new Date(r.waktu).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          </>
        )}
      </Panel>
    </AppShell>
  );
}
