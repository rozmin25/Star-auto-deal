import subprocess, os, traceback, json, re, io
from playwright.sync_api import sync_playwright
BASE=os.environ.get("QA_BASE","http://127.0.0.1:3100")
ADMIN=("admin@test.local","a-long-test-password-1")
RESULTS=[]
def q(sql):
    r=subprocess.run(["psql","-h",os.environ.get("QA_PGHOST","localhost"),"-U",os.environ.get("QA_PGUSER","sad"),os.environ.get("QA_PGDATABASE","star_auto_deal"),"-tAc",sql],env={**os.environ,"PGPASSWORD":os.environ.get("QA_PGPASSWORD","sadpass")},capture_output=True,text=True)
    if r.returncode: raise RuntimeError(r.stderr)
    return r.stdout.strip()
def chk(name,ok,extra=""):
    RESULTS.append((name,bool(ok))); print(("PASS " if ok else "FAIL ")+name+(f"  [{extra}]" if (extra and not ok) else ""),flush=True)
def section(name):
    def deco(fn):
        def wrapper(*a,**k):
            try: return fn(*a,**k)
            except Exception as e:
                RESULTS.append((f"{name}: crashed",False)); print(f"FAIL {name}: crashed -> {type(e).__name__}: {str(e)[:300]}",flush=True)
        return wrapper
    return deco
def login(page,email=ADMIN[0],pw=ADMIN[1]):
    page.goto(BASE+"/admin/login",wait_until="load"); page.fill("input[name=email]",email); page.fill("input[name=password]",pw)
    page.click("button:has-text('Sign in')")
def summary():
    bad=[n for n,o in RESULTS if not o]; print(f"\n{len(RESULTS)-len(bad)}/{len(RESULTS)} passed"); 
    if bad: print("FAILED:",bad)
