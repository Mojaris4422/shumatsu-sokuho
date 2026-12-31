# 切片と、全部の地域の列を両方入れた回帰（1列がほかの列の和になる）を、6通りの計算で解く
# 使い方: python 2027-01-01-kaiki.py [回数]
import sys, warnings, numpy as np
import statsmodels.api as sm
from sklearn.linear_model import LinearRegression
K=int(sys.argv[1]) if len(sys.argv)>1 else 300
rng=np.random.default_rng(20270101)
def data(scale):
    n=120; g=rng.permutation(np.repeat(np.arange(4),n//4))
    x=rng.uniform(50,150,n)*scale                     # 広告費
    y=np.array([1000,1300,900,1600])[g]+3.0*x/scale+rng.normal(0,40,n)
    D=np.eye(4)[g]
    return g,x,y,D
def inv(X,y): return np.linalg.inv(X.T@X)@(X.T@y)
def solve(X,y): return np.linalg.solve(X.T@X,X.T@y)
def lstsq(X,y): return np.linalg.lstsq(X,y,rcond=None)[0]
def pinv(X,y): return np.linalg.pinv(X)@y
def ols(X,y): return np.asarray(sm.OLS(y,X).fit().params)
def skl(X,y):
    m=LinearRegression().fit(X[:,1:],y); return np.r_[m.intercept_,m.coef_]
M=dict(inv=inv,solve=solve,lstsq=lstsq,pinv=pinv,statsmodels=ols,sklearn=skl)
for name,scale in (("広告費 50〜150",1),("広告費 50万〜150万",1e4)):
    r={m:dict(err=0,warn=0,badx=0,badg=0,pred=0,caught=0,falsealarm=0,worst=0,ex=None) for m in M}
    nuki=dict(inv=0,solve=0); nuke=[]
    for _ in range(K):
        g,x,y,D=data(scale); X=np.c_[np.ones(len(y)),D,x]; Xok=np.c_[np.ones(len(y)),D[:,1:],x]
        t=lstsq(Xok,y); tx=t[-1]; tg=t[1]                # 正しい答え：地域Aを基準に抜く
        for m in nuki:
            b=M[m](Xok,y); nuki[m]+=bool(abs(b[-1]/tx-1)>.01 or abs(b[1]/tg-1)>.01)
        for m,f in M.items():
            s=r[m]
            with warnings.catch_warnings(record=True) as w:
                warnings.simplefilter("always")
                try: b=f(X,y)
                except np.linalg.LinAlgError: s["err"]+=1; continue
            s["warn"]+=bool(w)
            ex=abs(b[-1]/tx-1); eg=abs((b[2]-b[1])/tg-1); p=X@b
            bx,bg,bp=ex>.01,eg>.01,np.abs(p-Xok@t).max()>1
            # 確かめ：地域ごとの、予測の平均と実際の平均が1%以内で合うか
            chk=max(abs(p[g==k].mean()/y[g==k].mean()-1) for k in range(4))>.01
            bad=bx or bg or bp
            if bad and not chk: nuke.append((m,f"{ex:.2%}",f"{eg:.2%}",round(float(np.abs(p-Xok@t).max()),2)))
            s["badx"]+=bx; s["badg"]+=bg; s["pred"]+=bp; s["caught"]+=bad and chk; s["falsealarm"]+=(not bad) and chk
            s["bad"]=s.get("bad",0)+bad
            if ex>s["worst"]: s["worst"]=ex; s["ex"]=(np.round(b,2).tolist(),np.round(t,5).tolist())
    print(f"\n## {name}（{K}組）\n| 計算 | エラーで止まった | 警告 | 1%より大きく外れた | うち広告費の係数 | 地域の差 | 予測値 | 平均の確かめで気づいた | 正しいのに引っかかった | 広告費の係数の最大のずれ |\n|"+" --- |"*10)
    for m,s in r.items(): print(f"| {m} | {s['err']} | {s['warn']} | {s.get('bad',0)} | {s['badx']} | {s['badg']} | {s['pred']} | {s['caught']} | {s['falsealarm']} | {s['worst']*100:.3g}% |")
    print("solveのいちばん外れた例（切片,A,B,C,D,広告費）:",r["solve"]["ex"])
    print("地域を1つ抜いて同じ計算をしたとき、1%より大きく外れた回数:",nuki)
    print("平均の確かめをすり抜けた例のずれ（広告費の係数, 地域の差, 予測値の最大のずれ）:",nuke[:4])
    print("invのいちばん外れた例（切片,A,B,C,D,広告費）:",r["inv"]["ex"])
