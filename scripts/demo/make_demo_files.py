"""Makes the demo file kit in demo/files/ from demo/cast.json and demo/content.json (NFR-10, BR-01).

Fake people and fake forms only (AGENTS.md section 11). Each page has the mark "DEMO — NOT A VALID FORM".
Run:    python scripts/demo/make_demo_files.py
Needs:  Pillow, PyMuPDF and python-docx (tools only, not app dependencies).
Output: demo/files/<student>/<milestone>/<slot>.<ext>. The files of the live demo steps are in .../live/.
"""

import json
import random
import shutil
import textwrap
import zlib
from pathlib import Path

import docx
import pymupdf
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
DEMO = ROOT / "demo"
OUT = DEMO / "files"
MARK = "DEMO — NOT A VALID FORM"
CAST = json.loads((DEMO / "cast.json").read_text(encoding="utf-8"))
CONTENT = json.loads((DEMO / "content.json").read_text(encoding="utf-8"))
STORIES = ["m1_gate1b", "m2_review", "m3_clearance"]
MILESTONE = {"proposal": "Proposal Defense", "pre_final": "Pre-Final Defense", "final": "Final Defense"}
SHEET = {"proposal": "TDW_08", "pre_final": "TDW_10", "final": "TDW_13"}
ENDORSE = {"proposal": "TDW_07", "pre_final": "TDW_09", "final": "TDW_12"}
VERDICT = {"approved": "Approved", "approved_with_revisions": "Approved with Revisions"}
# The rubric of migration 0003, in code order.
RUBRIC = [("Contribution to the field", 10), ("Substance and content", 20), ("Methodology", 20), ("Form and writing style", 10),
          ("Organization", 10), ("Delivery and oral articulation", 10), ("Mastery of the topic", 20)]
FORMS = {p.name[13:15]: p.stem.split(" - ", 1)[1] for p in (ROOT / "docs/reference/tdw-forms/text").glob("TDW Form No. *.txt")}
OTHER = {"OR": "Official Receipt", "CERTIFICATION": "Certification of Proposal Approval", "SIGNED_FINAL_MANUSCRIPT": "Signed Final Manuscript: Approval Sheet",
         "FINAL_COPY": "Final Copy for the Library", "CONFERENCE_CERT": "Certificate of Conference Presentation", "JOURNAL_PUB": "Journal Acceptance Letter"}


def score(weight, evaluator, line):
    """The same rule as `demoScore` in tests/support/demo-cast.ts, so the paper matches the encoded sheet."""
    return weight - (evaluator + line) % 3


# ---- People of one Student ----

def people(st, code):
    """(name, seat) of each signer: the Adviser, then the members in the order of the seed."""
    panel = CAST["panelMembers"]
    adviser = (CAST["advisers"][st["adviser"]]["fullName"], "Adviser")
    if code == "final":
        f = st["finalPanel"]
        members = [(panel[f["lead"]]["fullName"], "Lead Panel Member"), (panel[f["chair"]]["fullName"], "Panel Chair")]
        members += [(panel[i]["fullName"], "Panel Member") for i in f["members"]]
    else:
        c = st["committee"]
        members = [(panel[c["lead"]]["fullName"], "Lead Panel Member"), (panel[c["members"][0]]["fullName"], "Panel Chair")]
        members += [(panel[i]["fullName"], "Panel Member") for i in c["members"][1:]]
    return adviser, members


# ---- Scans ----

W, H, MARGIN = 850, 1100, 64  # Letter size at 100 DPI


def font(name, size):
    for n in (name, {"georgia.ttf": "DejaVuSerif.ttf", "georgiab.ttf": "DejaVuSerif-Bold.ttf"}.get(name, "DejaVuSans.ttf")):
        try:
            return ImageFont.truetype(n, size)
        except OSError:
            continue
    return ImageFont.load_default(size)


BODY, BOLD, SMALL, HEAD = font("georgia.ttf", 17), font("georgiab.ttf", 17), font("georgia.ttf", 13), font("georgiab.ttf", 22)


class Scan:
    def __init__(self, title, code, seed):
        self.r = random.Random(zlib.crc32(seed.encode()))
        self.img = Image.new("L", (W, H), 250)
        self.d = ImageDraw.Draw(self.img)
        self.y = MARGIN
        self.center("Polytechnic University of the Philippines (demo copy)", SMALL)
        self.center("Graduate School, MSCpE and D.Eng - CpE Programs", SMALL)
        self.y += 14
        for line in textwrap.wrap(title, 52):
            self.center(line, HEAD)
        if code.startswith("TDW_"):
            self.center(f"TDW Form No. {code[4:6]}", SMALL)
        self.y += 14

    def center(self, text, f):
        self.d.text((W / 2, self.y), text, font=f, fill=25, anchor="ma")
        self.y += f.size + 8

    def field(self, label, value):
        self.d.text((MARGIN, self.y), label, font=SMALL, fill=70)
        for line in textwrap.wrap(value, 62):
            self.d.text((MARGIN + 170, self.y - 3), line, font=BODY, fill=20)
            self.y += 23
        self.d.line((MARGIN + 170, self.y + 1, W - MARGIN, self.y + 1), fill=150)
        self.y += 12

    def text(self, body, f=BODY, width=78):
        for line in textwrap.wrap(body, width):
            self.d.text((MARGIN, self.y), line, font=f, fill=25)
            self.y += f.size + 7
        self.y += 8

    def ink(self, x, y, w):
        """A scribble, so the paper looks signed. It copies no real signature."""
        pts, px = [], x
        while px < x + w:
            pts.append((px, y + self.r.randint(-11, 11)))
            px += self.r.randint(5, 13)
        self.d.line(pts, fill=60, width=2, joint="curve")

    def table(self, heads, rows, widths, f=SMALL, chars=None):
        x0, total = MARGIN, sum(widths)
        for n, row in enumerate([heads, *rows]):
            cells = [textwrap.wrap(str(c), (chars or [int(w / 7.2) for w in widths])[i]) or [""] for i, c in enumerate(row)]
            h = max(len(c) for c in cells) * (f.size + 5) + 12
            x = x0
            for i, c in enumerate(cells):
                self.d.rectangle((x, self.y, x + widths[i], self.y + h), outline=120, fill=225 if n == 0 else None)
                for k, line in enumerate(c):
                    if line == "~":
                        self.ink(x + 14, self.y + h / 2, widths[i] - 40)
                    else:
                        self.d.text((x + 7, self.y + 6 + k * (f.size + 5)), line, font=f, fill=25)
                x += widths[i]
            self.y += h
        assert total <= W - 2 * MARGIN + 2
        self.y += 18

    def signers(self, rows):
        self.table(["Name", "Role", "Signature", "Date"], [[n, r, "~", "~"] for n, r in rows], [290, 190, 150, 90])

    def save(self, path):
        assert self.y < H - 30, f"{path}: the page is full ({self.y})"
        stamp = Image.new("L", (1300, 90), 0)
        ImageDraw.Draw(stamp).text((650, 45), MARK, font=font("georgiab.ttf", 62), fill=70, anchor="mm")
        stamp = stamp.rotate(52, expand=True, resample=Image.BICUBIC)
        self.img.paste(90, ((W - stamp.width) // 2, (H - stamp.height) // 2), stamp)
        self.d.text((W / 2, H - 26), MARK, font=SMALL, fill=60, anchor="ma")
        img = self.img.rotate(self.r.uniform(-0.6, 0.6), resample=Image.BICUBIC, fillcolor=238)
        path.parent.mkdir(parents=True, exist_ok=True)
        img.save(path, "JPEG", quality=52, optimize=True)


def title_of(form):
    return FORMS[form[4:6]] if form.startswith("TDW_") else OTHER[form]


def scan(st, code, slot, path):
    form, _, number = slot.partition("-")
    n = int(number) - 1 if number else 0
    m = CONTENT[st["slug"]][code]
    adviser, members = people(st, code)
    coordinator = (CAST["coordinator"]["fullName"], "Program Chair")
    s = Scan(title_of(form), form, f"{st['slug']}/{code}/{slot}")
    s.field("Student", st["fullName"])
    s.field("Program", st["rank"])
    s.field("Title", st["title"])
    s.field("Stage", MILESTONE[code])
    s.y += 8
    if form == "TDW_01":
        s.text("I read the concept paper of this Student. The topic fits the program, and I endorse it for advising.")
        s.signers([adviser, coordinator])
    elif form == "TDW_02":
        s.text("The Student and the Adviser agree to meet at least two times before each defense. The Student sends each draft five days before a meeting. The Adviser answers in seven days.")
        s.signers([(st["fullName"], "Student"), adviser])
    elif form == "TDW_04":
        s.text("The Program Chair appoints the Adviser below. The Adviser accepts the duty until the Student completes the program.")
        s.signers([adviser, coordinator])
    elif form == "TDW_03":
        s.text("Each row is one consultation. The Adviser signs each row.")
        s.table(["Topic", "Recommendations", "Adviser"], [[c["topic"], c["recommendations"], "~"] for c in m["consultations"]], [250, 360, 110])
        s.signers([adviser])
    elif form == "TDW_05":
        s.field("Member", members[n][0])
        s.text("I keep the manuscript, the data and the results of this study confidential. I do not copy or share them before the Student publishes the work.")
        s.signers([members[n], (CAST["coordinator"]["fullName"], "University representative")])
    elif form in ("TDW_06", "TDW_11"):
        s.text("The people below accept their seat on the committee of this Student.")
        s.signers([adviser, *members] if form == "TDW_06" else members)
        s.text("Recommended by the Program Chair. Approved by the Dean.")
        s.signers([coordinator, ("Office of the Dean (demo)", "Dean")])
    elif form in ("TDW_07", "TDW_09", "TDW_12"):
        s.text(f"The committee read the manuscript. The thesis is now recommended for the {MILESTONE[code]}.")
        s.signers([adviser, *members])
        s.signers([coordinator, ("Office of the Dean (demo)", "Dean")])
    elif form in ("TDW_08", "TDW_10", "TDW_13"):
        who = ([adviser] if code != "final" else []) + members
        comment = m.get("sheetComments", [{"body": "See the discussion in the Minutes."}] * len(who))[n]
        s.field("Evaluator", who[n][0])
        if form != "TDW_10":
            rows = [[label, w, score(w, n, i)] for i, (label, w) in enumerate(RUBRIC)]
            s.table(["Indicator", "Weight", "Score"], [*rows, ["Total", 100, sum(r[2] for r in rows)]], [480, 120, 120])
        s.text("Comments: " + comment["body"])
        s.field("Action Taken", VERDICT[m.get("verdict", "approved")])
        s.signers([who[n]])
    elif form == "OR":
        s.field("Receipt No.", f"DEMO-{zlib.crc32((st['slug'] + code).encode()) % 100000:05d}")
        s.field("Payment for", f"{MILESTONE[code]} fee")
        s.field("Amount", "PHP 0.00 (demo)")
        s.signers([("Cashier (demo)", "Collecting officer")])
    elif form == "CERTIFICATION":
        s.text("The committee certifies that the Student passed the Proposal Defense and completed the revisions. The Student can start the data gathering.")
        s.signers([adviser, *members, coordinator])
    elif form == "SIGNED_FINAL_MANUSCRIPT":
        s.text("The Final Panel approves this manuscript in partial fulfillment of the requirements for the degree.")
        s.signers([*members, adviser, coordinator, ("Office of the Dean (demo)", "Dean")])
    elif form == "FINAL_COPY":
        s.text("This page is the cover of the bound final copy for the university library. The text is the same as the approved manuscript.")
        s.signers([(st["fullName"], "Student"), ("Library (demo)", "Receiving staff")])
    elif form == "CONFERENCE_CERT":
        s.text("This certifies that the Student presented the paper with the title above at the Demo Conference on Computer Engineering.")
        s.signers([("Conference Chair (demo)", "Conference Chair")])
    elif form == "JOURNAL_PUB":
        s.text("The Demo Journal of Engineering accepts the paper with the title above after peer review. It appears in the next issue.")
        s.signers([("Editor (demo)", "Editor in Chief")])
    else:
        raise ValueError(slot)
    s.save(path)


# ---- Manuscripts: 6 pages. The pages match the page numbers of the threads. ----

CSS = "body{font-family:serif;font-size:11.5pt;line-height:1.5}h1{font-size:17pt;text-align:center}h2{font-size:14pt}.c{text-align:center}.n{font-size:10pt;color:#333}.r{background-color:#e9eef9;padding:4px}"


def manuscript(st, code, version, path):
    b, m = CONTENT[st["slug"]]["manuscript"], CONTENT[st["slug"]][code]
    order = ["proposal", "pre_final", "final"]
    added = {p: [] for p in range(2, 7)}
    # The text that earlier rounds added stays in the manuscript.
    for past in order[: order.index(code)]:
        for x in CONTENT[st["slug"]][past].get("revisionItems", []):
            added[x["page"]].append(("", x["fix"]))
    if version >= 2:
        for x in m["adviserThreads"]:
            added[x["page"]].append((f"Changed in v{version}: " if version == 2 else "", x["reply"]))
    if version >= 3:
        for x in m["revisionItems"]:
            added[x["page"]].append(("Changed in v3: ", x["fix"]))
    note = {1: "First version", 2: "Revised (v2)", 3: "Revised (v3) after the defense"}[version]
    adviser = CAST["advisers"][st["adviser"]]["fullName"]
    kind = "Thesis" if st["degreeLevel"] == "masters" else "Dissertation"
    pages = [
        f"<br><br><br><h1>{st['title']}</h1><br><p class=c>{kind} manuscript for the {MILESTONE[code]}</p><br><p class=c>{st['fullName']}<br>{st['rank']}</p>"
        f"<p class=c>Adviser: {adviser}</p><br><p class=c><b>{note}</b></p>",
        f"<h2>Chapter 1. The Problem</h2><p>{b['problem']}</p><p>This study answers that problem with a system that a small team can build, test and repair.</p>",
        "<h2>Objectives</h2><p>The study has three objectives:</p><ol>" + "".join(f"<li>{o}</li>" for o in b["objectives"]) + "</ol>",
        f"<h2>Chapter 2. Related Work</h2><p>{b['related']}</p><p>This study uses the same measures as the earlier work, so a reader can compare the results.</p>",
        f"<h2>Chapter 3. Method</h2><p>{b['method']}</p><p>Each step has a checklist. A second person repeats one of every ten measurements.</p>",
        (f"<h2>Work Plan</h2><p>{b['last']}</p>" if st["story"].startswith("m1_") else
         "<h2>Work Plan</h2><p>The work plan covers the build, the field test and the analysis. The results follow in Chapter 4.</p>" if code == "proposal" else
         f"<h2>Chapters 4 and 5. Results and Conclusion</h2><p>{b['last']}</p><p>The results meet the three objectives. The limits of the study are in the last part of this chapter.</p>"),
    ]
    doc = pymupdf.open()
    f = pymupdf.Font("helv")
    for i, html in enumerate(pages, 1):
        page = doc.new_page(width=612, height=792)
        extra = "".join(f"<p class=r><b>{tag}</b>{text}</p>" for tag, text in added.get(i, []))
        left, _ = page.insert_htmlbox(pymupdf.Rect(72, 72, 540, 730), f"<body>{html}{extra}</body>", css=CSS)
        assert left >= 0, f"{path}: page {i} is full"
        tw = pymupdf.TextWriter(page.rect, color=(0.82, 0.82, 0.82))
        tw.append((306 - f.text_length(MARK, 34) / 2, 408), MARK, font=f, fontsize=34)
        tw.write_text(page, morph=(pymupdf.Point(306, 396), pymupdf.Matrix(52)), overlay=False)
        page.insert_text((300, 762), str(i), fontsize=10)
    doc.subset_fonts()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(doc.tobytes(garbage=4, deflate=True, no_new_id=True))


# ---- Which files each story needs ----

def slots(st):
    at = STORIES.index(st["story"])
    c = 3 if st["degreeLevel"] == "doctoral" else 2
    num = lambda form, n: [f"{form}-{i + 1}" for i in range(n)]
    out = [("proposal", s) for s in ("TDW_01", "TDW_04", "TDW_02", "manuscript-v1")]
    add = lambda code, *s: out.extend((code, x) for x in s)
    add("proposal", "manuscript-v2", "TDW_06", *num("TDW_05", c))
    if at >= 1:
        add("proposal", "TDW_03", "TDW_07", "OR", *num("TDW_08", c + 1), "manuscript-v3", "CERTIFICATION")
        add("pre_final", "manuscript-v1")
    if at >= 2:
        add("pre_final", "manuscript-v2", "TDW_03", "TDW_09", "OR", *num("TDW_10", c + 1), "manuscript-v3")
        add("final", "manuscript-v1", "manuscript-v2", "TDW_11", *num("TDW_05", c + 2))
        add("final", "TDW_03", "TDW_12", "OR", *num("TDW_13", c + 2), "SIGNED_FINAL_MANUSCRIPT", "CONFERENCE_CERT", "FINAL_COPY")
    return out


def make(st, code, slot, path):
    if slot.startswith("manuscript-v"):
        manuscript(st, code, int(slot[-1]), path)
    else:
        scan(st, code, slot, path)


def blank_form():
    """One new version of TDW 07 for the C8 Blank forms tab (issue #139). The app has the originals of the other forms."""
    d = docx.Document()
    d.add_heading(FORMS["07"], 1)
    d.add_paragraph("TDW Form No. 07. Demo copy, version 2.")
    for label in ("Name of Student", "Program", "Title", "Schedule of Defense"):
        d.add_paragraph(f"{label}: ____________________________")
    d.add_paragraph(MARK)
    (OUT / "blank-forms").mkdir(parents=True)
    d.save(OUT / "blank-forms" / "TDW_07.docx")


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    for st in CAST["students"]:
        for code, slot in slots(st):
            make(st, code, slot, OUT / st["slug"] / code / f"{slot}.{'pdf' if slot.startswith('manuscript') else 'jpg'}")
        for f in st["liveFiles"]:
            code, name = f.split("/")
            make(st, code, name.split(".")[0], OUT / st["slug"] / "live" / f)
    blank_form()
    files = [p for p in OUT.rglob("*") if p.is_file()]
    print(f"{len(files)} files, {sum(p.stat().st_size for p in files) / 1e6:.1f} MB, largest {max(p.stat().st_size for p in files) / 1024:.0f} KB")


if __name__ == "__main__":
    main()
