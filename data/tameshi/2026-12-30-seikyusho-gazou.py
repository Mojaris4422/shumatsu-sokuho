"""小さくぼけた請求書の画像を作り、AIが書き写した数を検算して、読み違いが掛け算と足し算で見つかるかを数える。
使い方:
  python3 -I これ tsukuru <フォルダ> <回> <数字の高さpx>    画像と正解（<回>-kotae.json）。正解は画面に出さない
  python3 -I これ tsukuru <フォルダ> <回> <高さ> machigai    各行の金額を、3分の1の確率で1桁だけ違う数にする（印刷の間違い）
  python3 -I これ tsukuru <フォルダ> <回> <高さ> barabara    3つの数に関係がない（計算でつじつまを合わせられない）
  python3 -I これ awaseru <フォルダ> <回> <書き写し.txt>    1行に「数量 単価 金額」、最後の行に「小計 税 合計」。読めない数は ?
"""
import json, secrets, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
R = secrets.SystemRandom()
F = '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'
def font(h):
    s = 5
    while True:
        f = ImageFont.truetype(F, s); b = f.getbbox('8')
        if b[3] - b[1] >= h: return f
        s += 1
def tsukuru(d, na, h, kata=''):
    K, W, H = 6, 640, 560; h = float(h); f = font(h * K)
    rows = []
    for _ in range(20):
        q, t = R.randint(2, 48), R.randint(12, 1980) * 10
        g = q * t
        if kata == 'barabara': g = R.randint(2, 48) * R.randint(12, 1980) * 10
        if kata == 'machigai' and R.randrange(3) == 0:
            z = list(str(g)); j = R.randrange(len(z) - 1)
            z[j] = R.choice([c for c in '123456789' if c != z[j]]); g = int(''.join(z))
        rows.append([q, t, g])
    s = sum(r[2] for r in rows); sue = [s, s // 10, s + s // 10]
    im = Image.new('L', (W * K, H * K), 250); dr = ImageDraw.Draw(im)
    def migi(x, y, t): dr.text((x * K - dr.textlength(t, font=f), y * K), t, font=f, fill=30)
    for i, r in enumerate(rows):
        y = 20 + i * 22
        migi(60, y, str(i + 1)); migi(200, y, f'{r[0]:,}'); migi(360, y, f'{r[1]:,}'); migi(540, y, f'{r[2]:,}')
    for i, v in enumerate(sue): migi(540, 470 + i * 24, f'{v:,}')
    im = im.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
    im = Image.blend(im, Image.effect_noise((W, H), 40), 0.12)
    im.save(f'{d}/{na}.jpg', quality=60); Image.open(f'{d}/{na}.jpg').save(f'{d}/{na}.png')
    json.dump(rows + [sue], open(f'{d}/{na}-kotae.json', 'w'))
def awaseru(d, na, p):
    k = json.load(open(f'{d}/{na}-kotae.json'))
    a = [[None if x == '?' else int(x.replace(',', '')) for x in l.split()] for l in open(p) if l.strip()]
    assert len(a) == 21 and all(len(x) == 3 for x in a), '行の数か列の数が違う'
    chigai = mitsuke = nogashi = nise = 0
    for i, (x, y) in enumerate(zip(a[:20], k[:20]), 1):
        warui = None in x or x[0] * x[1] != x[2]; ng = x != y
        chigai += ng; mitsuke += ng and warui; nogashi += ng and not warui; nise += warui and not ng
        if ng: print(f'{i}行目 読み{x} 正解{y}', '→掛け算で見つかる' if warui else '→掛け算をすり抜ける')
    print(f'読み違いのある行 {chigai}/20、掛け算で見つかった {mitsuke}、すり抜けた {nogashi}、合っている行を疑った {nise}')
    uso = [(x, y) for x, y in zip(a[:20], k[:20]) if y[0] * y[1] != y[2]]
    if uso: print(f'印刷が計算と合わない行 {len(uso)}、そのまま読んだ {sum(x == y for x, y in uso)}、計算が合うように読みかえた {sum(None not in x and x[0] * x[1] == x[2] for x, y in uso)}')
    kazu = [(x, y) for r, t in zip(a, k) for x, y in zip(r, t)]
    print(f'合った数 {sum(x == y for x, y in kazu)}/{len(kazu)}')
    s = None if any(x[2] is None for x in a[:20]) else sum(x[2] for x in a[:20])
    print('末尾の読み', a[20], '正解', k[20], '／読んだ金額の合計', s, '読んだ小計と', '一致' if s == a[20][0] else '不一致')
{'tsukuru': tsukuru, 'awaseru': awaseru}[sys.argv[1]](*sys.argv[2:])
