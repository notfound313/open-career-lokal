'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sidebar } from '@/components/Sidebar';

interface ApplicationItem {
  id: string;
  perusahaan: string;
  posisi: string;
  lokasi: string;
  status: string;
  skor?: number;
  updatedAt?: string;
  ditemukan?: string;
  catatan_sistem?: string;
}

type FollowupTab = 'all' | 'needs_action' | 'applied' | 'interview';

export default function FollowupPage() {
  const [apps, setApps] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FollowupTab>('all');
  const [selectedApp, setSelectedApp] = useState<ApplicationItem | null>(null);
  const [draftMessage, setDraftMessage] = useState('');
  const [copyStatus, setCopyStatus] = useState('Salin pesan');
  const [statusMessage, setStatusMessage] = useState('');
  const [reminderDate, setReminderDate] = useState('2026-12-28');
  const [channel, setChannel] = useState('email');
  const [followupDays, setFollowupDays] = useState(7);

  function loadApps() {
    Promise.all([
      fetch('/api/applications').then(res => res.json()),
      fetch('/api/profile').then(res => res.json()).catch(() => ({})),
    ])
      .then(([appData, profileData]) => {
        if (appData.success && appData.applications) {
          const list = appData.applications;
          setApps(list);
          if (list.length > 0 && !selectedApp) {
            setSelectedApp(list[0]);
            setDraftMessage(`Halo Tim Rekrutmen ${list[0].perusahaan}, saya ingin menindaklanjuti lamaran untuk posisi ${list[0].posisi}. Terima kasih.`);
          }
        }
        if (typeof profileData.followup_days === 'number') {
          setFollowupDays(profileData.followup_days);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  useEffect(() => {
    loadApps();
  }, []);

  const now = new Date().getTime();
  const DAY_MS = 24 * 60 * 60 * 1000;

  // Filter applications that need follow-up:
  // - needs_action (always show)
  // - interview (always show)
  // - applied: only if days passed >= followupDays (if no date, exclude or require date)
  const relevantApps = apps.filter(app => {
    if (app.status === 'needs_action' || app.catatan_sistem) return true;
    if (app.status === 'interview') return true;
    if (app.status === 'applied' || app.status === 'pre-evaluated') {
      const dateStr = app.updatedAt || app.ditemukan;
      if (!dateStr) return false; // jika belum ada tanggal, jangan tampilkan dulu
      const appTime = new Date(dateStr).getTime();
      const daysPassed = (now - appTime) / DAY_MS;
      return daysPassed >= followupDays;
    }
    return false; // status lain (skipped, evaluated, reviewed, rejected, offer) tidak tampil di followup kecuali memenuhi kondisi di atas
  });

  const needsActionCount = relevantApps.filter(a => a.status === 'needs_action' || a.catatan_sistem).length;
  const appliedCount = relevantApps.filter(a => a.status === 'applied' || a.status === 'pre-evaluated' || a.status === 'evaluated').length;
  const interviewCount = relevantApps.filter(a => a.status === 'interview').length;
  const followedUpCount = relevantApps.filter(a => a.status === 'offer' || a.status === 'reviewed').length;

  const filteredApps = relevantApps.filter(app => {
    if (activeTab === 'all') return true;
    if (activeTab === 'needs_action') return app.status === 'needs_action' || app.catatan_sistem;
    if (activeTab === 'applied') return app.status === 'applied' || app.status === 'pre-evaluated';
    if (activeTab === 'interview') return app.status === 'interview';
    return true;
  });

  function handleSelectItem(app: ApplicationItem) {
    setSelectedApp(app);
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
              <p className="font-body text-sm text-[#6B6B6B]">Pantau lamaran yang perlu tindakan manual, menunggu balasan, dan jadwal tindak lanjut.</p>
            </div>
          </header>

          {statusMessage && (
            <div className="bg-[#E9F9EF] text-[#1F7A45] rounded-[8px] px-4 py-3 text-sm font-medium">
              {statusMessage}
            </div>
          )}

          {/* Ringkasan */}
          <section aria-label="Ringkasan tindak lanjut" className="grid grid-cols-2 lg:grid-cols-4 border border-[#E8E8E8] rounded-[14px] bg-white overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-[#E8E8E8]">
            <div className="p-4 flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">PERLU TINDAKAN</span>
              <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#8A5A00] tabular-nums">{needsActionCount}</span>
            </div>
            <div className="p-4 flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">MENUNGGU BALASAN</span>
              <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#171717] tabular-nums">{appliedCount}</span>
            </div>
            <div className="p-4 flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">JADWAL INTERVIEW</span>
              <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#1F7A45] tabular-nums">{interviewCount}</span>
            </div>
            <div className="p-4 flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">SUDAH FOLLOW-UP</span>
              <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#171717] tabular-nums">{followedUpCount}</span>
            </div>
          </section>

          {/* Filter Tabs */}
          <div role="tablist" aria-label="Filter status follow-up" className="flex flex-wrap items-center gap-1">
            {[
              { key: 'all', label: 'Semua', count: relevantApps.length },
              { key: 'needs_action', label: 'Perlu tindakan', count: needsActionCount },
              { key: 'applied', label: 'Menunggu balasan', count: appliedCount },
              { key: 'interview', label: 'Interview', count: interviewCount },
            ].map(tab => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                onClick={() => setActiveTab(tab.key as FollowupTab)}
                className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-[9999px] text-xs font-medium transition-colors ${
                  activeTab === tab.key ? 'bg-[#111111] text-white' : 'bg-[#F8F8F8] text-[#6B6B6B] hover:text-[#171717] border border-[#E8E8E8]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums">{tab.count}</span>
              </button>
            ))}
          </div>

          {/* Grid 2 Kolom */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

            {/* Kolom Kiri */}
            <section aria-label="Daftar lamaran follow-up" className="lg:col-span-7 flex flex-col gap-3">
              {loading ? (
                <div className="p-8 text-center text-[#6B6B6B]">Memuat data lamaran...</div>
              ) : filteredApps.length === 0 ? (
                <div className="p-8 border border-[#E8E8E8] rounded-[14px] text-center text-[#6B6B6B]">Tidak ada lamaran dalam kategori ini. Pastikan ada file yaml di data/applications/.</div>
              ) : (
                filteredApps.map(app => {
                  const isSelected = selectedApp?.id === app.id;
                  const initials = app.perusahaan ? app.perusahaan.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : 'PT';
                  const statusBg = app.status === 'interview' ? 'bg-[#E9F9EF] text-[#1F7A45]' : app.status === 'needs_action' ? 'bg-[#FFF7E0] text-[#8A5A00]' : 'bg-[#EEF2FF] text-[#2F55D4]';
                  const dotBg = app.status === 'interview' ? 'bg-[#1F7A45]' : app.status === 'needs_action' ? 'bg-[#8A5A00]' : 'bg-[#2F55D4]';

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
                            <span className={`w-2 h-2 rounded-full absolute -top-0.5 -right-0.5 ring-2 ring-white ${dotBg}`} aria-hidden="true"></span>
                          </div>
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <h2 className="font-semibold text-sm text-[#171717] truncate">{app.posisi}</h2>
                            <p className="text-xs text-[#6B6B6B] truncate">{app.perusahaan} &middot; {app.lokasi || 'Indonesia'}</p>
                          </div>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 ${statusBg}`}>
                          {app.status === 'interview' ? 'Interview' : app.status === 'needs_action' ? 'Perlu tindakan' : app.status}
                        </span>
                      </header>
                      <div className="bg-[#F8F8F8] rounded-[10px] px-3 py-2 flex items-center justify-between gap-2">
                        <span className="text-xs text-[#171717] truncate">{app.catatan_sistem || 'Status lamaran aktif dalam pipeline.'}</span>
                        <span className="text-xs text-[#6B6B6B] tabular-nums shrink-0">{app.ditemukan ? new Date(app.ditemukan).toLocaleDateString('id-ID') : 'Baru'}</span>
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
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 ${
                      selectedApp.status === 'interview' ? 'bg-[#E9F9EF] text-[#1F7A45]' : selectedApp.status === 'needs_action' ? 'bg-[#FFF7E0] text-[#8A5A00]' : 'bg-[#EEF2FF] text-[#2F55D4]'
                    }`}>
                      {selectedApp.status === 'interview' ? 'Interview' : selectedApp.status === 'needs_action' ? 'Perlu tindakan' : selectedApp.status}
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
                      <button type="button" onClick={() => updateStatus('applied')} className="px-3 py-2 rounded-[8px] bg-[#111111] text-white text-xs font-medium hover:opacity-90 transition-colors">
                        Tandai Applied
                      </button>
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
                    <p className="text-xs text-[#6B6B6B]">Lamaran langsung dikirim ke {selectedApp.perusahaan}.</p>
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
