# AGENTS.md: Career-Ops Lokal

Instruksi netral untuk agen AI (Claude Code, OpenCode, dll.) dalam mengelola pencarian kerja lokal.

## Aturan Utama
1. Data lokal adalah sumber kebenaran (`data/`, `config/`, `reports/`, `output/`).
2. Gunakan MCP Playwright untuk interaksi web (`browser_navigate`, `browser_snapshot`, `browser_fill_form`, dll.).
3. Jangan mengarang pengalaman, angka, jabatan, atau keahlian di CV. Semua klaim harus dapat ditelusuri ke `cv.md` atau `config/profile.yml`.
4. Jika situs meminta login atau CAPTCHA, berhenti pada situs tersebut, catat di `catatan_sistem`, dan lanjut ke situs berikutnya.
5. Gunakan `scripts/store.mjs` atau penulisan atomik untuk memperbarui data YAML/Markdown.

## Mode Kerja
- **scan**: Memindai portal lowongan di `config/portals.yml` atau URL langsung, menyimpan ke `data/pipeline.md`.
- **triage**: Penilaian cepat lanjut/lewati (skor 1-5) berdasarkan `modes/_brief.md` tanpa menulis file.
- **pipeline**: Evaluasi mendalam lowongan di inbox, buat laporan (`reports/<id>.md`), buat PDF CV (`output/<id>/`), dan draf form.
- **pdf**: Menyusun ulang dan merender PDF CV yang ramah ATS via `output/<id>/cv.txt` dan `render_cv.py`.
- **apply**: Mengisi form lamaran dan mengirimnya berdasarkan data yang sudah direview.
