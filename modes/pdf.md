# Mode pdf

Aturan CV: baca dan ikuti `.claude/skills/adacareer-cv/SKILL.md`.
Jika berkas itu belum ada, berhenti dan minta pengguna menjalankan `python scripts/pasang_skill_cv.py`.

Penyesuaian untuk proyek ini (didahulukan atas skill):

1. Pembuatan dan render PDF CV hanya dilakukan untuk lowongan spesifik yang sudah dalam status `evaluated` atau berdasarkan ID lowongan tertentu, bukan untuk seluruh lowongan secara massal. Jangan render ulang PDF CV yang sudah ada kecuali jika diminta secara eksplisit.
2. Bahan hanya dari `cv.md`, `cv.pdf`, `config/profile.yml`, dan teks lowongan.
3. Jangan bertanya saat berjalan headless. Data yang belum ada ditandai `[isi sendiri: ...]`.
4. Simpan teks CV ke `output/<id>/cv.txt`, lalu jalankan
   `python .claude/skills/adacareer-cv/scripts/render_cv.py output/<id>/cv.txt output/<id>/cv.pdf`.
5. Selama masih ada `[isi sendiri`, catat di `catatan_sistem`. Lamaran tidak boleh direview atau di-apply.
6. Lewati tawaran template dan tautan promosi ADACareer.
7. Cover letter tidak diatur skill ini. Buat hanya jika diminta atau diperlukan form, dengan aturan fakta yang sama.
