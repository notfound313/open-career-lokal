'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/Sidebar';
import { Panel } from '@/components/ui';

interface ApplicationItem {
  id: string;
  perusahaan: string;
  posisi: string;
  lokasi: string;
  status: string;
  catatan_sistem?: string;
  interviewData?: any;
}

export default function InterviewIndexPage() {
  const [items, setItems] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'interview' | 'applied'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'perusahaan' | 'persiapan' | 'tanya_jawab' | 'tanya_rekruter'>('perusahaan');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/applications')
      .then(res => res.json())
      .then(async data => {
        if (data.success && data.applications) {
          const filtered = data.applications.filter((app: ApplicationItem) =>
            ['interview', 'applied', 'offer'].includes(app.status)
          );

          {/* Fetch interview markdown/details for each if available
          const enhanced = await Promise.all(filtered.map(async (app: any) => {
            try {
              const res = await fetch(`/api/applications/${app.id}`);
              const detail = await res.json();
              return { ...app, interviewData: detail.application };
            } catch {
              return app;
            }
          })); */}
          setItems(filtered);
          if (filtered.length > 0) {
            setSelectedId(filtered[0].id);
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Fetch individual details including interviewContent when selectedId changes
  const [selectedItemDetail, setSelectedItemDetail] = useState<any>(null);
  useEffect(() => {
    if (!selectedId) {
      setSelectedItemDetail(null);
      return;
    }
    fetch(`/api/applications/${selectedId}`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.application) {
          setSelectedItemDetail(data.application);
        }
      })
      .catch(() => setSelectedItemDetail(null));
  }, [selectedId]);

  const scheduledCount = items.filter(i => i.status === 'interview').length;
  const appliedCount = items.filter(i => i.status === 'applied' || i.status === 'offer').length;

  const filteredItems = items.filter(item => {
    if (filter === 'all') return true;
    if (filter === 'interview') return item.status === 'interview';
    if (filter === 'applied') return item.status === 'applied' || item.status === 'offer';
    return true;
  });

  const selectedItem = items.find(i => i.id === selectedId) || filteredItems[0] || items[0];
  const activeApp = selectedItemDetail || selectedItem;

  return (
    <AppShell active="interview">
      <Panel>
        <div className="flex flex-col gap-6">
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-[24px] leading-[32px] font-semibold tracking-[-0.3px] text-[#171717]">Persiapan Interview</h1>
              <p className="font-body text-body-md text-[#6B6B6B]">Jadwal interview, ringkasan perusahaan, catatan teknis, tanya jawab, dan pertanyaan untuk rekruter.</p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F8F8F8] border border-[#E8E8E8] text-[#6B6B6B] self-start sm:self-auto shrink-0">
              <span className="material-symbols-outlined text-[16px] text-[#1F7A45]" aria-hidden="true">folder_open</span>
              <span className="font-label text-xs font-medium text-[#171717]">interview/*.md</span>
            </div>
          </header>

          <section aria-label="Ringkasan interview" className="grid grid-cols-2 lg:grid-cols-4 border border-[#E8E8E8] rounded-[14px] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E8E8E8] overflow-hidden">
            <div className="p-4 flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">TERJADWAL</span>
              <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#171717] tabular-nums">{scheduledCount}</span>
            </div>
            <div className="p-4 flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">MATERI SIAP</span>
              <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#1F7A45] tabular-nums">{scheduledCount}</span>
            </div>
            <div className="p-4 flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">APPLIED</span>
              <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#8A5A00] tabular-nums">{appliedCount}</span>
            </div>
            <div className="p-4 flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase tracking-[0.4px]">TOTAL AKTIF</span>
              <span className="font-headline text-[24px] leading-[32px] font-semibold text-[#6B6B6B] tabular-nums">{items.length}</span>
            </div>
          </section>

          <section aria-label="Filter persiapan interview" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-full font-label text-xs font-medium transition-colors ${
                filter === 'all' ? 'bg-[#111111] text-white' : 'bg-[#F8F8F8] text-[#6B6B6B] border border-[#E8E8E8] hover:text-[#171717]'
              }`}
            >
              Semua <span className="tabular-nums">{items.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('interview')}
              className={`px-4 py-2 rounded-full font-label text-xs font-medium transition-colors ${
                filter === 'interview' ? 'bg-[#111111] text-white' : 'bg-[#F8F8F8] text-[#6B6B6B] border border-[#E8E8E8] hover:text-[#171717]'
              }`}
            >
              Terjadwal <span className="tabular-nums">{scheduledCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('applied')}
              className={`px-4 py-2 rounded-full font-label text-xs font-medium transition-colors ${
                filter === 'applied' ? 'bg-[#111111] text-white' : 'bg-[#F8F8F8] text-[#6B6B6B] border border-[#E8E8E8] hover:text-[#171717]'
              }`}
            >
              Applied <span className="tabular-nums">{appliedCount}</span>
            </button>
          </section>

          {loading ? (
            <div className="text-[#6B6B6B] font-body text-sm py-12 text-center">Memuat data...</div>
          ) : filteredItems.length === 0 ? (
            <div className="border border-[#E8E8E8] rounded-[14px] bg-[#F8F8F8] p-8 text-center flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[36px] text-[#6B6B6B]" aria-hidden="true">psychology</span>
              <p className="font-body text-sm text-[#6B6B6B]">Belum ada lamaran dengan status interview atau applied.</p>
              <Link href="/tracker" className="text-[#111111] hover:underline font-label text-xs mt-2">
                Buka Tracker Lamaran &rarr;
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: List */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                {filteredItems.map(item => {
                  const initials = item.perusahaan ? item.perusahaan.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : 'PT';
                  const pillBg = item.status === 'interview' ? 'bg-[#E9F9EF] text-[#1F7A45]' : 'bg-[#EEF2FF] text-[#2F55D4]';
                  const dotBg = item.status === 'interview' ? 'bg-[#1F7A45]' : 'bg-[#2F55D4]';
                  const isSelected = selectedItem?.id === item.id;

                  return (
                    <article
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`cursor-pointer bg-white rounded-[14px] p-4 flex flex-col gap-3 transition-all ${
                        isSelected ? 'border-2 border-[#111111] shadow-sm' : 'border border-[#E8E8E8] hover:border-[#6B6B6B]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative w-10 h-10 rounded-[10px] bg-[#F8F8F8] border border-[#E8E8E8] flex items-center justify-center shrink-0">
                            <span className="font-label text-xs font-semibold text-[#171717]">{initials}</span>
                            <span className={`w-2 h-2 rounded-full absolute -top-0.5 -right-0.5 ring-2 ring-white ${dotBg}`} aria-hidden="true"></span>
                          </div>
                          <div className="min-w-0">
                            <h2 className="font-title text-sm font-semibold text-[#171717] truncate">{item.posisi}</h2>
                            <p className="font-body text-xs text-[#6B6B6B] truncate">{item.perusahaan} &middot; {item.lokasi || 'Indonesia'}</p>
                          </div>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 ${pillBg}`}>
                          {item.status}
                        </span>
                      </div>
                      <div className="bg-[#F8F8F8] rounded-[8px] px-3 py-1.5 flex items-center justify-between text-xs text-[#6B6B6B]">
                        <span className="truncate">interview/{item.id}.md</span>
                        <span className="text-[#1F7A45] font-medium shrink-0">Materi siap</span>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Right Column: Detail */}
              <div className="lg:col-span-7">
                {selectedItem ? (
                  <div className="bg-white border border-[#E8E8E8] rounded-[14px] p-6 flex flex-col gap-6 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#E8E8E8] pb-4">
                      <div>
                        <h2 className="font-title text-lg font-semibold text-[#171717]">{activeApp.perusahaan} · {activeApp.posisi}</h2>
                        <p className="font-body text-xs text-[#6B6B6B] mt-1">Status: <span className="font-medium text-[#171717] uppercase">{activeApp.status}</span> &middot; Lokasi: {activeApp.lokasi || 'Remote'}</p>
                      </div>
                      <Link
                        href={`/interview/${activeApp.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#111111] text-white font-label text-xs font-medium hover:opacity-90 transition-opacity self-start"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_new</span>
                        Buka Halaman Detail
                      </Link>
                    </div>

                    {/* Sub-tabs */}
                    <div role="tablist" aria-label="Tab detail" className="flex flex-wrap items-center gap-2 border-b border-[#E8E8E8] pb-4">
                      {[
                        { key: 'perusahaan', label: 'Perusahaan' },
                        { key: 'persiapan', label: 'Persiapan' },
                        { key: 'tanya_jawab', label: 'Tanya jawab' },
                        { key: 'tanya_rekruter', label: 'Tanya rekruter' },
                      ].map(t => (
                        <button
                          key={t.key}
                          type="button"
                          role="tab"
                          aria-selected={activeTab === t.key}
                          onClick={() => setActiveTab(t.key as any)}
                          className={`px-4 py-2 rounded-[8px] font-label text-xs font-medium transition-colors ${
                            activeTab === t.key ? 'bg-[#111111] text-white' : 'bg-[#F8F8F8] text-[#6B6B6B] border border-[#E8E8E8] hover:text-[#171717]'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {/* Tab Contents */}
                    <div className="flex flex-col gap-4">
                      {activeTab === 'perusahaan' && (() => {
                        const content = activeApp.interviewContent || '';
                        return (
                          <div className="flex flex-col gap-4">
                            <div className="bg-[#F8F8F8] rounded-[10px] p-4 flex flex-col gap-3 border border-[#E8E8E8]">
                              <span className="font-label text-[11px] font-semibold text-[#6B6B6B] uppercase">INFORMASI PERUSAHAAN &amp; POSISI</span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-body text-sm text-[#171717]">
                                <div className="bg-white p-3 rounded-[8px] border border-[#E8E8E8]">
                                  <span className="text-xs text-[#6B6B6B] block mb-1">Perusahaan</span>
                                  <span className="font-semibold">{activeApp.perusahaan}</span>
                                </div>
                                <div className="bg-white p-3 rounded-[8px] border border-[#E8E8E8]">
                                  <span className="text-xs text-[#6B6B6B] block mb-1">Posisi</span>
                                  <span className="font-semibold">{activeApp.posisi}</span>
                                </div>
                              </div>
                            </div>
                            <div className="bg-white rounded-[10px] p-4 flex flex-col gap-3 border border-[#E8E8E8]">
                              <span className="font-label text-[11px] font-semibold text-[#6B6B6B] uppercase">HASIL RISET WAWANCARA</span>
                              {content ? (
                                <div className="flex flex-col gap-3">
                                  {content.split(/^##\s+/m).filter(Boolean).map((sec: string, idx: number) => {
                                    const lines = sec.trim().split('\n');
                                    const title = lines[0].replace(/^[0-9\.\s]+/, '').trim();
                                    // Hanya tampilkan bagian Profil Perusahaan di panel kanan indeks
                                    if (!title.toLowerCase().includes('profil perusahaan')) return null;
                                    const body = lines.slice(1).map(l => l.trim()).filter(Boolean);
                                    if (body.length === 0) return null;
                                    return (
                                      <div key={idx} className="bg-[#F8F8F8] rounded-[8px] p-3 border border-[#E8E8E8] flex flex-col gap-1.5">
                                        <span className="font-label text-xs font-semibold text-[#171717]">{title}</span>
                                        <div className="font-body text-xs text-[#6B6B6B] space-y-1">
                                          {body.map((line: string, i: number) => {
                                            const cleaned = line.replace(/^[-*]\s+/, '');
                                            const parts = cleaned.split(/\*\*(.*?)\*\*/g);
                                            return (
                                              <p key={i}>
                                                {parts.map((part, pIdx) => (
                                                  pIdx % 2 === 1 ? <strong key={pIdx} className="font-semibold text-[#171717]">{part}</strong> : part
                                                ))}
                                              </p>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="font-body text-xs text-[#6B6B6B]">Belum ada file <code className="font-mono text-[#171717]">interview/{activeApp.id}.md</code>.</p>
                              )}
                            </div>
                            <div className="bg-[#F8F8F8] rounded-[10px] p-3 text-xs text-[#6B6B6B] flex items-center justify-between">
                              <span>File Sumber:</span>
                              <code className="text-[#171717] font-mono">interview/{activeApp.id}.md</code>
                            </div>
                          </div>
                        );
                      })()}

                      {activeTab === 'persiapan' && (
                        <div className="flex flex-col gap-4">
                          <div className="bg-[#F8F8F8] rounded-[10px] p-4 flex flex-col gap-3 border border-[#E8E8E8]">
                            <span className="font-label text-[11px] font-semibold text-[#6B6B6B] uppercase">STRATEGI &amp; PENYELARASAN CV</span>
                            <ul className="flex flex-col gap-2.5 font-body text-sm text-[#171717]">
                              <li className="flex items-start gap-2">
                                <span className="material-symbols-outlined text-[18px] text-[#1F7A45] shrink-0 mt-0.5">check_circle</span>
                                <span>Fokus pada kecocokan skill utama untuk posisi {activeApp.posisi} di {activeApp.perusahaan}.</span>
                              </li>
                              <li className="flex items-start gap-2">
                                <span className="material-symbols-outlined text-[18px] text-[#1F7A45] shrink-0 mt-0.5">check_circle</span>
                                <span>Tinjau ulang riwayat proyek pada <code className="font-mono text-xs">cv.md</code> yang relevan dengan kebutuhan perusahaan ini.</span>
                              </li>
                            </ul>
                          </div>
                        </div>
                      )}

                      {activeTab === 'tanya_jawab' && (
                        <div className="flex flex-col gap-3">
                          <div className="border border-[#E8E8E8] rounded-[10px] p-4 bg-[#F8F8F8] flex flex-col gap-2">
                            <h4 className="font-title text-sm font-semibold text-[#171717]">Ceritakan tentang pengalaman Anda yang relevan dengan {activeApp.posisi}?</h4>
                            <p className="font-body text-xs text-[#6B6B6B]">Gunakan metode STAR (Situation, Task, Action, Result) untuk merinci kontribusi nyata pada proyek sebelumnya.</p>
                          </div>
                          <div className="border border-[#E8E8E8] rounded-[10px] p-4 bg-[#F8F8F8] flex flex-col gap-2">
                            <h4 className="font-title text-sm font-semibold text-[#171717]">Bagaimana Anda menghadapi kendala teknis yang kompleks?</h4>
                            <p className="font-body text-xs text-[#6B6B6B]">Jelaskan proses troubleshooting, kolaborasi tim, dan solusi efektif yang diterapkan.</p>
                          </div>
                        </div>
                      )}

                      {activeTab === 'tanya_rekruter' && (
                        <div className="flex flex-col gap-2.5 font-body text-sm text-[#171717]">
                          <div className="p-3.5 rounded-[10px] bg-[#F8F8F8] border border-[#E8E8E8] flex items-center justify-between gap-3">
                            <span>Bagaimana ekspektasi kesuksesan untuk peran {activeApp.posisi} dalam 3 bulan pertama di {activeApp.perusahaan}?</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(`Bagaimana ekspektasi kesuksesan untuk peran ${activeApp.posisi} dalam 3 bulan pertama di ${activeApp.perusahaan}?`);
                                setCopied(true);
                                setTimeout(() => setCopied(false), 1500);
                              }}
                              className="px-2.5 py-1 rounded bg-white border border-[#E8E8E8] text-xs font-medium hover:bg-[#F8F8F8] shrink-0"
                            >
                              {copied ? 'Tersalin' : 'Salin'}
                            </button>
                          </div>
                          <div className="p-3.5 rounded-[10px] bg-[#F8F8F8] border border-[#E8E8E8] flex items-center justify-between gap-3">
                            <span>Apa tantangan teknis atau produk terbesar yang sedang dihadapi tim saat ini?</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText('Apa tantangan teknis atau produk terbesar yang sedang dihadapi tim saat ini?');
                                setCopied(true);
                                setTimeout(() => setCopied(false), 1500);
                              }}
                              className="px-2.5 py-1 rounded bg-white border border-[#E8E8E8] text-xs font-medium hover:bg-[#F8F8F8] shrink-0"
                            >
                              {copied ? 'Tersalin' : 'Salin'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="border border-[#E8E8E8] rounded-[14px] bg-[#F8F8F8] p-8 text-center text-[#6B6B6B]">
                    Pilih salah satu lamaran di sebelah kiri untuk melihat detail persiapan interview.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Panel>
    </AppShell>
  );
}


