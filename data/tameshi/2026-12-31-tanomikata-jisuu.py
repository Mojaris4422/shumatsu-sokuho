#!/usr/bin/env python3
"""返事のファイルを題ごとに分け、字数を数える。 python3 2026-12-31-tanomikata-jisuu.py <返事.md>...
数え方は4通り。件名を入れるか、空白を入れるか。改行はどれも数えない。"""
import re, sys
for f in sys.argv[1:]:
    print(f)
    for t in re.split(r"^## ", open(f, encoding="utf8").read(), flags=re.M)[1:]:
        dai, bun = t.split("\n", 1)
        nashi = re.sub(r"^件名：.*\n", "", bun, flags=re.M)
        k = lambda s, p: len(re.sub(p, "", s))
        print(f"  {dai:16} 件名こみ {k(bun, r'\s')}  件名なし {k(nashi, r'\s')}  （空白も数えると {k(bun, r'\n')}／{k(nashi, r'\n')}）")
