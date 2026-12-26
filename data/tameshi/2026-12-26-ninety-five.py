import random
random.seed(1);N=200000;S=20
print('one-shot',{p:round(p**S,3) for p in(.9,.95,.99,.999)})
def run(p,catch,false_alarm,tries):
    ok=bad=stop=0;work=0
    for _ in range(N):
        clean=True;halted=False
        for s in range(S):
            for t in range(tries):
                work+=1
                good=random.random()<p
                passed=(random.random()>=false_alarm) if good else (random.random()>=catch)
                if passed: break
            else: halted=True;break
            if not good: clean=False
        if halted:stop+=1
        elif clean:ok+=1
        else:bad+=1
    return [round(x/N,3) for x in(ok,bad,stop)]+[round(work/N,1)]
for a in[(.95,0,0,1),(.95,.8,0,3),(.95,.8,.05,3),(.95,.5,0,3),(.95,.95,0,3),(.99,0,0,1)]:print(a,run(*a))
# end check only: catch 0.8 redo all
def end(p,c,tries):
    ok=bad=stop=0;w=0
    for _ in range(N):
        for t in range(tries):
            w+=S;g=random.random()<p**S
            if g:ok+=1;break
            if random.random()>=c:bad+=1;break
        else:stop+=1
    return [round(x/N,3) for x in(ok,bad,stop)]+[round(w/N,1)]
print('end',end(.95,.8,3))
