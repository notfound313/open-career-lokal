'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface AppItem {
  id: string;
  perusahaan: string;
  posisi: string;
  lokasi: string;
  skor: number;
  status: string;
  url: string;
}

export default function Home() {
  const [apps, setApps] = useState<AppItem[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState<'skor' | 'tanggal'>('skor');

  useEffect(() => {
    fetch('/api/applications')
      .then(res => res.json())
      .then(data => {
        if (data.applications) setApps(data.applications);
      })
      .catch(() => {});
  }, []);

  const counts = {
    all: apps.length,
    reviewed: apps.filter(a => a.status === 'reviewed').length,
    applying_applied: apps.filter(a => ['applying', 'applied'].includes(a.status)).length,
    needs_action: apps.filter(a => a.status === 'needs_action').length,
  };

  const filtered = apps.filter(a => {
    const matchSearch = a.perusahaan.toLowerCase().includes(search.toLowerCase()) ||
                        a.posisi.toLowerCase().includes(search.toLowerCase()) ||
                        a.lokasi.toLowerCase().includes(search.toLowerCase());
    if (filterStatus === 'reviewed') return matchSearch && a.status === 'reviewed';
    if (filterStatus === 'ready') return matchSearch && a.status === 'evaluated';
    if (filterStatus === 'action') return matchSearch && a.status === 'needs_action';
    if (filterStatus === 'applied') return matchSearch && ['applied', 'interview', 'offer'].includes(a.status);
    return matchSearch;
  });

  // Render score ruler (penggaris skor 1-5 with threshold 4.0 bar)
  function renderScoreRuler(score: number) {
    const pct = Math.max(0, Math.min(100, ((score - 1) / 4) * 100));
    return (
      <div className="flex items-center gap-2">
        <div className="relative w-24 h-3 bg-gray-200 rounded overflow-hidden">
          <div className="absolute top-0 bottom-0 left-[75%]" title="Ambang 4.0"></div>
          <div className="absolute top-0 bottom-0 left-0 bg-primary rounded" style={{ width: `${pct}%` }}></div>
        </div>
        <span className="font-mono text-sm font-semibold">{score.toFixed(1)}</span>
      </div>
    );
  }

  return (
    <main className="max-w-6xl mx-auto p-6 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Lamaran Pekerjaan</h1>
          <p className="text-sm text-gray-600">Meja periksa berkas: baca, putuskan, kirim.</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <input
            type="text"
            placeholder="Cari perusahaan, posisi..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="px-3 py-2 border rounded-md text-sm w-full md:w-64 bg-surface"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4 mb-6 text-sm">
        <button onClick={() => setFilterStatus('all')} className={`px-3 py-1.5 rounded-md ${filterStatus === 'all' ? 'bg-primary text-white font-semibold' : 'bg-surface border'}`}>
          Semua ({counts.all})
        </button>
        <button onClick={() => setFilterStatus('ready')} className={`px-3 py-1.5 rounded-md ${filterStatus === 'ready' ? 'bg-primary text-white font-semibold' : 'bg-surface border'}`}>
          Perlu review ({counts.reviewed})
        </button>
        <button onClick={() => setFilterStatus('action')} className={`px-3 py-1.5 rounded-md ${filterStatus === 'action' ? 'bg-primary text-white font-semibold' : 'bg-surface border'}`}>
          Perlu tindakan ({counts.needs_action})
        </button>
        <button onClick={() => setFilterStatus('applied')} className={`px-3 py-1.5 rounded-md ${filterStatus === 'applied' ? 'bg-primary text-white font-semibold' : 'bg-surface border'}`}>
          Terkirim / Lainnya ({counts.applying_applied})
        </button>
      </div>

      <div className="bg-surface border rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b bg-gray-50 text-xs font-semibold uppercase text-gray-500">
              <th className="p-4">Perusahaan / Posisi</th>
              <th className="p-4">Skor</th>
              <th className="p-4">Status</th>
              <th className="p-4">Lokasi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-8 text-center text-gray-500">
                  Belum ada lamaran. Jalankan mode scan lalu pipeline di CLI.
                </td>
              </tr>
            ) : (
              filtered.map(app => (
                <tr key={app.id} className="border-b hover:bg-gray-50 transition cursor-pointer" onClick={() => window.location.href = `/lamaran/${app.id}`}>
                  <td className="p-4">
                    <div className="font-semibold text-primary">{app.perusahaan}</div>
                    <div className="text-sm text-gray-700">{app.posisi}</div>
                  </td>
                  <td className="p-4">
                    {renderScoreRuler(app.skor)}
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      app.status === 'reviewed' || app.status === 'applied' ? 'bg-green-100 text-ok' :
                      app.status === 'needs_action' ? 'bg-amber-100 text-warn' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {app.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-600">{app.lokasi}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
