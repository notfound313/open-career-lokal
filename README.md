# Open Career

Alat pencarian kerja lokal yang berjalan di komputer sendiri (Local-first AI Career Agent & Tracker).

## Fitur Utama

- **Local-First & Privacy**: Semua data tersimpan di `data/`, `config/`, `reports/`, dan `output/` dalam format YAML & Markdown. Tidak ada database eksternal.
- **AI Agent Integration**: Didukung oleh Claude Code, OpenCode, atau agen lain via MCP Playwright untuk memindai lowongan, mengevaluasi, menyusun CV ramah ATS, dan mengirim lamaran.
- **Web Tracker (Next.js)**: Dashboard interaktif untuk melacak status lamaran, mereview draf, memantau persiapan interview (dengan parsing markdown terstruktur & pembersihan asterisk tebal), manajemen follow-up otomatis berdasarkan konfigurasi hari di `config/app.yml`, dan pengaturan profil interaktif.
- **Keamanan Ketat**: Bind lokal `127.0.0.1`, validasi Host/Origin pada rute tulis, spawn proses dengan argumen aman tanpa shell, serta pemeriksaan hash integritas persetujuan.

## Prasyarat

- Node.js 18+
- Python 3 (dengan `reportlab` untuk render PDF CV)
- Claude Code atau OpenCode dengan server MCP Playwright

## Cara Menjalankan

1. **Konfigurasi Profil**:
   Isi `config/profile.yml` dan letakkan file sumber CV di folder `cv/` (misal `cv/cv.id.md`).

2. **Menjalankan Web Tracker**:
   ```bash
   cd web
   npm install
   npm run dev
   ```
   Buka `http://127.0.0.1:3000` di browser.

3. **Mode Kerja CLI**:
   - `scan`: Memindai portal lowongan ke `data/pipeline.md`.
   - `triage`: Penilaian cepat (skor 1-5).
   - `pipeline`: Evaluasi mendalam, buat laporan, draf form, dan render PDF CV.
   - `pdf`: Render ulang CV ramah ATS (`render_cv.py`).
   - `apply`: Mengisi dan mengirim lamaran otomatis berdasarkan data yang disetujui di web.

## Lisensi

Mengambil referensi dari [Career Ops HQ](https://github.com/career-ops-hq/career-ops) (Lisensi MIT).

