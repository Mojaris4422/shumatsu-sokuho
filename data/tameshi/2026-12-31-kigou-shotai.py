"""Symbol書体の文字を4通りの入れ方でWord文書に入れ、文字だけを取り出すと何になるかを見る。
使い方: python3 2026-12-31-kigou-shotai.py <作業フォルダ>
要るもの: python-docx, markitdown, pdfplumber, pandoc, LibreOffice, pdftotext
引数に .docx を2つ目に渡すと、その文書の中のあぶない文字だけを並べる（点検だけ）。"""
import re, subprocess, sys, zipfile, os
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SYM = {"Symbol", "Wingdings", "Wingdings 2", "Wingdings 3", "Webdings"}
# Symbol書体の番号と、紙に見える字
MIE = {0x6D: "μ", 0x57: "Ω", 0xA3: "≤", 0xB3: "≥", 0xB1: "±", 0xB0: "°", 0xB4: "×", 0x44: "Δ", 0x61: "α", 0x62: "β"}
BUN = [("薬の量 25 ", 0x6D, "g"), ("抵抗 10 ", 0x57, ""), ("温度 ", 0xA3, " 5"), ("重さ ", 0xB3, " 30 kg"),
       ("寸法 100 ", 0xB1, " 2 mm"), ("水温 40 ", 0xB0, "C"), ("板 3 ", 0xB4, " 6"), ("差 ", 0x44, "T = 8")]

def shotai(run, name):
    p = run._r.get_or_add_rPr(); f = OxmlElement("w:rFonts")
    for a in ("ascii", "hAnsi", "cs", "eastAsia"): f.set(qn("w:" + a), name)
    p.insert(0, f)

def tsukuru(path, kata):
    d = Document()
    for i, (mae, c, ato) in enumerate(BUN, 1):
        p = d.add_paragraph(f"{i}. {mae}")
        if kata == "unicode": p.add_run(MIE[c])
        elif kata == "sym":                       # Wordの「挿入 > 記号」が書く形
            r = p.add_run(); s = OxmlElement("w:sym")
            s.set(qn("w:font"), "Symbol"); s.set(qn("w:char"), f"F0{c:02X}"); r._r.append(s)
        elif kata == "shotai": shotai(p.add_run(chr(c)), "Symbol")      # ふつうの字の書体だけをSymbolに
        elif kata == "pua": shotai(p.add_run(chr(0xF000 + c)), "Symbol") # 私用領域の番号
        p.add_run(ato)
    d.save(path)

def sh(*a): return subprocess.run(a, capture_output=True, text=True).stdout
def toridasu(path, work):
    from markitdown import MarkItDown
    import pdfplumber
    o = {}
    o["python-docx"] = "\n".join(p.text for p in Document(path).paragraphs)
    o["w:tだけ"] = "\n".join("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", p)) for p in re.findall(r"<w:p>.*?</w:p>", zipfile.ZipFile(path).read("word/document.xml").decode(), re.S))
    o["pandoc"] = sh("pandoc", path, "-t", "plain", "--wrap=none")
    o["markitdown"] = MarkItDown().convert(path).text_content
    sh("soffice", "--headless", "--convert-to", "txt:Text (encoded):UTF8", "--outdir", work, path)
    o["LibreOffice"] = open(path[:-5] + ".txt", encoding="utf-8-sig").read()
    sh("soffice", "--headless", "--convert-to", "pdf", "--outdir", work, path)
    pdf = path[:-5] + ".pdf"
    o["PDF>pdftotext"] = sh("pdftotext", "-layout", pdf, "-")
    with pdfplumber.open(pdf) as f: o["PDF>pdfplumber"] = "\n".join(p.extract_text() for p in f.pages)
    return o

def tenken(path):
    """文書の中の、書体の情報が落ちると別の字になる文字を並べる"""
    out = []
    z = zipfile.ZipFile(path)
    for n in z.namelist():
        if not re.match(r"word/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$", n): continue
        for p in re.findall(r"<w:p[ >].*?</w:p>", z.read(n).decode(), re.S):
            hit = False; bun = ""
            for r in re.findall(r"<w:r[ >].*?</w:r>", p, re.S):
                t = "".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", r))
                s = re.findall(r'<w:sym [^>]*w:char="([0-9A-Fa-f]{4})"', r)
                f = re.search(r'<w:rFonts [^>]*w:ascii="([^"]*)"', r)
                if s or (t.strip() and f and f[1] in SYM) or re.search("[\uf020-\uf0ff]", t):
                    hit = True
                    codes = [int(x, 16) & 0xFF for x in s] or [ord(x) & 0xFF for x in t]
                    bun += "【" + "".join(MIE.get(c, f"番号{c:02X}") for c in codes) + "】"
                else: bun += t
            if hit: out.append((n, bun))
    return out

def naosu(path, dst):
    """Symbol書体の文字を、ふつうのμやΩ（Unicode）に置きかえ、書体の指定を外した写しを作る。
    この試しの8つの文字だけ。表にない文字は触らない"""
    d = Document(path)
    for p in d.paragraphs:
        for r in p.runs:
            for s in r._r.findall(qn("w:sym")):
                c = int(s.get(qn("w:char")), 16) & 0xFF
                if s.get(qn("w:font")) == "Symbol" and c in MIE:
                    t = OxmlElement("w:t"); t.text = MIE[c]; r._r.replace(s, t)
            f = r._r.find(qn("w:rPr") + "/" + qn("w:rFonts"))
            if f is not None and f.get(qn("w:ascii")) == "Symbol" and all((ord(x) & 0xFF) in MIE for x in r.text):
                r.text = "".join(MIE[ord(x) & 0xFF] for x in r.text); f.getparent().remove(f)
    d.save(dst)

if __name__ == "__main__":
    if len(sys.argv) > 2:
        for n, b in tenken(sys.argv[2]): print(n, b)
        sys.exit()
    w = sys.argv[1]; os.makedirs(w, exist_ok=True)
    for kata in ("unicode", "sym", "shotai", "pua"):
        p = f"{w}/{kata}.docx"; tsukuru(p, kata)
        print(f"\n=== {kata}  点検で見つけた数 {len(tenken(p))}")
        for k, v in toridasu(p, w).items():
            L = [x.strip() for x in v.splitlines() if re.match(r"\s*\d\\?\. ?", x)]
            print(f"{k:16}", " | ".join(ascii(x)[1:-1] if re.search("[\ue000-\uf8ff]", x) else x for x in L))
    print("\n=== 直した写しから取り出す。8行とも見た目どおりなら○")
    seikai = [f"{m}{MIE[c]}{a}".replace(" ", "").replace("Δ", "∆") for m, c, a in BUN]
    for kata in ("sym", "shotai", "pua"):
        q = f"{w}/{kata}-naoshi.docx"; naosu(f"{w}/{kata}.docx", q)
        kekka = {k: [re.sub(r"^\d\\?\.", "", x.replace(" ", "")).replace("Δ", "∆") for x in v.splitlines() if re.match(r"\s*\d\\?\. ?", x)] for k, v in toridasu(q, w).items()}
        print(kata, "点検", len(tenken(q)), {k: "○" if v == seikai else v for k, v in kekka.items()})
