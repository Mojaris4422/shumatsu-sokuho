"""外部の検証が「公式に載っていない追加」とした文字列が、その版で本当に入ったかを確かめる。

使い方: python3 2026-12-26-claude-jouhougen.py <前の版の本体> <新しい版の本体> <検証の releases/<版>.md>
本体: https://registry.npmjs.org/@anthropic-ai/claude-code-linux-x64/-/claude-code-linux-x64-<版>.tgz の package/claude
検証: https://raw.githubusercontent.com/Piebald-AI/real-claude-code-changelog/main/releases/<版>.md
"""
import collections
import random
import re
import sys

old, new, notes = sys.argv[1:4]
found = set()
for line in open(notes, encoding="utf-8"):
    if "🔴 Added" not in line:
        continue
    for i, q in enumerate(line.split("`")):
        if i % 2 and 18 <= len(q) <= 90 and " " in q and re.match(r"^[A-Z][A-Za-z ,.'’]+$", q):
            found.add(q)
random.seed(1)
found = sorted(found)
sample = random.sample(found, min(20, len(found)))
a, b = open(old, "rb").read(), open(new, "rb").read()
has = lambda d, q: q.encode() in d or q.encode("utf-16-le") in d
rows = [(has(a, q), has(b, q), q) for q in sample]
print(f"候補{len(found)}件から{len(sample)}件。(前の版にある, 新しい版にある):", dict(collections.Counter(r[:2] for r in rows)))
for r in rows:
    print(*r)
