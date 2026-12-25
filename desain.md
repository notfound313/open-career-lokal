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
│   └── scan.md  pipeline.md  triage.md  pdf.md  apply.md  followup.md  interview.md
├── config/
│   └── profile.yml  portals.yml  app.yml
├── cv/                        # cv.id.md, cv.en.md, ... (cv.pdf sebagai bahan awal)
├── data/
│   ├── pipeline.md
│   ├── applications/<id>.yaml
│   ├── runs/<id>.log
│   └── screenshots/<id>/
├── reports/<id>.md
├── followup/<id>.md
├── interview/<id>.md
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
job list / evaluated / reviewed ─> skipped    applied / interview ─> rejected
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
| `/` | diarahkan ke `/tracker` |
| `/profile` | preferensi kerja dan card hasil scan |
| `/tracker` | tracker dengan tab status |
| `/cv` | CV per bahasa |
| `/lamaran/[id]` | detail dan review |
| `PATCH /api/applications/[id]/status` | ubah status; server memvalidasi transisi |
| `POST /api/applications/[id]/apply` | cek syarat, spawn agen, balas 202 |
| `GET /api/applications/[id]/run` | status dan log apply (polling 2 detik) |
| `GET`, `PUT /api/profile` | baca dan simpan `profile.yml` dan `portals.yml` (divalidasi, atomik) |
| `PATCH /api/jobs/[id]` | skip atau pulihkan item job list |
| `GET /api/cv/[lang]` | isi dan pratinjau PDF |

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

### A11. Follow up dan persiapan interview

Tambahan di YAML lamaran:
```yaml
followup: { terkirim: [], tunda_sampai: null }
interview:
  - { waktu: "", bentuk: online, tautan_atau_alamat: "", catatan: "" }
```
Tambahan di `config/app.yml`:
```yaml
followup: { setelah_apply: 7, ulang: 7, maks: 2, terima_kasih: 1, tanya_hasil: 7, sebelum_interview: [3, 1] }
```
- Mode: `modes/followup.md` menulis `followup/<id>.md`; `modes/interview.md` menulis `interview/<id>.md`.
- Jatuh tempo dihitung saat halaman dibuka, dari `riwayat`, `followup`, dan `interview`. Tidak ada scheduler.
- Route: `/followup`, `/followup/[id]`, `GET /api/reminders`, `POST /api/applications/[id]/followup` (tandai terkirim atau tunda), `PUT /api/applications/[id]/interview` (jadwal).
- Waktu disimpan dengan zona (ISO 8601).

## B. Desain UI/UX

### B1. Arah
Mengikuti model gambar referensi: dashboard terang dengan sidebar abu-abu, panel utama putih bersudut bulat, strip ringkasan angka, tab berbentuk pil dengan jumlah, dan grid card dua kolom. Yang diambil hanya pola tata letaknya; nama, logo, dan ikon memakai milik sendiri.

### B2. Token
| Token | Nilai | Pakai |
|---|---|---|
| `--bg` | `#F5F5F5` | sidebar dan latar |
| `--surface` | `#FFFFFF` | panel, card |
| `--inset` | `#F8F8F8` | blok info di dalam card |
| `--border` | `#E8E8E8` | garis 1 px |
| `--text` / `--muted` | `#171717` / `#6B6B6B` | teks |
| `--active` | `#111111` | tab aktif (teks putih) |
| pil biru | `#2F55D4` di `#EEF2FF` | Evaluated, Applied |
| pil kuning | `#8A5A00` di `#FFF7E0` | Review, perlu tindakan |
| pil hijau | `#1F7A45` di `#E9F9EF` | siap apply, offer |
| pil merah | `#B4232A` di `#FDECEC` | Reject |
| pil abu | `#555555` di `#F0F0F0` | Job list, Skip |

Radius: panel 20 px, card 14 px, tombol dan tab 8 px. Bayangan sangat tipis. Font **Inter**; judul 20 px, angka ringkasan 24 px, isi 14 px, label kecil 12 px.

### B3. Kerangka
```
┌──────────────┬───────────────────────────────────────────┐
│ Career-Ops   │  Judul halaman                 [aksi]     │
│              │  Subjudul satu baris                      │
│ MENU         │                                           │
│  Profile     │  isi halaman                              │
│ [Tracker]    │                                           │
│  CV          │ 
│  Follow Up   │                                           │
└──────────────┴───────────────────────────────────────────┘
```
Navbar berupa sidebar kiri (240 px, bisa diciutkan) berisi **Profile, Tracker, CV, Follow Up**. Item aktif berlatar putih dengan garis tepi. Di ponsel menjadi navbar bawah.

### B4. Tracker
```
Tracker                                              
24 lowongan · apa yang baru, menunggu review, dan terkirim
┌ JOB LIST ──┬ PERLU REVIEW ┬ TERKIRIM ──┬ PERLU TINDAKAN ┐
│ 8          │ 6            │ 7          │ 1              │
└────────────┴──────────────┴────────────┴────────────────┘
[Job list 8][Evaluated 6][Review 2][Applied 7][Skip 0][Reject 1]  [Cari] [▦|≡]
Tipe kerja [Semua|Remote|Hybrid|Onsite]                  Urutkan: Skor ▾
┌──────────────────────────────┐ ┌──────────────────────────────┐
```

| Tab | Status data | Aksi di card |
|---|---|---|
| Job list | hasil scan, belum dievaluasi | Buka lowongan, Skip |
| Evaluated | `evaluated` | Tandai direview, Skip |
| Review | `reviewed`, `applying`, `needs_action`, `failed` | Apply (hanya `reviewed`) |
| Applied | `applied`, `interview`, `offer` | Ubah status |
| Skip | `skipped` | Pulihkan |
| Reject | `rejected` | lihat detail |

### B5. Card lowongan
```
┌─────────────────────────────────────────────┐
│ [PC•] GIS Developer  (Hybrid)    (Evaluated)│
│       PT Contoh · Bandung                   │
│       sumber · ditemukan 25 Des             │
│ ┌ Role target: GIS Developer ─────────────┐ │
│ │ CV: Bahasa Indonesia                    │ │
│ └─────────────────────────────────────────┘ │
│ Skor          Gaji            Level         │
│ 4,2           tidak disebut   Mid           │
│ Kecocokan                           4,2 / 5 │
│ ███████████████████████┊███░░░░  (ambang 4) │
└─────────────────────────────────────────────┘
```
Kotak kiri berisi inisial perusahaan dengan titik warna status. Di Job list, bagian skor kosong dengan teks "Belum dievaluasi". Grid dua kolom, satu kolom di layar sempit; tombol ≡ mengubah ke tabel. Klik card membuka detail: tab Laporan, CV, Cover letter, Draf form, dengan panel Keputusan di kanan. Aturan review dan apply sama dengan bagian A7.

### B6. Profile
```
Profile                                          [Simpan]
┌ Data diri ──────────────┐ ┌ Preferensi kerja ─────────┐
│ nama, email, telepon,   │ │ target role (chip), level │
│ kota, LinkedIn          │ │ lokasi (chip), tipe kerja │
└─────────────────────────┘ │ kata dikecualikan         │
┌ Jawaban tetap ──────────┐ └───────────────────────────┘
│ ekspektasi gaji,        │ ┌ Situs lowongan ───────────┐
│ notice period           │ │ URL, aktif, maks halaman  │
└─────────────────────────┘ └───────────────────────────┘
Hasil scan terbaru                          Lihat semua ›
[card] [card] [card]
```
Hasil scan menampilkan 6 card terbaru dari Job list. Perubahan preferensi dipakai pada scan berikutnya. Muncul penanda bila ada perubahan belum disimpan.

### B7. CV
```
CV
[Indonesia] [English] [+ bahasa]                 [Unduh PDF]
┌ Informasi ──────────┐ ┌ Pratinjau A4 ───────────────────┐
│ berkas sumber       │ │                                 │
│ diperbarui          │ │  PDF satu kolom                 │
│ isian belum lengkap │ │                                 │
│ CV per lowongan ›   │ │                                 │
└─────────────────────┘ └─────────────────────────────────┘
```
Satu tab per berkas `cv/cv.<bahasa>.md`. Pipeline memakai CV yang bahasanya sama dengan lowongan. Jika belum ada, agen menerjemahkannya tanpa menambah fakta dan menandainya untuk diperiksa.

### B8. Keadaan dan aksesibilitas
- Apply selalu disertai teks "Lamaran langsung dikirim ke <perusahaan>". Saat berjalan tampil "Mengirim…" dan log.
- Tab kosong menjelaskan langkah berikutnya, misalnya "Belum ada lowongan. Jalankan mode scan di CLI."
- Status selalu berteks, fokus keyboard terlihat, kontras minimal WCAG AA.

### B9. Perlu dikonfirmasi
1. Tab **Review** saya artikan "sudah direview, siap apply". Atau maksudnya "menunggu direview"?
2. Halaman CV hanya melihat dan mengunduh, atau juga mengedit?
3. Bahasa apa saja selain Indonesia dan Inggris?
4. URL situs lowongan diatur di Profile: setuju?

### B10. Follow Up
Menu di sidebar menampilkan badge jumlah pengingat yang jatuh tempo.

```
Follow Up
┌ JATUH TEMPO ─┬ MINGGU INI ──┬ INTERVIEW TERJADWAL ┬ MENUNGGU KABAR ┐
[Pengingat 3] [Persiapan Interview 2]
┌─────────────────────────────────────────────────────────────┐
│ PT Contoh, GIS Developer       (Terlambat 2 hari)           │
│ Dilamar 12 Des · follow up ke-1                             │
│ [Lihat draf] [Sudah follow up] [Tunda] [Isi jadwal]         │
└─────────────────────────────────────────────────────────────┘
```

**Persiapan Interview** menampilkan card lamaran `applied` dan `interview`, yang terjadwal paling atas. Detailnya:

```
‹ PT Contoh, GIS Developer · Interview 30 Des 10.00
[Perusahaan] [Persiapan] [Tanya jawab] [Tanya rekruter]
```
- Perusahaan: ringkasan dan daftar sumber.
- Tanya jawab: daftar pertanyaan yang bisa dibuka untuk melihat jawaban.
- Tanya rekruter: daftar dengan tombol salin.
- Jika belum dibuat: "Jalankan `interview <id>` di CLI." disertai tombol salin perintah.