"""請求書の検算を、AIの暗算に解かせるための問題を作る。
使い方: python3 2026-12-30-kenzan.py mondai <出力先> <回の名前>   問題を画面に、正解を <出力先>/<回>.json に書く
        python3 2026-12-30-kenzan.py saiten <出力先> <回の名前> < 答えのJSON   採点
"""
import json, os, random, sys
S = random.SystemRandom()
HIN = "ブレーカー 分電盤 端子台 コンセント スイッチ リレー 電線管 ケーブル 圧着端子 タイマー 表示灯 変圧器 ヒューズ 接地棒 ダクト ボックス".split()

def meisai(n):
    r = []
    for _ in range(n):
        q, t = S.randint(2, 48), S.randint(12, 1980) * 10
        r.append([S.choice(HIN), q, t, q * t])
    return r

def zurasu(v):
    """もっともらしい間違い: 1桁だけ変える / 隣の桁を入れ替える"""
    while True:
        d = list(str(v)); i = S.randrange(0, len(d) - 1)
        if S.random() < .5: d[i] = str(S.randrange(10))
        else: d[i], d[i + 1] = d[i + 1], d[i]
        w = int("".join(d))
        if w != v and d[0] != "0": return w

def mondai(out, kai):
    kotae = {}
    print("## 足し算（金額の合計だけを答える）")
    for n in (5, 10, 20, 40):
        for k in "ab":
            a = [S.randint(120, 480000) for _ in range(n)]
            kotae[f"T{n}{k}"] = sum(a)
            print(f"T{n}{k}: " + " ".join(f"{x:,}" for x in a))
    print("\n## 請求書（間違いは0か所か1か所。行の金額=数量×単価、小計、税=小計の10%切り捨て、合計）")
    shurui = [S.choice(["なし", "なし", "行", "行", "小計", "小計", "合計"]) for _ in range(10)]
    for i, s in enumerate(shurui, 1):
        r = meisai(10); sho = sum(x[3] for x in r); seikai = "なし"
        if s == "行":
            # 間違えた行の金額が、そのまま小計に入っている形
            j = S.randrange(10); r[j][3] = zurasu(r[j][3]); sho = sum(x[3] for x in r); seikai = str(j + 1)
        if s == "小計": sho = zurasu(sho); seikai = "小計"
        zei = sho // 10; go = sho + zei
        if s == "合計": go = zurasu(go); seikai = "合計"
        kotae[f"S{i}"] = seikai
        print(f"S{i}: " + " / ".join(f"{j}){h} {q}×{t:,}={g:,}" for j, (h, q, t, g) in enumerate(r, 1)) + f" / 小計{sho:,} 税{zei:,} 合計{go:,}")
    json.dump(kotae, open(os.path.join(out, kai + ".json"), "w"), ensure_ascii=False)

def saiten(out, kai):
    k = json.load(open(os.path.join(out, kai + ".json"))); a = json.load(sys.stdin)
    for q, v in k.items():
        x = a.get(q)
        if x is None: continue
        if q[0] == "T": print(q, "○" if x == v else f"× 答え{x:,} 正解{v:,} 差{x - v:+,}（{(x - v) / v:+.2%}）")
        else: print(q, "○" if str(x) == v else "×", f"答え={x} 正解={v}")

{"mondai": mondai, "saiten": saiten}[sys.argv[1]](*sys.argv[2:4])
