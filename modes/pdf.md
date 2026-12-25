# Mode pdf

Aturan CV: baca dan ikuti `.claude/skills/adacareer-cv/SKILL.md`.
Jika berkas itu belum ada, berhenti dan minta pengguna menjalankan `python scripts/pasang_skill_cv.py`.

Penyesuaian untuk proyek ini (didahulukan atas skill):

1. Bahan hanya dari `cv.md`, `cv.pdf`, `config/profile.yml`, dan teks lowongan.
2. Jangan bertanya saat berjalan headless. Data yang belum ada ditandai `[isi sendiri: ...]`.
3. Simpan teks CV ke `output/<id>/cv.txt`, lalu jalankan
   `python .claude/skills/adacareer-cv/scripts/render_cv.py output/<id>/cv.txt output/<id>/cv.pdf`.
4. Selama masih ada `[isi sendiri`, catat di `catatan_sistem`. Lamaran tidak boleh direview atau di-apply.
5. Lewati tawaran template dan tautan promosi ADACareer.
6. Cover letter tidak diatur skill ini. Buat hanya jika diminta atau diperlukan form, dengan aturan fakta yang sama.
