'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { AppShell } from '@/components/Sidebar';
import { Panel } from '@/components/ui';

export default function InterviewPage() {
  const params = useParams();
  const id = params?.id as string;
  const [app, setApp] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'perusahaan' | 'persiapan' | 'tanya_jawab' | 'tanya_rekruter'>('perusahaan');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    fetch(`/api/applications/${id}`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.application) {
          setApp(data.application);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (!id) {
    return (
      <AppShell active="interview">
        <Panel>
          <div className="border border-[#E8E8E8] rounded-[14px] bg-[#F8F8F8] p-8 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[36px] text-[#6B6B6B]" aria-hidden="true">psychology</span>
            <p className="font-body text-sm text-[#6B6B6B]">Belum ada lamaran yang dipilih untuk persiapan interview.</p>
            <Link href="/interview" className="text-[#111111] hover:underline font-label text-xs mt-2">
              &larr; Kembali ke Daftar Interview
            </Link>
          </div>
        </Panel>
      </AppShell>
    );
  }

  return (
    <AppShell active="interview">
      <Panel>
        {loading ? (
          <div className="text-[#6B6B6B] font-body text-sm py-12 text-center">Memuat data interview...</div>
        ) : !app ? (
          <div className="border border-[#E8E8E8] rounded-[14px] bg-[#F8F8F8] p-8 text-center font-body text-sm text-[#6B6B6B]">
            Lamaran tidak ditemukan.
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4 flex-wrap border-b border-[#E8E8E8] pb-4">
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <Link href="/interview" className="font-label text-xs text-[#6B6B6B] hover:text-[#171717]">&larr; Interview</Link>
                  <span className="text-[#6B6B6B]">&middot;</span>
                  <span className="font-label text-xs text-[#171717]">{app.perusahaan}</span>
                </div>
                <h1 className="font-title text-xl font-semibold text-[#171717]">{app.posisi} — Persiapan Wawancara</h1>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`claude -p "interview ${app.id}"`);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="px-4 py-2 rounded-[8px] bg-white border border-[#E8E8E8] text-[#171717] font-label text-xs font-medium hover:bg-[#F8F8F8] transition-colors"
                >
                  {copied ? 'Perintah disalin!' : 'Salin Perintah CLI'}
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div role="tablist" aria-label="Tab interview" className="flex flex-wrap items-center gap-2 border-b border-[#E8E8E8] pb-4">
              {[
                { key: 'perusahaan', label: 'Perusahaan & Ringkasan' },
                { key: 'persiapan', label: 'Strategi' },
                { key: 'tanya_jawab', label: 'Tanya Jawab STAR' },
                { key: 'tanya_rekruter', label: 'Pertanyaan Rekruter' },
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

            <div className="bg-white border border-[#E8E8E8] rounded-[14px] p-6 shadow-sm flex flex-col gap-4">
              {activeTab === 'perusahaan' && (
                <div className="flex flex-col gap-4">
                  <h2 className="font-title base font-semibold text-[#171717]">Ringkasan Perusahaan &amp; Posisi</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 bg-[#F8F8F8] rounded-[10px] border border-[#E8E8E8]">
                      <span className="text-xs text-[#6B6B6B] block mb-1">Perusahaan</span>
                      <span className="font-semibold text-[#171717]">{app.perusahaan}</span>
                    </div>
                    <div className="p-3.5 bg-[#F8F8F8] rounded-[10px] border border-[#E8E8E8]">
                      <span className="text-xs text-[#6B6B6B] block mb-1">Posisi</span>
                      <span className="font-semibold text-[#171717]">{app.posisi}</span>
                    </div>
                  </div>
                  {app.interviewContent ? (
                    <div className="flex flex-col gap-4">
                      {app.interviewContent.split(/^##\s+/m).filter(Boolean).map((sec: string, idx: number) => {
                        const lines = sec.trim().split('\n');
                        const title = lines[0].replace(/^[0-9\.\s]+/, '').trim();
                        const body = lines.slice(1).map(l => l.trim()).filter(Boolean);
                        if (!title || body.length === 0) return null;
                        return (
                          <div key={idx} className="bg-[#F8F8F8] rounded-[10px] p-4 border border-[#E8E8E8] flex flex-col gap-2">
                            <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase">{title}</span>
                            <div className="font-body text-sm text-[#171717] space-y-1.5">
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
                    <div className="p-4 bg-[#F8F8F8] rounded-[10px] border border-[#E8E8E8] text-xs text-[#6B6B6B]">
                      Belum ada file <code className="font-mono text-[#171717]">interview/{app.id}.md</code>. Jalankan perintah CLI untuk menghasilkan materi.
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'persiapan' && (
                <div className="flex flex-col gap-4">
                  <h2 className="font-title text-base font-semibold text-[#171717]">Strategi &amp; Penyelarasan Pengalaman</h2>
                  <div className="bg-[#F8F8F8] rounded-[10px] p-4 border border-[#E8E8E8] flex flex-col gap-3">
                    <span className="font-label text-xs font-semibold text-[#6B6B6B] uppercase">Fokus Utama Wawancara</span>
                    <ul className="flex flex-col gap-2 font-body text-sm text-[#171717]">
                      <li className="flex items-start gap-2">
                        <span className="material-symbols-outlined text-[18px] text-[#1F7A45] shrink-0 mt-0.5">check_circle</span>
                        <span>Kuasai pencocokan stack teknologi untuk posisi {app.posisi}.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="material-symbols-outlined text-[18px] text-[#1F7A45] shrink-0 mt-0.5">check_circle</span>
                        <span>Tinjau ulang portofolio dari <code className="font-mono text-xs">cv.md</code> yang relevan.</span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'tanya_jawab' && (
                <div className="flex flex-col gap-4">
                  <h2 className="font-title text-base font-semibold text-[#171717]">Tanya Jawab &amp; Panduan STAR</h2>
                  <div className="flex flex-col gap-3">
                    <div className="border border-[#E8E8E8] rounded-[10px] p-4 bg-[#F8F8F8] flex flex-col gap-2">
                      <h4 className="font-title text-sm font-semibold text-[#171717]">Ceritakan tantangan teknis tersulit yang pernah Anda selesaikan?</h4>
                      <p className="font-body text-xs text-[#6B6B6B]">Gunakan metode STAR: Situasi, Tugas, Aksi, dan Hasil nyata yang terukur.</p>
                    </div>
                    <div className="border border-[#E8E8E8] rounded-[10px] p-4 bg-[#F8F8F8] flex flex-col gap-2">
                      <h4 className="font-title text-sm font-semibold text-[#171717]">Bagaimana Anda memastikan kualitas kode dan kolaborasi tim?</h4>
                      <p className="font-body text-xs text-[#6B6B6B]">Soroti pentingnya code review, pengujian unit, dan komunikasi transparan.</p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'tanya_rekruter' && (
                <div className="flex flex-col gap-4">
                  <h2 className="font-title text-base font-semibold text-[#171717]">Pertanyaan untuk Rekruter</h2>
                  <div className="flex flex-col gap-3 font-body text-sm text-[#171717]">
                    <div className="p-3.5 rounded-[10px] bg-[#F8F8F8] border border-[#E8E8E8] flex items-center justify-between gap-3">
                      <span>Bagaimana ekspektasi sukses untuk peran {app.posisi} dalam 3 bulan pertama?</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(`Bagaimana ekspektasi sukses untuk peran ${app.posisi} dalam 3 bulan pertama?`);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 1500);
                        }}
                        className="px-2.5 py-1 rounded bg-white border border-[#E8E8E8] text-xs font-medium hover:bg-[#F8F8F8] shrink-0"
                      >
                        {copied ? 'Tersalin' : 'Salin'}
                      </button>
                    </div>
                    <div className="p-3.5 rounded-[10px] bg-[#F8F8F8] border border-[#E8E8E8] flex items-center justify-between gap-3">
                      <span>Apa tantangan terbesar yang sedang dihadapi tim saat ini?</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText('Apa tantangan terbesar yang sedang dihadapi tim saat ini?');
                          setCopied(true);
                          setTimeout(() => setCopied(false), 1500);
                        }}
                        className="px-2.5 py-1 rounded bg-white border border-[#E8E8E8] text-xs font-medium hover:bg-[#F8F8F8] shrink-0"
                      >
                        {copied ? 'Tersalin' : 'Salin'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </Panel>
    </AppShell>
  );
}

