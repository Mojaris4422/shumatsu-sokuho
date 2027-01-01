"""毎朝のまとめの頼み方ごとに、抜けと重なりを数える。標準ライブラリだけ。
時刻の単位は時間。記事は1日平均20本が、ばらばらの時刻に出る。1日目と最後の日は数えない。
"""
import random, math
N=50; DAYS=56; RATE=20; AT=7.0
def timing(kind, r):
    """各回の(始まる時刻, 成功したか)。元にした公式の記述は記録のほうにある"""
    runs=[]
    for d in range(1, DAYS):
        t=d*24+AT
        if kind=='zure5': runs.append((t+r.uniform(-5,5)/60, True))         # 予定の前後5分
        elif kind=='mae60': runs.append((t-r.uniform(0,1), True))           # 届ける前の1時間のどこか
        elif kind=='shippai': runs.append((t+r.uniform(-5,5)/60, r.random()>1/15)) # 平均15回に1回は失敗
        elif kind=='heijitsu':                                            # 平日だけ9時前後に起動し、1回だけ動く
            if d%7 not in (5,6): runs.append((d*24+9+r.uniform(-.5,.5), True))
    return runs
def one(kind, how, r, okure):
    items=[]; t=0
    while True:
        t+=r.expovariate(RATE/24)
        if t>=DAYS*24: break
        # okure=True: 10本に1本は、記事に書かれた時刻より0〜6時間遅れて見えるようになる
        items.append((t, t+(r.uniform(0,6) if okure and r.random()<.1 else 0)))
    cnt=[0]*len(items); seen=set(); last=AT; 
    for s,ok in timing(kind,r):
        dur=.2                                  # 調べ始めてから書き終わるまで12分
        if not ok:
            if how=='zenkai_saki': last=s   # 印だけ進み、報告は出ていない
            continue
        if how=='24h': lo,hi=s-24,s
        elif how=='kinou': d=math.floor(s/24); lo,hi=(d-1)*24,d*24
        elif how in('zenkai','zenkai_owari','zenkai_saki'): lo,hi=last,s
        elif how in('3ka','7ka'): lo,hi=s-24*int(how[0]),s
        for i,(t,v) in enumerate(items):
            if lo<t<=hi and v<=s:
                if how in('3ka','7ka'):
                    if i in seen: continue
                    seen.add(i)
                cnt[i]+=1
        last = s+dur if how=='zenkai_owari' else s
    idx=[i for i,(t,v) in enumerate(items) if 48<t<(DAYS-8)*24]
    return len(idx), sum(cnt[i]==0 for i in idx), sum(cnt[i]>1 for i in idx)
K=[('zure5','予定の前後5分'),('mae60','届ける前の1時間'),('shippai','15回に1回失敗'),('heijitsu','平日だけ起動')]
H=[('24h','過去24時間'),('kinou','昨日の分'),('zenkai_owari','前の回が終わった時刻から'),('zenkai','前の回が調べ始めた時刻から'),('zenkai_saki','同じ。ただし印を報告より先に書く'),('3ka','過去3日から既出を除く'),('7ka','過去7日から既出を除く')]
for okure in (False,True):
    print('\n見えるのが遅れる記事:', '10本に1本' if okure else 'なし')
    print('| 頼み方 | '+' | '.join(k[1] for k in K)+' |')
    for h,hn in H:
        row=[]
        for k,_ in K:
            a=b=c=0
            for s in range(N):
                x=one(k,h,random.Random(s),okure); a+=x[0]; b+=x[1]; c+=x[2]
            row.append(f'抜け{b/a*100:.2f}% 重なり{c/a*100:.2f}%')
        print(f'| {hn} | '+' | '.join(row)+' |')
