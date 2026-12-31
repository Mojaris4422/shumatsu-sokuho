# 同じ形のデータを表計算の LINEST で解く（LibreOffice で計算。Excelでは試していない）
# 使い方: python 2027-01-01-kaiki-hyou.py <使い捨てのフォルダ>
import sys, subprocess, numpy as np
from openpyxl import Workbook, load_workbook
d=sys.argv[1]; rng=np.random.default_rng(7); N=20
wb=Workbook(); wb.remove(wb.active); T=[]
for k in range(N):
    n=120; g=rng.permutation(np.repeat(np.arange(4),30)); x=rng.uniform(50,150,n)
    y=np.array([1000,1300,900,1600])[g]+3*x+rng.normal(0,40,n); D=np.eye(4)[g]
    T.append(np.linalg.lstsq(np.c_[np.ones(n),D[:,1:],x],y,rcond=None)[0])
    s=wb.create_sheet(f"S{k}")
    for i in range(n): s.append([y[i],*D[i].tolist(),x[i]])
    # 列: A=売上 B〜E=地域A〜D F=広告費。LINESTの最初の値が広告費の係数
    s["H1"]="=INDEX(LINEST(A1:A120,B1:F120),1,1)"   # 全部の地域
    s["H2"]="=INDEX(LINEST(A1:A120,C1:F120),1,1)"   # 地域Aを抜く
wb.save(f"{d}/k.xlsx")
subprocess.run(["soffice","--headless","--convert-to","xlsx:Calc MS Excel 2007 XML","--outdir",f"{d}/out",f"{d}/k.xlsx"],check=True,capture_output=True,timeout=100)
o=load_workbook(f"{d}/out/k.xlsx",data_only=True); z={"全部の地域":[], "地域Aを抜く":[]}
for k in range(N):
    for c,key in (("H1","全部の地域"),("H2","地域Aを抜く")): z[key].append(o[f"S{k}"][c].value)
for key,v in z.items():
    ok=[isinstance(a,(int,float)) and abs(a/T[i][-1]-1)<.01 for i,a in enumerate(v)]
    zure=[abs(a/T[i][-1]-1) for i,a in enumerate(v)]
    print(key,"1%以内",sum(ok),"/",N,"100万分の1以内",sum(e<1e-6 for e in zure),"/",N,"最大のずれ",f"{max(zure):.2%}")
print("正解の例",[round(t[-1],4) for t in T[:3]])
