# Desain: Career-Ops Lokal

## A. Desain teknis

### A1. Arsitektur

```
Claude Code / OpenCode / agen lain ──> modes/*.md ──> MCP Playwright ──> situs lowongan
        ▲                                   │
        │ spawn headless (apply)            ▼
   Next.js (127.0.0.1) <──────── data/, reports/, output/ (YAML, MD, PDF)
```

Tidak ada database dan tidak ada LLM API di aplikasi. Kecerdasan ada di agen, file adalah sumber kebenaran.

### A2. Struktur folder

```
career-ops-lokal/
├── AGENTS.md                  # instruksi utama, netral terhadap CLI
├── CLAUDE.md                  # mengimpor AGENTS.md
├── .mcp.json                  # MCP untuk Claude Code
├── opencode.json              # MCP untuk OpenCode
├── .claude/skills/career/SKILL.md
├── .claude/skills/adacareer-cv/
├── .opencode/commands/career.md
├── modes/
│   ├── _shared.md  _brief.md
│   └── scan.md  pipeline.md  triage.md  pdf.md  apply.md
├── config/
│   └── profile.yml  portals.yml  app.yml
├── cv.md  cv.pdf
├── data/
│   ├── pipeline.md
│   ├── applications/<id>.yaml
│   ├── runs/<id>.log
│   └── screenshots/<id>/
├── reports/<id>.md
├── output/<id>/               # cv.txt, cv.pdf, cover.pdf
├── templates/cover.html
├── scripts/                   # store.mjs, render-pdf.mjs, validate.mjs, pasang_skill_cv.py
└── web/                       # Next.js
```

Agen lain cukup diarahkan ke `AGENTS.md` dan diberi server MCP yang sama.

### A3. Konfigurasi MCP Playwright

Profil browser tetap (`.browser-profile`, masuk `.gitignore`) agar login manual tersimpan.

`.mcp.json`:
```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@latest", "--user-data-dir", ".browser-profile"]
    }
  }
}
```

`opencode.json`:
```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "playwright": {
      "type": "local",
      "command": ["npx", "@playwright/mcp@latest", "--user-data-dir", ".browser-profile"],
      "enabled": true
    }
  }
}
```

Ganti `@latest` dengan versi tetap saat implementasi. Satu profil hanya bisa dipakai satu browser, jadi scan, pipeline, dan apply tidak boleh berjalan bersamaan (dijaga lock).

### A4. Skema data

`config/profile.yml`:
```yaml
identitas: { nama: "", email: "", telepon: "", kota: "", linkedin: "" }
target:
  roles: []
  posisi: []          # level: junior, mid, senior
  lokasi: []
  tipe_kerja: []      # remote, hybrid, onsite
  kecualikan: []
jawaban_tetap:        # gaji, notice period, izin kerja, dll.
  ekspektasi_gaji: ""
  notice_period: ""
```

`config/portals.yml`:
```yaml
portals:
  - { nama: "", url: "", aktif: true, maks_halaman: 3 }
```

`config/app.yml`:
```yaml
agent: claude
agents:
  claude:
    command: ["claude", "-p", "{prompt}", "--allowedTools", "mcp__playwright,Read,Write,Edit"]
  opencode:
    command: ["opencode", "run", "{prompt}"]   # izin tool diatur di opencode.json
score_threshold: 4.0
```

`data/pipeline.md`:
```markdown
- [ ] https://contoh.id/job/1 | PT Contoh | GIS Developer | Bandung | portal-a | 2026-12-25
```

`data/applications/<id>.yaml`:
```yaml
id: 20261225-pt-contoh-gis-developer
url: ""
perusahaan: ""
posisi: ""
lokasi: ""
skor: 4.2
status: evaluated
bahasa: id
file: { laporan: "", cv: "", cover: null }
draf_form:
  - { pertanyaan: "", jawaban: "", wajib: true, sumber: profile }
review: { disetujui_pada: null, hash: null }   # hash CV + cover + draf
riwayat:
  - { waktu: "", dari: null, ke: evaluated, oleh: pipeline }
catatan_sistem: ""
```

### A5. Status

```
evaluated ─> reviewed ─> applying ─> applied ─> interview ─> offer
                 │            ├─> needs_action
                 │            └─> failed (gagal sebelum submit)
evaluated / reviewed ─> discarded          applied / interview ─> rejected
```

- Hanya pengguna (web) yang bisa memberi `reviewed`.
- Hanya proses apply yang bisa memberi `applying`.
- `needs_action` dan `failed` kembali ke `evaluated` setelah diperbaiki, lalu direview ulang.
- `needs_action` juga bisa diubah manual ke `applied` setelah pengguna memeriksa sendiri.

### A6. Alur tiap mode

| Mode | Baca | Langkah | Tulis |
|---|---|---|---|
| `scan [url]` | profile, portals | `browser_navigate` → `browser_snapshot` → isi filter (`browser_type`, `browser_select_option`, `browser_click`) → ambil hasil → halaman berikut → dedup | `pipeline.md` |
| `triage <url\|teks>` | `_brief.md` | baca lowongan → skor → lanjut/lewati | tidak ada |
| `pipeline` | inbox, CV, profile | cek masih buka → evaluasi → laporan → `pdf` → buka form dan baca pertanyaan (tanpa submit) → draf | laporan, PDF, YAML, inbox |
| `pdf <id>` | CV, lowongan | pilih dan susun ulang isi → cek fakta → render dengan `render_cv.py` | `output/<id>/` |
| `apply <id>` | YAML, PDF | lihat A7 | YAML, screenshot, log |

Aturan CV ada di skill `.claude/skills/adacareer-cv/`, dipasang dengan `scripts/pasang_skill_cv.py`; `modes/pdf.md` merujuk ke sana (berlaku juga untuk OpenCode dan agen lain). PDF CV dirender `render_cv.py` dari skill (Python 3, `reportlab`, A4) dengan masukan `output/<id>/cv.txt`. Cover letter dirender `scripts/render-pdf.mjs` (Playwright). `validate.mjs` menolak angka, nama perusahaan, dan jabatan yang tidak ada di CV sumber atau profil. Pemeriksaan ini tidak menangkap semua perubahan makna, jadi CV tetap perlu direview.

### A7. Alur apply

1. Cek status `reviewed` dan hash persetujuan masih cocok. Ambil lock, set `applying`.
2. Buka URL, pastikan lowongan dan posisinya sama.
3. `browser_snapshot`, isi dengan `browser_fill_form`, unggah dengan `browser_file_upload`. Ulangi untuk form bertahap.
4. Pertanyaan wajib di luar draf, CAPTCHA, atau login: simpan draf baru, set `needs_action`, berhenti.
5. Cover letter diminta tetapi belum ada: buat, set `needs_action` agar direview dulu.
6. Screenshot, tulis penanda `submit_dicoba`, klik submit.
7. Ada halaman atau pesan konfirmasi: `applied`. Tidak ada: `needs_action`, tanpa coba ulang.

Jika proses mati saat `applying`, web mengubahnya menjadi `needs_action` saat dibuka.

### A8. Web (Next.js App Router, TypeScript)

| Route | Fungsi |
|---|---|
| `/` | daftar lamaran |
| `/lamaran/[id]` | detail dan review |
| `PATCH /api/applications/[id]/status` | ubah status; server memvalidasi transisi |
| `POST /api/applications/[id]/apply` | cek syarat, spawn agen, balas 202 |
| `GET /api/applications/[id]/run` | status dan log apply (polling 2 detik) |

`store.mjs` dipakai web dan agen: validasi skema, lock, tulis ke file sementara lalu rename.

### A9. Keamanan

- Bind `127.0.0.1`; endpoint tulis memeriksa header `Host` dan `Origin`, supaya situs lain di browser tidak bisa memicu apply.
- Proses di-spawn dengan array argumen, tanpa shell. `id` divalidasi dengan pola ketat.
- Agen apply hanya diberi tool yang diperlukan. Instruksi di halaman lowongan diabaikan.
- Data yang diisikan ke form hanya dari profil, CV, dan draf yang disetujui.

### A10. Urutan implementasi

1. Struktur, skema, `store.mjs`, konfigurasi MCP.
2. `scan` dan `triage`.
3. `pipeline` dan `pdf`.
4. Web tracker (baca, review, status).
5. `apply`, diuji dulu pada form tiruan lokal, baru situs asli.

## B. Desain UI/UX

### B1. Arah
Tracker ini meja periksa berkas: baca, putuskan, kirim. Halaman padat dan tenang. Satu elemen khas: **penggaris skor** 1–5 dengan garis ambang 4.0, dipakai di daftar (kecil) dan detail (besar).

### B2. Warna

| Token | Terang | Gelap | Pakai |
|---|---|---|---|
| `--bg` | `#F6F7F7` | `#14191D` | latar |
| `--surface` | `#FFFFFF` | `#1C2328` | tabel, panel |
| `--text` | `#1B272E` | `#E6ECEF` | teks |
| `--primary` | `#1D5C85` | `#7DB9E0` | tautan, tombol utama |
| `--ok` | `#2C7A4B` | `#6FCB93` | reviewed, applied |
| `--warn` | `#8F5B00` | `#E5B45C` | needs_action |
| `--danger` | `#AD332B` | `#F08C84` | failed, rejected |

Status selalu ditulis dengan teks, tidak hanya warna.

### B3. Tipografi
- Antarmuka: **Source Sans 3**, 14–16 px, angka tabular.
- Isi laporan: **Source Serif 4**, 16 px, tinggi baris 1,6, lebar maksimal 70 karakter.
- Skala: 14, 16, 20, 26 px. Label memakai huruf kalimat.

### B4. Daftar lamaran

```
Lamaran                                   [Cari...]  [Urut: skor ▾]
Semua 24 | Perlu review 6 | Siap apply 2 | Perlu tindakan 1 | Terkirim 9
──────────────────────────────────────────────────────────────────────
Perusahaan / posisi          Skor             Status          Ditemukan
PT Contoh                    ├───┼───┼─┊●┤    Perlu review    25 Des
GIS Developer, Bandung       4,2
```

Baris bisa diklik seluruhnya. Di layar sempit, tiap baris menjadi susunan vertikal.

### B5. Detail dan review

```
‹ Kembali   PT Contoh, GIS Developer                 [Buka lowongan]
┌─ Laporan | CV | Cover letter | Draf form ──┐ ┌─ Keputusan ────────┐
│                                            │ │ Skor 4,2 [penggaris]│
│  isi tab yang dipilih                      │ │ Status: Perlu review│
│                                            │ │ [Tandai direview]   │
│                                            │ │ [Apply]  (nonaktif) │
│                                            │ │ Ubah status ▾       │
└────────────────────────────────────────────┘ │ Riwayat             │
                                               └─────────────────────┘
```

Di ponsel, panel keputusan pindah ke bawah dan menempel di layar.

### B6. Perilaku

- **Tandai direview** menyimpan persetujuan atas CV, cover letter, dan draf yang sedang tampil.
- **Apply** aktif hanya setelah direview. Teks di dekatnya: "Lamaran langsung dikirim ke PT Contoh."
- Saat berjalan: tombol berubah menjadi "Mengirim…" dan log langkah ditampilkan.
- Hasil: "Lamaran terkirim" atau alasan berhenti beserta langkah berikutnya, misalnya "Situs meminta login. Login di browser profil, lalu review ulang."
- Daftar kosong: "Belum ada lamaran. Jalankan mode scan lalu pipeline di CLI."
- Fokus keyboard terlihat, kontras minimal WCAG AA.
