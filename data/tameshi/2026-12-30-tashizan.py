"""並べた数の合計を、途中を書かずに答えたときの当たり外れを出す。使い方: python3 2026-12-30-tashizan.py"""
import json, os
d = json.load(open(os.path.join(os.path.dirname(__file__), '2026-12-30-tashizan.json')))
for k, v in d['mondai'].items():
    s, a = sum(v), d['kotae_tochu_nashi'][k]
    print(k, f'答え{a:,} 正解{s:,}', '合っている' if a == s else f'差{a-s:+,}（{abs(a-s)/s:.1%}）')
