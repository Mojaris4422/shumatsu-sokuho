import subprocess,sys,os,sqlite3,shlex,tempfile
NEW="""
import sqlite3, sys
conn = sqlite3.connect(sys.argv[1])
conn.execute("VACUUM INTO ?", [sys.argv[2]])
conn.close()
"""
names=["sales.db","my sales.db","don't.db","$(touch PWNED1).db","'+str(open('PWNED2','w'))+'.db"]
def old(p,o): return subprocess.run(f"python3 -c \"import sqlite3; conn = sqlite3.connect('{p}'); conn.execute('VACUUM INTO \\\"{o}\\\"'); conn.close()\"",shell=True,capture_output=True,text=True)
def q(p,o): 
    code=f"import sqlite3; conn = sqlite3.connect('{p}'); conn.execute('VACUUM INTO \"{o}\"'); conn.close()"
    return subprocess.run("python3 -c "+shlex.quote(code),shell=True,capture_output=True,text=True)
def new(p,o): return subprocess.run([sys.executable,"-I","-c",NEW,p,o],capture_output=True,text=True)
for label,f in(("old",old),("shlex",q),("new",new)):
  for n in names:
    with tempfile.TemporaryDirectory() as d:
        os.chdir(d); c=sqlite3.connect(n);c.execute("create table t(a)");c.execute("insert into t values(1)");c.commit();c.close()
        r=f(n,"out.db"); pw=[x for x in os.listdir('.') if x.startswith('PWNED')]
        good=False
        if os.path.exists('out.db'):
            try: good=sqlite3.connect('out.db').execute("select count(*) from t").fetchone()[0]==1
            except Exception: pass
        print(label,repr(n),'rc',r.returncode,'copied',good,'ran',pw,(r.stderr.strip().splitlines() or [''])[-1][:80]); os.chdir('/tmp')
