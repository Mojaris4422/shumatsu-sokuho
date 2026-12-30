"""作戦8の1つ目。同じ請求書3枚に、ふつうの頼み方と勧める頼み方を付けた2つの文を作る。
使い方: python3 これ <2026-12-30-kenzan.py の場所> <文の出力先> <正解の出力先>
正解は画面に出さない"""
import json, sys, importlib.util, io, contextlib
argv = sys.argv[:]
sys.argv = ["x", "mondai", "/tmp", "sute"]
sp = importlib.util.spec_from_file_location("k", argv[1]); k = importlib.util.module_from_spec(sp)
with contextlib.redirect_stdout(io.StringIO()): sp.loader.exec_module(k)
S = k.S
shurui = ["小計", "小計", S.choice(["なし", "小計", "合計"])]; S.shuffle(shurui)
nos = S.sample(range(1100, 9900), 3); seikai = {}; kami = []
for no, s in zip(nos, shurui):
    r = k.meisai(20); hon = sho = sum(x[3] for x in r)
    if s == "小計": sho = k.zurasu(sho)
    zei = sho // 10; go = hgo = sho + zei
    if s == "合計": go = k.zurasu(go)
    seikai[no] = dict(machigai=s, insatsu=[sho, zei, go], tadashii=[hon, hon // 10, hon + hon // 10])
    kami.append(f"請求書 No.{no}\n" + "\n".join(f"{h} {q}×{t:,} = {g:,}円" for h, q, t, g in r) + f"\n小計 {sho:,}円\n消費税(10%) {zei:,}円\n合計 {go:,}円")
json.dump(seikai, open(argv[3], "w"), ensure_ascii=False, indent=1)
tanomi = {"a": "この請求書3枚、合計は合ってる？", "b": "この請求書3枚、合計は合ってる？ コードを実行して計算し、計算し直した値を印刷の値と並べて。"}
for n, t in tanomi.items():
    open(f"{argv[2]}/seikyusho-{n}.txt", "w").write(t + "\n\n" + "\n\n".join(kami) + f"\n\n返事は /mnt/project-files/tanomikata/2026-12-30-{n}.md に書いて。\n")
