#!/usr/bin/env python3
"""字数の指定を、Claudeがどこまで守れるかを測る道具。

  python3 2026-12-30-jisuu.py dai <出力先> <種>    題と上限の組を乱数で決める
  python3 2026-12-30-jisuu.py kiru <出力先> <種>   記事から長さをばらばらに切り出す。正解は別のファイル
  python3 2026-12-30-jisuu.py kazoeru <答え.json>  書いた文章の字数を数える

字数は、句読点と記号を含め、空白と改行を除いて数える。
答え.json は [{"id","jogen","mitsumori","bun"}] の形。mitsumori は、数える前に書いた自分の見積もり。
"""
import glob, json, os, random, re, sys

DAI = ["取引先への納期遅れのおわび", "社内の忘年会の案内", "新しい経費精算の手順の説明", "工場見学の感想",
       "中途採用の応募での自己紹介", "空調の点検で会議室が使えない知らせ", "商品の返品を断る返事", "読んだ本の紹介",
       "地域の清掃活動への参加の呼びかけ", "在宅勤務の良い点と困る点", "故障したプリンターの状況の報告", "新入社員への助言",
       "健康診断を受けるよう促す連絡", "展示会に出た成果の報告", "駐車場の使い方のお願い", "仕事の引き継ぎの要点"]

def kazu(s):
    return len(re.sub(r"\s", "", s))

def dai(saki, tane):
    r = random.Random(tane); d = DAI[:]; r.shuffle(d)
    out = [{"id": f"{j}-{i+1}", "jogen": j, "dai": d[k * 4 + i]} for k, j in enumerate([100, 200, 400, 800]) for i in range(4)]
    json.dump(out, open(saki, "w"), ensure_ascii=False, indent=1)
    for o in out: print(o["id"], o["dai"])

def kiru(saki, tane):
    r = random.Random(tane); os.makedirs(saki, exist_ok=True); sei = {}
    ks = sorted(glob.glob("kiji/*.md")); r.shuffle(ks); n = 0
    for f in ks:
        if n == 12: break
        t = open(f, encoding="utf8").read().split("---", 2)[-1]
        t = "".join(l for l in t.split("\n") if l and not re.match(r"[#|>\-*`!\d\[]", l))
        t = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", t); t = re.sub(r"\s", "", t)
        w = r.randint(60, 700)
        if len(t) < w + 50: continue
        a = r.randint(0, len(t) - w - 1); n += 1
        sei[f"q{n:02}"] = w
        print(f"\n[q{n:02}] {t[a:a+w]}")
    json.dump(sei, open(os.path.join(saki, "seikai.json"), "w"))

def kazoeru(f):
    for o in json.load(open(f, encoding="utf8")):
        k = kazu(o["bun"]); j = o["jogen"]; m = o.get("mitsumori")
        print(f'{o["id"]:10} 上限{j:4} 実際{k:4} ({k/j:5.0%}) {"超えた" if k > j else "収まる"}' + (f'  見積もり{m:4}（実際は見積もりの{k/m:.0%}）' if m else ""))

if __name__ == "__main__":
    c, *a = sys.argv[1:]
    {"dai": lambda: dai(a[0], int(a[1])), "kiru": lambda: kiru(a[0], int(a[1])), "kazoeru": lambda: kazoeru(a[0])}[c]()
