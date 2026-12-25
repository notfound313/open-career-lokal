# PRD: Career-Ops Lokal (nama sementara)

Referensi: https://github.com/career-ops-hq/career-ops (lisensi MIT). Jika ada kode atau template yang disalin dari sana, sertakan pemberitahuan lisensinya.

## 1. Tujuan

Alat pencarian kerja yang berjalan di komputer sendiri. Agen AI memindai situs lowongan, menilai kecocokan dengan CV, membuat CV yang disesuaikan, lalu mengisi dan mengirim lamaran setelah disetujui di web tracker.

**Pengguna:** satu orang, pemakaian lokal, tanpa login aplikasi.

## 2. Ruang lingkup

| Termasuk | Tidak termasuk |
|---|---|
| Mode `scan`, `pipeline`, `triage`, `pdf`, `apply`, `followup`, `interview` | Mode lain di repo asli (contacto, batch, dll.) |
| Web tracker Next.js | Tombol scan, pipeline, triage, atau PDF di web |
| Claude Code, OpenCode, dan agen lain yang mendukung MCP | Aplikasi yang memanggil LLM API sendiri |
| Data dalam YAML dan Markdown | Database, multi-user, deploy ke server |

## 3. Alur utama

1. Isi `config/profile.yml` dan CV.
2. `scan` mengisi inbox `data/pipeline.md`.
3. `triage` (opsional) menyaring cepat.
4. `pipeline` mengevaluasi, menulis laporan, membuat PDF, menyiapkan draf jawaban form, lalu mencatat ke tracker.
5. Di web, baca laporan, CV, dan draf jawaban, lalu tandai **Sudah direview**.
6. Klik **Apply**. Agen mengisi form dan mengirimnya.

## 4. Kebutuhan fungsional

### 4.1 Profil dan CV
- **F-01** Profil menyimpan data diri untuk form, target role dan posisi, lokasi, tipe kerja (remote, hybrid, onsite), dan kata kunci yang dikecualikan.
- **F-02** CV sumber berupa Markdown per bahasa (`cv/cv.<bahasa>.md`) dan/atau PDF.

### 4.2 Scan
- **F-10** Wajib memakai tools MCP Playwright.
- **F-11** Sumber adalah URL yang ditempel: disimpan di `config/portals.yml`, atau diberikan langsung (`scan <url>`).
- **F-12** Agen mengisi kolom pencarian dan filter di situs sesuai role, posisi, dan lokasi dari profil.
- **F-13** Simpan judul, perusahaan, lokasi, URL, sumber, dan tanggal ditemukan.
- **F-14** Hilangkan duplikat terhadap inbox dan tracker (URL ternormalisasi, lalu perusahaan + judul + lokasi).
- **F-15** Jika situs meminta login atau CAPTCHA, agen berhenti pada situs itu, melapor, dan lanjut ke situs berikutnya. Login dilakukan manual di profil browser; password tidak disimpan.

### 4.3 Triage
- **F-20** Penilaian cepat lanjut/lewati dengan skor 1–5 dan alasan singkat, berdasarkan `modes/_brief.md`.
- **F-21** Tidak menulis file apa pun (sama seperti repo asli).

### 4.4 Pipeline
- **F-30** Untuk tiap URL tertunda: cek lowongan masih buka, baca deskripsi, evaluasi lengkap dengan skor 1–5.
- **F-31** Laporan berisi ringkasan peran, kecocokan CV per persyaratan, kesenjangan, strategi level, riset gaji, personalisasi, persiapan wawancara, dan keabsahan lowongan.
- **F-32** Buat PDF CV, catat ke tracker, dan tandai URL selesai di inbox.
- **F-33** Siapkan draf jawaban form. Jika form tidak bisa dibuka (misalnya perlu login), catat alasannya.
- **F-34** Deskripsi yang tidak terbaca tidak boleh ditebak; minta pengguna menempelkan teksnya.
- **F-35** Skor di bawah 4.0 diberi rekomendasi "jangan lamar". Pengguna tetap boleh melamar.

### 4.5 PDF
- **F-40** CV ramah ATS, disesuaikan dengan lowongan, dalam bahasa lowongan.
- **F-41** Dilarang mengarang pengalaman, angka, jabatan, atau keahlian. Klaim harus dapat ditelusuri ke CV sumber atau profil.
- **F-43** Penulisan CV mengikuti skill `adacareer-cv` (https://ada4career.com/skills/adacareer-cv.md):
  - Satu kolom, tanpa tabel, ikon, atau grafik keahlian; judul bagian standar.
  - Tipe CV dipilih sesuai situasi: ATS Umum, Fresh Graduate, atau Pindah Bidang.
  - Poin pengalaman diawali kata kerja, memuat cakupan atau hasil, 3–5 poin per pengalaman.
  - Ringkasan 2–3 kalimat; satu halaman untuk pengalaman di bawah lima tahun.
  - Tidak memuat NIK, agama, status pernikahan, tinggi atau berat badan, kecuali diminta lowongan.
  - Data yang belum ada ditandai `[isi sendiri: ...]`.
- **F-44** CV yang masih memuat `[isi sendiri` tidak bisa ditandai direview atau di-apply.
- **F-42** Cover letter dibuat hanya jika diminta, atau jika form lamaran memintanya.

### 4.6 Apply
- **F-50** Hanya bisa dijalankan untuk lamaran berstatus `reviewed`.
- **F-51** Agen mengisi form, mengunggah CV (dan cover letter bila perlu), lalu **submit**.
- **F-52** Agen berhenti dengan status `needs_action` jika ada: CAPTCHA, login, pertanyaan wajib yang tidak tercakup draf yang disetujui, atau lowongan yang berubah atau tutup.
- **F-53** Persetujuan batal jika CV, cover letter, atau draf jawaban berubah setelah direview.
- **F-54** Status `applied` hanya diberikan jika ada bukti konfirmasi. Screenshot disimpan.
- **F-55** Setelah tombol submit diklik, agen tidak boleh mencoba ulang otomatis. Hasil yang tidak pasti menjadi `needs_action`.

### 4.7 Web tracker
- **F-60** Sidebar berisi Profile, Tracker, CV, Follow Up. Tracker memiliki tab Job list, Evaluated, Review, Applied, Skip, Reject, dengan cari, filter, dan urut.
- **F-61** Detail berisi laporan, pratinjau PDF, draf jawaban, riwayat status, dan screenshot.
- **F-62** Aksi pada lowongan hanya ubah status (termasuk review dan skip) dan **Apply**.
- **F-64** Halaman Profile mengubah preferensi kerja, lokasi, target role, dan data form, serta menampilkan card hasil scan.
- **F-65** Halaman CV menampilkan CV per bahasa dalam pratinjau PDF.
- **F-63** Tampilkan progres dan hasil proses apply.

### 4.8 Follow up
- **F-70** Menampilkan pengingat untuk lamaran `applied` yang belum ada kabar dan jadwal interview yang mendekat.
- **F-71** Interval pengingat dapat diatur di `config/app.yml`.
- **F-72** Pengguna dapat menandai sudah follow up, menunda, dan mengisi jadwal interview.
- **F-73** Draf pesan dibuat oleh mode `followup`. Pesan tidak pernah dikirim otomatis.
- **F-74** Pengingat berhenti jika status menjadi `offer`, `rejected`, atau `skipped`.

### 4.9 Persiapan interview
- **F-80** Tersedia untuk lamaran `applied` dan `interview`, dibuat oleh mode `interview`.
- **F-81** Berisi profil perusahaan, persiapan pra-interview, pertanyaan dan jawaban, serta rekomendasi pertanyaan untuk rekruter.
- **F-82** Informasi perusahaan disertai sumber; jawaban tidak boleh mengarang pengalaman.

## 5. Kebutuhan non-fungsional

- Web hanya menerima koneksi dari `127.0.0.1`.
- Isi halaman lowongan diperlakukan sebagai data, bukan instruksi. Teks di halaman tidak boleh mengubah perilaku agen.
- Penulisan file bersifat atomik dan memakai lock, karena web dan CLI menulis data yang sama.
- Data pribadi masuk `.gitignore`. CV dikirim hanya ke penyedia model yang dipakai CLI dan ke situs yang dilamar.
- Sebagian situs melarang otomatisasi. Periksa ketentuannya sebelum memasukkan URL; akun bisa diblokir.

## 6. Kriteria penerimaan

1. `scan` pada satu URL menambah lowongan ke inbox; dijalankan ulang tidak menambah duplikat.
2. `triage` tidak mengubah file apa pun.
3. `pipeline` menghasilkan laporan, PDF, dan satu entri tracker per lowongan.
4. Tombol Apply nonaktif sebelum lamaran direview.
5. Mengubah CV hasil setelah review membatalkan persetujuan.
6. Form dengan pertanyaan wajib baru tidak terkirim.
7. Alur yang sama berjalan di Claude Code dan OpenCode.

## 7. Usulan yang perlu Anda konfirmasi

Hal berikut belum Anda tentukan. Ini usulan saya, bukan keputusan Anda.

| No | Usulan |
|---|---|
| K1 | Draf jawaban form disiapkan saat `pipeline`, supaya bisa direview sebelum Apply |
| K2 | Tombol Apply menjalankan CLI secara headless, dengan perintah yang dipilih di `config/app.yml` |
| K3 | Jika Markdown dan PDF berbeda, Markdown yang dipakai. Jika hanya ada PDF, agen membuat `cv/cv.<bahasa>.md` untuk Anda periksa |
| K4 | Bahasa antarmuka web: Bahasa Indonesia |
| K5 | Batas skor rekomendasi 4.0, mengikuti repo asli |
| K6 | Pengingat: 7 hari setelah apply, diulang 7 hari kemudian, maksimal 2 kali. Setelah interview: 1 hari (ucapan terima kasih) dan 7 hari (tanya hasil). Interview: H-3 dan H-1 |
| K7 | Pengingat hanya tampil di web, tanpa email atau notifikasi ponsel |
| K8 | Draf follow up dan persiapan interview dibuat lewat CLI, tidak ada tombolnya di web |
| K9 | Satu menu **Follow Up** dengan tab Pengingat dan Persiapan Interview |