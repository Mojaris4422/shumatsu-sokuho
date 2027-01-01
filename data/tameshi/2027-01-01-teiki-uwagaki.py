"""遅れて終わった古い回が、新しい回の報告と「ここまで調べた」の印を壊すか。本物のプロセスを2つ重ねて動かす。
使い方: python3 この.py   （一時フォルダだけを使う）
"""
import os, sys, json, time, tempfile, subprocess, pathlib
def worker(way, d, start, work):
    d=pathlib.Path(d); start=int(start)
    time.sleep(float(work))                          # 調べて書くのにかかる時間
    body=json.dumps({'kokomade':start})
    def put(p):                                      # 途中の状態を見せずに置きかえる
        t=d/f'.{p}.{os.getpid()}'; t.write_text(body); os.replace(t, d/p)
    if way=='onaji': put('houkoku.json')             # いつも同じ名前に書く
    elif way=='mtime':                               # 今ある報告の更新時刻より新しければ書く
        p=d/'houkoku.json'
        if not p.exists() or time.time()>p.stat().st_mtime: put('houkoku.json')
    elif way=='hikaku':                              # 中に書いた「ここまで」が自分より新しければ書かない
        p=d/'houkoku.json'
        if not p.exists() or json.loads(p.read_text())['kokomade']<start: put('houkoku.json')
    elif way=='betsu': put(f'houkoku-{start}.json')  # 回ごとに別の名前
if len(sys.argv)>1: worker(*sys.argv[1:]); sys.exit()
def trial(way):
    with tempfile.TemporaryDirectory() as d:
        a=subprocess.Popen([sys.executable,__file__,way,d,'1','0.5'])   # 古い回。長くかかる
        time.sleep(.1)
        b=subprocess.Popen([sys.executable,__file__,way,d,'2','0.05'])  # 新しい回。先に終わる
        a.wait(); b.wait()
        # 読む人、または次の回は、名前がいちばん後のファイルを見る
        f=sorted(pathlib.Path(d).glob('houkoku*.json'))
        return json.loads(f[-1].read_text())['kokomade'], len(f)
for way,n in [('onaji','いつも同じ名前に上書き'),('mtime','更新時刻が新しければ上書き'),('hikaku','中の「ここまで」を比べる'),('betsu','回ごとに別の名前')]:
    r=[trial(way) for _ in range(10)]
    print(n, '| 新しい回の報告が残った', sum(x[0]==2 for x in r),'/10 | 残ったファイル', r[0][1])
