'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface ApplicationDetail {
  id: string;
  url: string;
  perusahaan: string;
  posisi: string;
  lokasi: string;
  skor: number;
  status: string;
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

export default function ApplicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [activeTab, setActiveTab] = useState<'laporan' | 'cv' | 'cover' | 'draf'>('laporan');
  const [reportContent, setReportContent] = useState('');
  const [cvContent, setCvContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');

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
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [params.id]);

  async function handleStatusChange(newStatus: string) {
    if (!app) return;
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
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function handleApply() {
    if (!app) return;
    try {
      const res = await fetch(`/api/applications/${app.id}/apply`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        router.refresh();
        window.location.reload();
      } else {
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  }

  if (loading) return <div className="p-8 text-center">Memuat...</div>;
  if (!app) return <div className="p-8 text-center">Lamaran tidak ditemukan.</div>;

  const isReviewed = app.status === 'reviewed' || app.status === 'applied' || app.status === 'interview' || app.status === 'offer';

  return (
    <main className="max-w-7xl mx-auto p-6 font-sans">
      <div className="flex items-center justify-between mb-4">
        <Link href="/" className="text-primary hover:underline text-sm font-semibold">
          ‹ Kembali ke daftar
        </Link>
        <a href={app.url} target="_blank" rel="noopener noreferrer" className="text-sm px-3 py-1.5 border rounded-md hover:bg-gray-50">
          Buka lowongan ↗
        </a>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-bold">{app.perusahaan}, {app.posisi}</h1>
        <p className="text-sm text-gray-600">{app.lokasi} • Sumber: {app.url}</p>
      </div>

      {actionMessage && <div className="mb-4 p-3 bg-green-50 text-ok rounded text-sm">{actionMessage}</div>}
      {app.catatan_sistem && <div className="mb-4 p-3 bg-amber-50 text-warn rounded text-sm">Catatan sistem: {app.catatan_sistem}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Tabs Content */}
        <div className="lg:col-span-2 bg-surface border rounded-lg shadow-sm flex flex-col">
          <div className="flex border-b bg-gray-50 text-sm font-medium">
            <button onClick={() => setActiveTab('laporan')} className={`px-4 py-3 border-b-2 ${activeTab === 'laporan' ? 'border-primary text-primary font-semibold bg-white' : 'border-transparent text-gray-600'}`}>
              Laporan
            </button>
            <button onClick={() => setActiveTab('cv')} className={`px-4 py-3 border-b-2 ${activeTab === 'cv' ? 'border-primary text-primary font-semibold bg-white' : 'border-transparent text-gray-600'}`}>
              CV
            </button>
            <button onClick={() => setActiveTab('cover')} className={`px-4 py-3 border-b-2 ${activeTab === 'cover' ? 'border-primary text-primary font-semibold bg-white' : 'border-transparent text-gray-600'}`}>
              Cover Letter
            </button>
            <button onClick={() => setActiveTab('draf')} className={`px-4 py-3 border-b-2 ${activeTab === 'draf' ? 'border-primary text-primary font-semibold bg-white' : 'border-transparent text-gray-600'}`}>
              Draf Form ({app.draf_form?.length || 0})
            </button>
          </div>

          <div className="p-6 flex-1 overflow-y-auto max-h-[600px] text-sm">
            {activeTab === 'laporan' && (
              <div className="font-serif whitespace-pre-wrap leading-relaxed">{reportContent || 'Belum ada laporan.'}</div>
            )}
            {activeTab === 'cv' && (
              <div>
                <div className="mb-4 flex gap-2">
                  {app.file?.cv && <a href={`/api/files?path=${encodeURIComponent(app.file.cv)}`} download className="px-3 py-1.5 bg-primary text-white rounded text-xs">Unduh Teks CV</a>}
                  {app.file?.cv && <a href={`/api/files?path=${encodeURIComponent(app.file.cv.replace('cv.txt', 'cv.pdf'))}`} target="_blank" className="px-3 py-1.5 border rounded text-xs">Pratinjau PDF CV</a>}
                </div>
                <pre className="font-mono text-xs bg-gray-50 p-4 rounded whitespace-pre-wrap">{cvContent || 'CV tidak ditemukan.'}</pre>
              </div>
            )}
            {activeTab === 'cover' && (
              <div>{app.file?.cover ? <p>Cover letter tersedia.</p> : <p className="text-gray-500">Tidak ada cover letter yang diminta/dibuat.</p>}</div>
            )}
            {activeTab === 'draf' && (
              <div className="space-y-4">
                {app.draf_form && app.draf_form.length > 0 ? (
                  app.draf_form.map((d, i) => (
                    <div key={i} className="p-3 border rounded bg-gray-50">
                      <div className="font-semibold text-gray-800">{d.pertanyaan} {d.wajib && <span className="text-red-500">*</span>}</div>
                      <div className="mt-1 text-gray-700 bg-white p-2 border rounded">{d.jawaban || <span className="text-gray-400 italic">[Kosong]</span>}</div>
                      <div className="mt-1 text-xs text-gray-500">Sumber: {d.sumber}</div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500">Belum ada draf jawaban form.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Decision Panel */}
        <div className="bg-surface border rounded-lg shadow-sm p-6 flex flex-col gap-6 h-fit">
          <div>
            <div className="text-xs uppercase text-gray-500 font-semibold mb-1">Skor Kecocokan</div>
            <div className="flex items-center gap-3">
              <div className="text-3xl font-bold font-mono">{app.skor?.toFixed(1)}</div>
              <div className="text-xs text-gray-600">Ambang rekomendasi: 4.0</div>
            </div>
          </div>

          <div>
            <div className="text-xs uppercase text-gray-500 font-semibold mb-1">Status Saat Ini</div>
            <div className={`font-semibold px-3 py-1 rounded w-fit text-sm ${
              app.status === 'reviewed' || app.status === 'applied' ? 'bg-green-100 text-ok' :
              app.status === 'needs_action' ? 'bg-amber-100 text-warn' : 'bg-gray-100 text-gray-700'
            }`}>
              {app.status}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {app.status !== 'reviewed' && (
              <button
                onClick={() => handleStatusChange('reviewed')}
                className="w-full py-2.5 px-4 bg-primary text-white rounded-md font-semibold text-sm hover:opacity-90 transition"
              >
                Tandai direview
              </button>
            )}

            <button
              onClick={handleApply}
              disabled={!isReviewed}
              className={`w-full py-2.5 px-4 rounded-md font-semibold text-sm transition ${
                isReviewed ? 'bg-ok text-white hover:opacity-90' : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              Apply
            </button>
            <p className="text-xs text-gray-500 text-center">Lamaran langsung dikirim ke {app.perusahaan}.</p>
          </div>

          <div className="border-t pt-4">
            <label className="text-xs uppercase text-gray-500 font-semibold block mb-2">Ubah Status Manual</label>
            <select
              value={app.status}
              onChange={e => handleStatusChange(e.target.value)}
              className="w-full p-2 border rounded text-sm bg-surface"
            >
              <option value="evaluated">evaluated</option>
              <option value="reviewed">reviewed</option>
              <option value="applying">applying</option>
              <option value="applied">applied</option>
              <option value="interview">interview</option>
              <option value="offer">offer</option>
              <option value="needs_action">needs_action</option>
              <option value="failed">failed</option>
              <option value="discarded">discarded</option>
              <option value="rejected">rejected</option>
            </select>
          </div>

          <div className="border-t pt-4 text-xs text-gray-600">
            <div className="font-semibold mb-2">Riwayat</div>
            <div className="space-y-1">
              {app.riwayat?.map((r, i) => (
                <div key={i} className="flex justify-between">
                  <span>{r.dari || 'mulai'} → <b>{r.ke}</b></span>
                  <span className="text-gray-400">{new Date(r.waktu).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
