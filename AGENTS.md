# AGENTS.md: Open Career

Instruksi netral untuk agen AI (Claude Code, OpenCode, dll.) dalam mengelola pencarian kerja lokal.

## Aturan Utama
1. Data lokal adalah sumber kebenaran (`data/`, `config/`, `reports/`, `output/`).
2. Gunakan MCP Playwright untuk interaksi web (`browser_navigate`, `browser_snapshot`, `browser_fill_form`, dll.).
3. Jangan mengarang pengalaman, angka, jabatan, atau keahlian di CV. Semua klaim harus dapat ditelusuri ke `cv.md` atau `config/profile.yml`.
4. Jika situs meminta login atau CAPTCHA, berhenti pada situs tersebut, catat di `catatan_sistem`, lalu tanyakan tindakan kepada pengguna dengan pilihan: **done** (lanjutkan proses jika sudah diselesaikan), **stop** (hentikan proses), atau **next** (lanjut ke URL/situs selanjutnya).
5. Gunakan `scripts/store.mjs` atau penulisan atomik untuk memperbarui data YAML/Markdown.
6. Saat setup profil (`config/profile.yml`), agen dapat mengajukan pertanyaan interaktif kepada pengguna untuk melengkapi informasi yang diperlukan.

## Mode Kerja & Workflow
- **scan**: Memindai portal lowongan berdasarkan setiap kombinasi `roles` dan `locations` di `config/profile.yml` secara berurutan, menerapkan filter `max_age_days` (lama postingan) dan deduplikasi ketat, lalu menyimpan ke `data/pipeline.md`.
- **triage**: Penilaian cepat (skor 1-5) berdasarkan `modes/_brief.md`. Lowongan yang memenuhi `score_threshold` diberi status `pre-evaluated`, sedangkan di bawah threshold diberi status `skipped` dan disimpan ke `data/applications/`.
- **pipeline**: Evaluasi mendalam lowongan berstatus `pre-evaluated` yang melewati batas `score_threshold` (ambang batas skor), menghasilkan laporan (`reports/<id>.md`), PDF CV ter-generate (`output/<id>/`), dan draf form.
- **pdf**: Menyusun ulang dan merender PDF CV yang ramah ATS via `output/<id>/cv.txt` dan `render_cv.py`.
- **apply**: Mengisi form lamaran dan mengirimnya berdasarkan data yang sudah direview.
- **followup**: Membuat draf pesan tindak lanjut (follow-up) di `followup/<id>.md` berdasarkan jadwal pengingat lamaran `applied`.
- **interview**: Melakukan riset perusahaan dan membuat persiapan wawancara di `interview/<id>.md` untuk lamaran berstatus `applied` atau `interview`.
