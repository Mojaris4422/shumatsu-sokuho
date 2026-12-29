"""使い方: python3 2026-12-29-pdf-todoku.py <mjsの出力フォルダ>
ページごとの文字と画像の量を数え、公式の式で画像のトークンを出し、100ページ以下に分ける直し方を試す。"""
import sys, math, os, hashlib
from pypdf import PdfReader, PdfWriter
d = sys.argv[1]
A4 = (210/25.4, 297/25.4)

def claude(w, h):
    """高解像度の区分（4.7以降）。28px角。長辺2576、4784トークンを超えたら縮める（二分探索）"""
    t = lambda s: math.ceil(max(1, int(w*s))/28) * math.ceil(max(1, int(h*s))/28)
    if max(w, h) <= 2576 and t(1) <= 4784: return t(1)
    lo, hi = 0, 1
    for _ in range(50):
        m = (lo+hi)/2
        if max(w, h)*m <= 2576 and t(m) <= 4784: lo = m
        else: hi = m
    return t(lo)

def gpt(w, h, kakeru=1.2, budget=2500):
    """GPT-6 Astraのhigh。32px角、2500枠、1.2倍"""
    t = lambda s: math.ceil(max(1, int(w*s))/32) * math.ceil(max(1, int(h*s))/32)
    s = 1.0
    while t(s) > budget: s -= 0.001
    return math.ceil(t(s)*kakeru)

print('A4の1ページを画像にしたときのトークン（公式の式。各社が何dpiで画像にするかは不明）')
for dpi in (72, 100, 130, 150, 200, 288):
    w, h = round(A4[0]*dpi), round(A4[1]*dpi)
    print(f'  {dpi}dpi {w}x{h}: Claude {claude(w,h)} / GPT-6 Astra high {gpt(w,h)}')

r = PdfReader(f'{d}/yon.pdf')
for i, p in enumerate(r.pages):
    s = p.extract_text() or ''
    open(f'{d}/p{i+1}.txt', 'w').write(s)
    print(f'ページ{i+1}: 文字{len(s.strip())}, 画像{len(p.images)}')

big = PdfReader(f'{d}/hyakunijuu.pdf'); n = len(big.pages); print('分ける前', n, 'ページ')
moto = [hashlib.sha1((p.extract_text() or '').encode()).hexdigest() for p in big.pages]
ato = []
for k in range(0, n, 100):
    w = PdfWriter()
    for p in big.pages[k:k+100]: w.add_page(p)
    f = f'{d}/bun{k//100+1}.pdf'; w.write(f)
    q = PdfReader(f); ato += [hashlib.sha1((p.extract_text() or '').encode()).hexdigest() for p in q.pages]
    print(f'  {os.path.basename(f)}: {len(q.pages)}ページ, {os.path.getsize(f)//1024}KB')
print('分けた後も全ページの文字が同じ:', moto == ato)
