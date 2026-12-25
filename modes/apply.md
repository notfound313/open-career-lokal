# Mode apply

1. Hanya dijalankan untuk lamaran dengan status `reviewed` dan hash persetujuan masih cocok.
2. Ambil lock, ubah status ke `applying`.
3. Buka URL lowongan, pastikan posisi sama.
4. Isi form menggunakan Playwright MCP (`browser_snapshot`, `browser_fill_form`, `browser_select_option`, `browser_file_upload` untuk CV/cover letter).
5. Jika ada pertanyaan wajib di luar draf, CAPTCHA, atau login: simpan draf baru, set status ke `needs_action`, catat alasan, dan berhenti.
6. Ambil screenshot, simpan di `data/screenshots/<id>/`.
7. Klik tombol submit (atau biarkan user memantau/mengonfirmasi sesuai setup). Jika ada konfirmasi sukses, set status ke `applied`. Jika tidak pasti, set ke `needs_action`. Tanpa pengulangan otomatis (no auto-retry).
