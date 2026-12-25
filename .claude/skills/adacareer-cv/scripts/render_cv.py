"""Render an ADACareer-format CV text file into an ATS-friendly PDF.

Usage:
    python render_cv.py cv.txt CV_Nama-Lengkap_Posisi.pdf

Needs reportlab (pip install reportlab). Uses only the built-in Helvetica
font, a single column and real text, so ATS software can read every line.
No tables, images or columns are drawn.

Input format (see references/contoh-cv.md):
    line 1  name
    line 2  target position
    line 3  contact line, parts separated by " · "
    HEADING lines in capitals start a section
    "Role, Company | Period" lines start an entry
    "- " lines are bullets
    "Label: value" lines inside a section get a bold label
    any other line is a paragraph
"""

import re
import sys
from xml.sax.saxutils import escape

from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer

TEXT = HexColor("#1d1d1f")
MUTED = HexColor("#5f5f66")
RULE = HexColor("#c7c7cc")

STYLES = {
    "name": ParagraphStyle("name", fontName="Helvetica-Bold", fontSize=18, leading=22, textColor=TEXT),
    "title": ParagraphStyle("title", fontName="Helvetica", fontSize=11, leading=14, textColor=TEXT),
    "contact": ParagraphStyle("contact", fontName="Helvetica", fontSize=9, leading=12, textColor=MUTED),
    "heading": ParagraphStyle(
        "heading", fontName="Helvetica-Bold", fontSize=10, leading=13, textColor=TEXT, spaceBefore=9
    ),
    "entry": ParagraphStyle("entry", fontName="Helvetica", fontSize=10, leading=13, textColor=TEXT, spaceBefore=5),
    "body": ParagraphStyle("body", fontName="Helvetica", fontSize=9.5, leading=13, textColor=TEXT, alignment=TA_LEFT),
    "bullet": ParagraphStyle(
        "bullet", fontName="Helvetica", fontSize=9.5, leading=13, textColor=TEXT, leftIndent=11, bulletIndent=2
    ),
}

# Capitals only, no digits, so "IPK 3,52 / 4,00" stays a normal line.
HEADING_RE = re.compile(r"^[A-Z &/,()\-]{3,}$")
LABEL_RE = re.compile(r"^([A-Za-z][\w /&()]{1,30}):\s+(.+)$")


def is_heading(line: str) -> bool:
    letters = [c for c in line if c.isalpha()]
    return bool(letters) and HEADING_RE.match(line) is not None and not line.startswith("- ")


def build(lines: list[str]) -> list:
    lines = [l.rstrip() for l in lines]
    while lines and not lines[0].strip():
        lines.pop(0)
    if len(lines) < 3:
        raise SystemExit("Input needs at least the name, position and contact lines.")

    story = [
        Paragraph(escape(lines[0].strip()), STYLES["name"]),
        Spacer(0, 2),
        Paragraph(escape(lines[1].strip()), STYLES["title"]),
        Spacer(0, 2),
        Paragraph(escape(lines[2].strip()), STYLES["contact"]),
    ]

    for raw in lines[3:]:
        line = raw.strip()
        if not line:
            continue
        if is_heading(line):
            story.append(Paragraph(escape(line), STYLES["heading"]))
            story.append(HRFlowable(width="100%", thickness=0.6, color=RULE, spaceBefore=2, spaceAfter=3))
        elif line.startswith("- "):
            story.append(Paragraph(escape(line[2:].strip()), STYLES["bullet"], bulletText="•"))
        elif " | " in line:
            left, right = line.split(" | ", 1)
            story.append(
                Paragraph(
                    f"<b>{escape(left.strip())}</b> <font color='#5f5f66'>· {escape(right.strip())}</font>",
                    STYLES["entry"],
                )
            )
        elif (m := LABEL_RE.match(line)) is not None:
            story.append(Paragraph(f"<b>{escape(m.group(1))}:</b> {escape(m.group(2))}", STYLES["body"]))
        else:
            story.append(Paragraph(escape(line), STYLES["body"]))
    return story


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    src, out = sys.argv[1], sys.argv[2]
    with open(src, encoding="utf-8") as f:
        lines = f.read().splitlines()

    pages = {"n": 0}

    def count(_canvas, _doc):
        pages["n"] += 1

    name = lines[0].strip() if lines else "CV"
    doc = SimpleDocTemplate(
        out,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"CV {name}",
        author=name,
        creator="ADACareer CV skill (ada4career.com)",
    )
    doc.build(build(lines), onFirstPage=count, onLaterPages=count)
    print(f"Saved {out} ({pages['n']} page{'s' if pages['n'] != 1 else ''})")
    todo = sum(line.count("[isi sendiri") for line in lines)
    if todo:
        print(f"WARNING: {todo} [isi sendiri] placeholder(s) still in the CV. Ask the user to fill them in.")


if __name__ == "__main__":
    main()
