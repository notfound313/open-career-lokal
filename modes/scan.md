# Mode scan

1. Baca `config/portals.yml` dan `config/profile.yml`. Atau gunakan URL yang diberikan langsung (`scan <url>`).
2. Gunakan MCP Playwright: `browser_navigate`, `browser_snapshot`, `browser_fill_form`, `browser_click`, `browser_select_option`.
3. Masukkan kata kunci role, posisi, dan lokasi dari profil ke kolom pencarian portal.
4. Kumpulkan hasil (judul, perusahaan, lokasi, URL, sumber, tanggal).
5. Hilangkan duplikat terhadap `data/pipeline.md` dan `data/applications/*.yaml` (berdasarkan URL ternormalisasi, lalu perusahaan + judul + lokasi).
6. Jika situs meminta login atau CAPTCHA, berhenti pada situs tersebut, catat di log/catatan, dan lanjut ke portal berikutnya.
7. Tambahkan lowongan baru ke `data/pipeline.md` dengan format:
   `- [ ] <url> | <perusahaan> | <posisi> | <lokasi> | <sumber> | <YYYY-MM-DD>`
