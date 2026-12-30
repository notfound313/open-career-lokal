'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/Sidebar';
import { getAppliedAt, isFollowupDue } from '@/lib/followup';

interface ApplicationItem {
  id: string;
  perusahaan: string;
  posisi: string;
  lokasi: string;
  status: string;
  catatan_sistem?: string;
  riwayat?: Array<{ ke: string; waktu: string }>;
}

export default function FollowupPage() {
  const [apps, setApps] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppId, setSelectedAppId] = useState('');
  const [draftMessage, setDraftMessage] = useState('');
  const [copyStatus, setCopyStatus] = useState('Salin pesan');
  const [statusMessage, setStatusMessage] = useState('');
  const [loadError, setLoadError] = useState('');
  const [reminderDate, setReminderDate] = useState('2026-12-28');
  const [channel, setChannel] = useState('email');
  const [followupDays, setFollowupDays] = useState(7);

  function loadApps() {
    Promise.all([
      fetch('/api/applications').then(async res => {
        const data = await res.json();
        if (!res.ok || !data.success || !Array.isArray(data.applications)) {
          throw new Error(data.error || 'Gagal membaca daftar lamaran');
        }
        return data;
      }),
      fetch('/api/profile').then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal membaca konfigurasi follow-up');
        if (typeof data.followup_days !== 'number' || !Number.isFinite(data.followup_days) || data.followup_days <= 0) {
          throw new Error('Batas hari follow-up tidak valid');
        }
        return data;
      }),
    ])
      .then(([appData, profileData]) => {
        setApps(appData.applications);
        setFollowupDays(profileData.followup_days);
        setLoadError('');
      })
      .catch(error => setLoadError(error instanceof Error ? error.message : 'Gagal memuat data follow-up'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadApps();
  }, []);

  const relevantApps = apps.filter(app => isFollowupDue(app, Date.now(), followupDays));
  const selectedApp = relevantApps.find(app => app.id === selectedAppId) || relevantApps[0] || null;

  useEffect(() => {
    if (!selectedApp) {
      setDraftMessage('');
      return;
    }
    setDraftMessage(`Halo Tim Rekrutmen ${selectedApp.perusahaan}, saya ingin menindaklanjuti lamaran untuk posisi ${selectedApp.posisi}. Terima kasih.`);
  }, [selectedApp?.id, selectedApp?.perusahaan, selectedApp?.posisi]);

  function handleSelectItem(app: ApplicationItem) {
    setSelectedAppId(app.id);
    setDraftMessage(`Halo Tim Rekrutmen ${app.perusahaan}, saya ingin menindaklanjuti lamaran untuk posisi ${app.posisi} yang dikirimkan. Apakah ada pembaruan? Terima kasih.`);
  }

  async function updateStatus(newStatus: string) {
    if (!selectedApp) return;
    try {
      const res = await fetch(`/api/applications/${selectedApp.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStatusMessage('Status berhasil diperbarui');
        loadApps();
        setTimeout(() => setStatusMessage(''), 2000);
      }
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F5F5F5] text-[#171717] font-body antialiased">
      <Sidebar active="followup" />

      <main className="flex-1 min-w-0 p-4 md:p-6 pb-24 md:pb-6">
        <div className="bg-white border border-[#E8E8E8] rounded-[20px] shadow-sm p-6 md:p-8 flex flex-col gap-6 max-w-7xl mx-auto">

          <header className="flex flex-col gap-2">
            <Link href="/tracker" className="inline-flex items-center gap-1 text-[#6B6B6B] hover:text-[#171717] font-medium text-xs w-fit transition-colors">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_left</span>
              <span>Kembali ke Tracker</span>
            </Link>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-[20px] leading-[28px] font-semibold tracking-[-0.2px] text-[#171717]">Follow-up</h1>
              <p className="font-body text-sm text-[#6B6B6B]">Lamaran Applied yang sudah mencapai batas hari tindak lanjut.</p>
            </div>
          </header>

          {statusMessage && (
            <div className="bg-[#E9F9EF] text-[#1F7A45] rounded-[8px] px-4 py-3 text-sm font-medium">
              {statusMessage}
            </div>
          )}

          {loadError && (
            <div role="alert" className="bg-[#FDECEC] text-[#B4232A] rounded-[8px] px-4 py-3 text-sm font-medium">
              Gagal memuat Follow-up: {loadError}
            </div>
          )}

          {/* Ringkasan */}
          <section aria-label="Ringkasan tindak lanjut" className="grid grid-cols-1 sm:grid-cols-2 border border-[#E8E8E8] rounded-[14px] bg-white overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-[#E8E8E8]">
            <div className="p-4 flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">SIAP FOLLOW-UP</span>
              <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#171717] tabular-nums">{relevantApps.length}</span>
            </div>
            <div className="p-4 flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">BATAS FOLLOW-UP</span>
              <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#171717] tabular-nums">{followupDays} hari</span>
            </div>
          </section>

          <div className="text-sm text-[#6B6B6B]">
            Hanya lamaran berstatus Applied yang sudah mencapai batas {followupDays} hari sejak tanggal dilamar yang ditampilkan.
          </div>

          {/* Grid 2 Kolom */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

            {/* Kolom Kiri */}
            <section aria-label="Daftar lamaran follow-up" className="lg:col-span-7 flex flex-col gap-3">
              {loading ? (
                <div className="p-8 text-center text-[#6B6B6B]">Memuat data lamaran...</div>
              ) : relevantApps.length === 0 ? (
                <div className="p-8 border border-[#E8E8E8] rounded-[14px] text-center text-[#6B6B6B]">Belum ada lamaran berstatus Applied yang melewati batas follow-up.</div>
              ) : (
                relevantApps.map(app => {
                  const isSelected = selectedApp?.id === app.id;
                  const initials = app.perusahaan ? app.perusahaan.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : 'PT';
                  const appliedAt = getAppliedAt(app);

                  return (
                    <article
                      key={app.id}
                      onClick={() => handleSelectItem(app)}
                      tabIndex={0}
                      role="button"
                      className={`bg-white rounded-[14px] p-5 shadow-sm flex flex-col gap-3 cursor-pointer transition-colors ${
                        isSelected ? 'border-2 border-[#111111]' : 'border border-[#E8E8E8] hover:bg-[#F8F8F8]'
                      }`}
                    >
                      <header className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="relative w-10 h-10 rounded-[8px] bg-[#F8F8F8] border border-[#E8E8E8] flex items-center justify-center shrink-0">
                            <span className="font-medium text-xs text-[#171717]">{initials}</span>
                            <span className="w-2 h-2 rounded-full absolute -top-0.5 -right-0.5 ring-2 ring-white bg-[#2F55D4]" aria-hidden="true"></span>
                          </div>
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <h2 className="font-semibold text-sm text-[#171717] truncate">{app.posisi}</h2>
                            <p className="text-xs text-[#6B6B6B] truncate">{app.perusahaan} &middot; {app.lokasi || 'Indonesia'}</p>
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 bg-[#EEF2FF] text-[#2F55D4]">
                          Applied
                        </span>
                      </header>
                      <div className="bg-[#F8F8F8] rounded-[10px] px-3 py-2 flex items-center justify-between gap-2">
                        <span className="text-xs text-[#171717] truncate">{app.catatan_sistem || 'Status lamaran aktif dalam pipeline.'}</span>
                        <span className="text-xs text-[#6B6B6B] tabular-nums shrink-0">{appliedAt ? `Dilamar ${new Date(appliedAt).toLocaleDateString('id-ID')}` : 'Tanggal lamaran tidak tersedia'}</span>
                      </div>
                    </article>
                  );
                })
              )}
            </section>

            {/* Kolom Kanan */}
            <aside aria-label="Panel tindak lanjut dan keputusan" className="lg:col-span-5">
              {selectedApp ? (
                <article className="bg-white border border-[#E8E8E8] rounded-[14px] p-5 shadow-sm flex flex-col gap-4 sticky top-6">
                  <header className="flex items-start justify-between gap-3 pb-3 border-b border-[#E8E8E8]">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <h2 className="font-semibold text-sm text-[#171717] truncate">{selectedApp.posisi}</h2>
                      <p className="text-xs text-[#6B6B6B] truncate">{selectedApp.perusahaan} &middot; {selectedApp.lokasi || 'Indonesia'}</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 bg-[#EEF2FF] text-[#2F55D4]">
                      Applied
                    </span>
                  </header>

                  <div className="bg-[#F8F8F8] rounded-[10px] p-3 flex flex-col gap-1">
                    <span className="text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">TINDAKAN SAAT INI</span>
                    <p className="text-xs text-[#171717]">{selectedApp.catatan_sistem || 'Tidak ada catatan khusus. Lanjutkan follow-up rutin.'}</p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="followup-draft" className="text-xs font-medium text-[#6B6B6B]">Draf pesan follow-up</label>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(draftMessage);
                          setCopyStatus('Tersalin');
                          setTimeout(() => setCopyStatus('Salin pesan'), 1500);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-white border border-[#E8E8E8] text-[#171717] text-xs font-medium hover:bg-[#F8F8F8] transition-colors"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">content_copy</span>
                        <span>{copyStatus}</span>
                      </button>
                    </div>
                    <textarea
                      id="followup-draft"
                      rows={4}
                      value={draftMessage}
                      onChange={e => setDraftMessage(e.target.value)}
                      className="w-full rounded-[8px] border border-[#E8E8E8] bg-white p-3 text-xs text-[#171717] focus:border-[#111111] focus:ring-1 focus:ring-[#111111] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-medium text-[#6B6B6B]">Jadwal follow-up</span>
                      <input
                        type="date"
                        value={reminderDate}
                        onChange={e => setReminderDate(e.target.value)}
                        className="w-full rounded-[8px] border border-[#E8E8E8] bg-white px-3 py-2 text-xs text-[#171717] tabular-nums focus:border-[#111111] focus:ring-1 focus:ring-[#111111] focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-medium text-[#6B6B6B]">Kanal</span>
                      <select
                        value={channel}
                        onChange={e => setChannel(e.target.value)}
                        className="w-full rounded-[8px] border border-[#E8E8E8] bg-white px-3 py-2 text-xs text-[#171717] focus:border-[#111111] focus:ring-1 focus:ring-[#111111] focus:outline-none"
                      >
                        <option value="email">Email rekruter</option>
                        <option value="linkedin">Pesan LinkedIn</option>
                        <option value="portal">Portal lowongan</option>
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-col gap-3 pt-3 border-t border-[#E8E8E8]">
                    <span className="text-xs font-medium text-[#6B6B6B]">Perbarui status lamaran</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => updateStatus('interview')} className="px-3 py-2 rounded-[8px] bg-white border border-[#E8E8E8] text-[#171717] text-xs font-medium hover:bg-[#F8F8F8] transition-colors">
                        Interview
                      </button>
                      <button type="button" onClick={() => updateStatus('offer')} className="px-3 py-2 rounded-[8px] bg-white border border-[#E8E8E8] text-[#171717] text-xs font-medium hover:bg-[#F8F8F8] transition-colors">
                        Offer
                      </button>
                      <button type="button" onClick={() => updateStatus('rejected')} className="px-3 py-2 rounded-[8px] bg-white border border-[#E8E8E8] text-[#B4232A] text-xs font-medium hover:bg-[#FDECEC] transition-colors">
                        Reject
                      </button>
                    </div>
                    <p className="text-xs text-[#6B6B6B]">Perubahan status tidak mengirim pesan tindak lanjut.</p>
                  </div>
                </article>
              ) : (
                <div className="p-8 border border-[#E8E8E8] rounded-[14px] text-center text-[#6B6B6B]">Pilih lamaran di sebelah kiri untuk melihat detail.</div>
              )}
            </aside>

          </div>

        </div>
      </main>
    </div>
  );
}
