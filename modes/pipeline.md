# Mode pipeline

1. Untuk tiap URL tertunda di `data/pipeline.md`:
   a. Buka URL dengan Playwright MCP, cek apakah lowongan masih buka.
   b. Baca deskripsi lengkap. Jika tidak terbaca atau diblokir, minta pengguna menempelkan teksnya (jangan menebak).
   c. Evaluasi kecocokan dengan profil dan CV (skor 1–5 berdasarkan `score_threshold` di `config/app.yml`, default 4.0).
   d. Buat laporan mendalam di `reports/<id>.md` (ringkasan peran, kecocokan per persyaratan, kesenjangan, strategi level, riset gaji, personalisasi, persiapan wawancara, keabsahan lowongan).
   e. Siapkan teks CV di `output/<id>/cv.txt` dan jalankan perender PDF (`python .claude/skills/adacareer-cv/scripts/render_cv.py output/<id>/cv.txt output/<id>/cv.pdf`).
   f. Buka form lamaran, baca pertanyaannya (tanpa submit), dan siapkan draf jawaban form (`draf_form`) di YAML aplikasi.
   g. Buat berkas YAML aplikasi di `data/applications/<id>.yaml` dengan status `evaluated`.
   h. Tandai URL selesai `[x]` di `data/pipeline.md`.
2. Jika skor di bawah `score_threshold`, beri rekomendasi "jangan lamar" di laporan, tetapi tetap buat entri agar pengguna bisa meninjau jika mau.
