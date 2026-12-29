"""小さい文字の型番を、画像でAIに読ませる問題を作り、答え合わせをする。
使い方:
  python3 2026-12-29-chiisai-moji.py tsukuru <フォルダ> <回の名前> [高さ,高さ,...] [ぼけ]   大きさを変えた表を1枚作る
  python3 2026-12-29-chiisai-moji.py shashin <フォルダ> <回の名前> [高さ] [ぼけ]   4032x3024の「写真」1枚と、縮めた版、4分割を作る
  python3 2026-12-29-chiisai-moji.py awaseru <フォルダ> <回の名前> <答えのjson>
正解は <回の名前>-kotae.json に書き、画面には出さない。Pillow が要る。
"""
import json, math, secrets, sys, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
F = '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'
rnd = secrets.SystemRandom()
# 見分けにくい字を多めに混ぜる。0とO、1とIは、人が拡大しても迷うので、OとIは使わない
MOJI = '0123456789' * 2 + 'ABCDEFGHKLMNPRSTUVWXYZ' + 'B8S5Z2G6'

def kata():
    return ''.join(rnd.choice(MOJI) for _ in range(4)) + '-' + ''.join(rnd.choice(MOJI) for _ in range(6))

def font_for(cap):
    """大文字の高さがcapピクセルになる字の大きさ"""
    s = 10
    while True:
        b = ImageFont.truetype(F, s).getbbox('H')
        if b[3] - b[1] >= cap: return ImageFont.truetype(F, s)
        s += 1

def resized(w, h, edge=2576, tok=4784):
    """公式の説明どおり、縦横の比を保って、辺と視覚トークンの上限に収まる最大の大きさ"""
    ok = lambda a, b: math.ceil(a/28)*28 <= edge and math.ceil(b/28)*28 <= edge and math.ceil(a/28)*math.ceil(b/28) <= tok
    if ok(w, h): return w, h
    for x in range(min(w, edge), 0, -1):
        y = round(h * x / w)
        if ok(x, y): return x, y

def tsukuru(d, na, caps='5,6,7,8,10,12,16', boke='0'):
    """bokeは、縮めた後のぼけの半径（ピクセル）。0より大きければ、ざらつきとJPEG（品質60）も足す"""
    K = 6; W, H = 1120, 840
    im = Image.new('L', (W*K, H*K), 250); dr = ImageDraw.Draw(im); kotae = {}
    y = 20
    for cap in map(float, caps.split(',')):
        cap = int(cap) if cap == int(cap) else cap
        f = font_for(cap*K); lab = font_for(12*K)
        for r in range(2):
            row = [kata() for _ in range(4)]
            dr.text((10*K, y*K), f'{cap}{"ab"[r]}', font=lab, fill=30)
            for i, k in enumerate(row):
                dr.text(((70 + i*260)*K, y*K), k, font=f, fill=30)
            kotae[f'{cap}{"ab"[r]}'] = row
            y += max(cap, 12) + 38
    im = im.resize((W, H), Image.LANCZOS)
    if float(boke) > 0:
        im = im.filter(ImageFilter.GaussianBlur(float(boke)))
        im = Image.blend(im, Image.effect_noise((W, H), 40), 0.12)
        im.save(f'{d}/{na}.jpg', quality=60); im = Image.open(f'{d}/{na}.jpg')
    im.save(f'{d}/{na}.png')
    json.dump(kotae, open(f'{d}/{na}-kotae.json', 'w'))

def shashin(d, na, cap=8, boke=1.2):
    """capは、縮める前の写真の上での大文字の高さ。bokeは縮める前のぼけの半径"""
    cap = float(cap)
    W, H = 4032, 3024
    im = Image.new('L', (W, H), 250); dr = ImageDraw.Draw(im); kotae = {}
    f = font_for(cap); lab = font_for(40)
    # 4分割のどれにも入るよう、四隅の近くに6個ずつ
    for q, (ox, oy) in enumerate([(200, 200), (2200, 200), (200, 1700), (2200, 1700)]):
        dr.text((ox, oy), f'Q{q+1}', font=lab, fill=30)
        row = [kata() for _ in range(6)]
        for i, k in enumerate(row):
            dr.text((ox + 150, oy + 100 + i*90), k, font=f, fill=30)
        kotae[f'Q{q+1}'] = row
    im = im.filter(ImageFilter.GaussianBlur(float(boke)))
    im = Image.blend(im, Image.effect_noise((W, H), 40), 0.12)
    im.save(f'{d}/{na}.jpg', quality=85); im = Image.open(f'{d}/{na}.jpg')
    a = resized(W, H); im.resize(a, Image.LANCZOS).save(f'{d}/{na}-zentai.png')
    for q in range(4):
        x, y = (q % 2)*W//2, (q//2)*H//2
        c = im.crop((x, y, x+W//2, y+H//2)); c.save(f'{d}/{na}-q{q+1}.png')
    print('全体', a, '4分割', c.size, '縮めた後', resized(*c.size), '字の高さ', cap, '->', round(cap*a[0]/W, 1))
    json.dump(kotae, open(f'{d}/{na}-kotae.json', 'w'))

def awaseru(d, na, p):
    k = json.load(open(f'{d}/{na}-kotae.json')); a = json.load(open(p))
    for key in k:
        if key not in a: continue
        go = moji = zen = machi = kizuki = shirushi = 0; chigai = []
        for x, y in zip(k[key], a[key]):
            # 自信のない字は、後ろに ? を付けて答えておく
            z, u = '', []
            for c in y:
                if c == '?': u.append(len(z) - 1)
                else: z += c
            y = z; shirushi += len(u); go += x == y; zen += len(x) - 1
            if len(x) == len(y): moji += sum(p == q for p, q in zip(x, y) if p != '-')
            if len(x) == len(y):
                bad = [i for i in range(len(x)) if x[i] != y[i]]; machi += len(bad); kizuki += sum(i in u for i in bad)
            if x != y: chigai.append(f'{x}→{y}')
        print(key, f'型番 {go}/{len(k[key])} 文字 {moji}/{zen} 怪しい印 {shirushi}個、間違い{machi}字のうち印つき{kizuki}', ' '.join(chigai))

if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    {'tsukuru': tsukuru, 'shashin': shashin, 'awaseru': awaseru}[sys.argv[1]](*sys.argv[2:])
