# 文章の形を機械で数え、首脳の感想と合うかを見る。良し悪しは判定しない
# 使い方: python3 -I data/tameshi/2026-12-29-buntai-hakaru.py <リポジトリ> <手本のフォルダ>
# 走らせる前に決めた線: 前半(感想1〜19)と後半(20〜31)の両方で、良い記事と悪い記事の組のうち
# 80%以上が同じ向きに分かれた数字だけを「目安になるかもしれない」と扱う。片方だけなら捨てる
import json, re, statistics as st, subprocess, sys, pathlib
repo, tehon = sys.argv[1:3]
RYO = {5,6,7,8,20,21,25,26,27,28,29,30,31}   # 文章が通ったと感想から読めるもの
WARUI = {1,2,3,4,12,13,18,19,22,23,24}       # 文章がだめ、または大きな直しが要ると読めるもの
def git(*a): return subprocess.run(['git','-C',repo,*a],capture_output=True,text=True).stdout
def saisho(slug, kaitei):
    p=f'kiji/{slug}.md'; last=None
    for h in reversed(git('log','--format=%h','--',p).split()):
        t=git('show',f'{h}:{p}'); m=re.search(r'^kaitei: (\d+)',t,re.M)
        if t and int(m.group(1) if m else 0)==kaitei: last=t
    return last
def hadaka(t):
    t=re.sub(r'^---\n.*?\n---\n','',t,flags=re.S); t=re.sub(r'```.*?```','',t,flags=re.S)
    t=re.sub(r'\[\[@?[^\]|]*\|([^\]]*)\]\]',r'\1',t); t=re.sub(r'\[\[@?([^\]]*)\]\]',r'\1',t)
    return re.sub(r'\[([^\]]*)\]\([^)]*\)',r'\1',t)
def hakaru(t):
    li=[l.strip() for l in t.split('\n') if l.strip()]
    mi=[l for l in li if l.startswith('#')]
    dan=[l.replace('*','').replace('`','') for l in li if not re.match(r'[#|\-*]|\d+\. ',l) and len(l)>10]
    bun=[[b for b in re.findall(r'[^。？！]+[。？！]?[」』）]?',d) if len(b)>1] for d in dan]
    z=[b for d in bun for b in d]; n=[len(b) for b in z]; ji=sum(n); k=len(z)
    return {'一文の長さ':st.mean(n),'長さのばらつき':st.pstdev(n)/st.mean(n),'15字以下の文%':100*sum(x<=15 for x in n)/k,
      '一段落の文の数':k/len(dan),'見出し/千字':1000*len(mi)/ji,
      '体言止め%':100*sum(not re.search(r'[ぁ-ん][。？！]?[」』）]?$',b) for b in z)/k,
      '短い主題で始まる文%':100*sum(bool(re.match(r'.{1,8}は、',b)) for b in z)/k,
      '指示語のある文%':100*sum(bool(re.search(r'[こそ](の|れ|こ|う(し|い|す|だ))',b)) for b in z)/k,'字数':ji}
def auc(a,b): return 100*sum((x>y)+.5*(x==y) for x in a for y in b)/(len(a)*len(b))
R={}
for l in open(f'{repo}/data/kanso.jsonl'):
    d=json.loads(l); t=saisho(d['kiji'],d['kaitei'])
    if t: R[d['issue']]=(d['kiji'],hakaru(hadaka(t)))
    else: print('版が見つからない',d['issue'])
T=[]
for p in sorted(pathlib.Path(tehon).glob('*.txt')): T.append(hakaru(re.sub(r'《[^》]*》|［＃[^］]*］|｜','',p.read_text())))
ks=list(T[0])
print('項目 | 前半 良い | 前半 悪い | 後半 良い | 後半 悪い | 手本 | 良い方が大きい組%（前半・後半）')
for k in ks:
    g=lambda S,f:[v[k] for i,(s,v) in R.items() if i in S and f(i)]
    a,b,c,e=g(RYO,lambda i:i<20),g(WARUI,lambda i:i<20),g(RYO,lambda i:i>=20),g(WARUI,lambda i:i>=20)
    print(k,'|',' | '.join(f'{st.median(x):.1f}' for x in(a,b,c,e,[v[k] for v in T])),'|',f'{auc(a,b):.0f}・{auc(c,e):.0f}')
for i,(s,v) in sorted(R.items()): print(i,'良' if i in RYO else '悪' if i in WARUI else '中',s[11:],*[f'{v[k]:.1f}' for k in ks])
