#!/usr/bin/env python3
"""Unduh skill adacareer-cv ke .claude/skills/. Jalankan dari akar proyek.

  python scripts/pasang_skill_cv.py            # pasang
  python scripts/pasang_skill_cv.py --update   # timpa versi lama
  python scripts/pasang_skill_cv.py --source berkas.md
"""
import argparse
import pathlib
import re
import urllib.request

URL = "https://ada4career.com/skills/adacareer-cv.md"
HEADER = (
    "---\nname: adacareer-cv\n"
    "description: Menulis CV ramah ATS dalam Bahasa Indonesia atau Inggris.\n---\n\n"
)

p = argparse.ArgumentParser()
p.add_argument("--source", help="berkas lokal sebagai pengganti unduhan")
p.add_argument("--update", action="store_true")
a = p.parse_args()

dest = pathlib.Path(".claude/skills/adacareer-cv")
if (dest / "SKILL.md").exists() and not a.update:
    raise SystemExit("Skill sudah terpasang. Pakai --update untuk menimpa.")

if a.source:
    text = pathlib.Path(a.source).read_text(encoding="utf-8")
else:
    req = urllib.request.Request(URL, headers={"User-Agent": "career-ops-lokal"})
    with urllib.request.urlopen(req, timeout=30) as r:
        text = r.read().decode("utf-8")
text = text.replace("\r\n", "\n")

m = re.search(r"^## scripts/render_cv\.py\s*\n+```python\n(.*?)\n```", text, re.S | re.M)
if not m:
    raise SystemExit("Format sumber berubah: render_cv.py tidak ditemukan. Tidak ada yang ditulis.")

(dest / "scripts").mkdir(parents=True, exist_ok=True)
(dest / "SKILL.md").write_text(
    text if text.startswith("---\n") else HEADER + text, encoding="utf-8"
)
(dest / "scripts" / "render_cv.py").write_text(m.group(1) + "\n", encoding="utf-8")
print(f"Terpasang di {dest}. Periksa isinya sebelum dipakai.")
