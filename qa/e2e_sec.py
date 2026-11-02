import sys, time, json, subprocess; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
LEAK=re.compile(r"(/home/|/mnt/|node_modules|PrismaClient|Prisma\.|ECONNREFUSED|postgres(ql)?://|at [A-Za-z_.<>]+ \(|\.tsx?:\d+|stack trace|sad:sadpass|AUTH_SECRET|syntax error at|violates (foreign|unique|check)|does not exist|P20[0-9]{2}\b)",re.I)
def rl(): q('delete from "RateLimit"')
def dbs(): return int(q('select count(*) from "Session"'))
ATTACK="http://127.0.0.1:8099"
def attacker_page(ctx, html):
    pg=ctx.new_page(); pg.route(ATTACK+"/**", lambda r: r.fulfill(status=200, content_type="text/html", body=html)); return pg

with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"])
    pub=b.new_context(viewport={"width":1280,"height":900})
    slug=q("select slug from \"Car\" where \"isDemo\" limit 1"); cid=q("select id from \"Car\" limit 1")

    @section("headers")
    def headers():
        paths=["/","/cars","/cars/"+slug,"/contact","/about","/privacy","/admin/login","/this-page-does-not-exist","/api/health"]
        want={"x-frame-options":"DENY","x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin","cross-origin-opener-policy":"same-origin"}
        for path in paths:
            r=pub.request.get(BASE+path); h=r.headers
            ok=all(h.get(k)==v for k,v in want.items()) and "camera=()" in h.get("permissions-policy","") and "max-age=63072000" in h.get("strict-transport-security","") and "x-powered-by" not in h
            chk(f"security headers + HSTS present, no X-Powered-By: {path}", ok, str({k:h.get(k) for k in list(want)+['strict-transport-security','x-powered-by']}))
        h1=pub.request.get(BASE+"/").headers.get("content-security-policy",""); h2=pub.request.get(BASE+"/").headers.get("content-security-policy","")
        n1=re.search(r"nonce-([^']+)",h1); n2=re.search(r"nonce-([^']+)",h2)
        chk("CSP on pages: strict script policy, frame-ancestors none, object-src none, no unsafe-inline/eval for scripts", h1 and "frame-ancestors 'none'" in h1 and "object-src 'none'" in h1 and not re.search(r"script-src[^;]*unsafe",h1))
        chk("CSP nonce is fresh on every response", n1 and n2 and n1.group(1)!=n2.group(1))
        r=pub.request.get(BASE+"/admin/login"); chk("admin pages are no-store + noindex", "no-store" in r.headers.get("cache-control","") and "noindex" in r.headers.get("x-robots-tag",""))
        chk("robots.txt disallows /admin and /api", "Disallow: /admin" in pub.request.get(BASE+"/robots.txt").text() and "Disallow: /api" in pub.request.get(BASE+"/robots.txt").text())
        chk("public browsing sets no cookies at all (no tracking)", pub.cookies()==[] )
    headers()

    @section("csp-browser")
    def csp():
        ctxb=b.new_context(); pg=ctxb.new_page(); viol=[]; cons=[]
        pg.add_init_script("window.__v=[];document.addEventListener('securitypolicyviolation',e=>window.__v.push(e.violatedDirective+'|'+e.blockedURI))")
        pg.on("console",lambda m: cons.append(m.text) if m.type in("error","warning") else None)
        urls=["/","/cars","/cars/"+slug,"/contact","/about","/privacy","/terms","/no-such-page"]
        for u in urls:
            pg.goto(BASE+u,wait_until="load"); pg.wait_for_timeout(700)
            v=[x for x in pg.evaluate("window.__v") if "fonts.gstatic" not in x]
            chk(f"no CSP violations on {u} (page works under the strict policy)", not v, str(v))
        pg.goto(BASE+"/cars/"+slug,wait_until="load"); pg.get_by_role("button",name="Enquire Now").click(); pg.wait_for_timeout(500)
        chk("React hydrates under CSP (Enquire Now opens the form)", pg.locator("textarea[name=message]").count()==1)
        # Markup-injection style attacks (what XSS looks like when an attacker controls HTML, not JS): all must be refused.
        pg.evaluate("""()=>{const i=document.createElement('img');i.src='x';i.setAttribute('onerror','window.__pwn2=1');document.body.appendChild(i);
          const a=document.createElement('a');a.href='javascript:window.__pwn3=1';document.body.appendChild(a);a.click();}""")
        pg.wait_for_timeout(600)
        v=pg.evaluate("window.__v")
        chk("inline event handler and javascript: URL are BLOCKED by CSP (violations reported)", pg.evaluate("[window.__pwn2,window.__pwn3]")==[None,None] and any("script-src-attr" in x for x in v) and any("script-src-elem" in x and "inline" in x for x in v), f"{pg.evaluate('[window.__pwn2,window.__pwn3]')} {v}")
        pg.evaluate("()=>{document.open();document.write('<script>window.__pwn1=1<\\/script><p id=marker>written</p>');document.close();}")
        pg.wait_for_timeout(600)
        chk("a parser-inserted inline <script> (the classic XSS payload) is BLOCKED", pg.evaluate("window.__pwn1")is None and pg.evaluate("!!document.getElementById('marker')"))
        ctxb.close()
        a=b.new_context(); ap=a.new_page(); ap.on("console",lambda m: cons.append(m.text))
        login(ap); ap.wait_for_url("**/admin",timeout=30000); ap.add_init_script("window.__v=[];document.addEventListener('securitypolicyviolation',e=>window.__v.push(e.violatedDirective+'|'+e.blockedURI))")
        for u in ["/admin","/admin/cars","/admin/cars/new","/admin/enquiries","/admin/settings/hours","/admin/account"]:
            ap.goto(BASE+u,wait_until="load"); ap.wait_for_timeout(500)
            v=[x for x in ap.evaluate("window.__v") if "fonts.gstatic" not in x]; chk(f"no CSP violations on {u}", not v, str(v))
        ap.goto(BASE+"/admin/cars/new",wait_until="load"); ap.set_input_files("input[aria-label='Choose photos']","/tmp/fx/a.jpg"); ap.wait_for_selector("img[alt^='Selected photo']",timeout=20000)
        chk("admin photo preview (blob: image) works under CSP", ap.evaluate("[...document.querySelectorAll('img[alt^=\"Selected photo\"]')].every(i=>i.naturalWidth>0)"))
        a.close()
    csp()

    @section("csrf")
    def csrf():
        q('delete from "Session"'); rl(); ctxv=b.new_context(); v=ctxv.new_page(); login(v); v.wait_for_url("**/admin",timeout=30000)
        n_sess=dbs(); html0=v.evaluate("fetch('/admin').then(r=>r.text())"); form=[(m,"") for m in re.findall(r'name="(\$ACTION_ID_[^"]+)"',html0)][:1]
        chk("(setup) logout form exposes a server-action id", any(n.startswith("$ACTION") for n,_ in form), str(form))
        inputs="".join(f'<input type="hidden" name="{n}" value="{val}">' for n,val in form)
        html=f'<html><body><form id=f method=POST action="{BASE}/admin" enctype="multipart/form-data">{inputs}</form><script>f.submit()</script></body></html>'
        atk=attacker_page(ctxv,html); atk.goto(ATTACK+"/attack.html",wait_until="load"); atk.wait_for_timeout(2500)
        chk("CSRF: forged cross-origin server-action POST (victim's cookie IS sent) is REJECTED", dbs()==n_sess, f"sessions {n_sess}->{dbs()} url={atk.url}")
        # upload endpoint
        html2=f'''<html><body><script>const fd=new FormData();fd.set('file',new File([new Uint8Array([255,216,255,224,0,0])],'a.jpg',{{type:'image/jpeg'}}));
          fetch('{BASE}/api/admin/cars/{cid}/images',{{method:'POST',body:fd,credentials:'include',mode:'no-cors'}}).then(()=>window.done=1).catch(()=>window.done=2)</script></body></html>'''
        atk2=attacker_page(ctxv,html2); atk2.goto(ATTACK+"/attack2.html",wait_until="load"); atk2.wait_for_function("window.done",timeout=10000)
        chk("CSRF: forged cross-origin photo upload is rejected (no DB row)", q('select count(*) from "CarImage"')=="0")
        # CORS: attacker cannot READ admin API responses
        html3=f'<html><body><script>fetch("{BASE}/api/health",{{credentials:"include"}}).then(r=>r.text()).then(t=>window.res="READ:"+t).catch(e=>window.res="BLOCKED")</script></body></html>'
        atk3=attacker_page(ctxv,html3); atk3.goto(ATTACK+"/attack3.html",wait_until="load"); atk3.wait_for_function("window.res",timeout=10000)
        chk("CORS: another site cannot read responses (no Access-Control-Allow-Origin)", atk3.evaluate("window.res")=="BLOCKED" and "access-control-allow-origin" not in pub.request.get(BASE+"/api/health").headers)
        # control: same-origin submission works
        v.click("aside button:has-text('Log out')"); v.wait_for_url("**/admin/login",timeout=20000)
        chk("control: the same logout works when submitted from the real site", dbs()==n_sess-1)
        # clickjacking
        rl(); html4=f'<html><body><iframe id=fr src="{BASE}/admin/login" width=600 height=400></iframe></body></html>'
        atk4=attacker_page(ctxv,html4); atk4.goto(ATTACK+"/frame.html",wait_until="load"); atk4.wait_for_timeout(2500)
        fr=[f for f in atk4.frames if f!=atk4.main_frame]
        chk("clickjacking: the site cannot be embedded in another site's iframe", (not fr) or fr[0].url.startswith("chrome-error") or fr[0].url=="about:blank" or "Sign in" not in (fr[0].content() if True else ""), str([f.url for f in fr]))
        ctxv.close()
    csrf()

    @section("login-protection")
    def logins():
        rl(); c=b.new_context(); pg=c.new_page(); open("/tmp/next_log_marker","w").write("x")
        def attempt(pw,email="admin@test.local"):
            pg.goto(BASE+"/admin/login",wait_until="load"); pg.fill("input[name=email]",email); pg.fill("input[name=password]",pw); pg.click("button:has-text('Sign in')"); pg.wait_for_timeout(1300)
            return pg.inner_text("main")
        msgs=[attempt("wrong-password-%d"%i) for i in range(5)]
        chk("first 5 wrong passwords get the normal error", all("Incorrect email or password" in m for m in msgs))
        m=attempt(ADMIN[1])
        chk("6th attempt is BLOCKED even with the CORRECT password (brute-force lockout)", "Too many sign-in attempts" in m and "/admin/login" in pg.url, m[:120])
        chk("lockout counters are hashed (no raw email/IP in the database)", int(q("select count(*) from \"RateLimit\" where key like '%admin@test%' or key like '%127.0.0.1%'"))==0)
        # another account is not locked by that pair (different email) but shares the IP counter
        m2=attempt("whatever-pass-1","someone@else.test"); chk("a different account name is still evaluated normally", "Incorrect email or password" in m2, m2[:100])
        # time passes -> lockout lifts
        q("update \"RateLimit\" set \"resetAt\"=now()-interval '1 minute' where key like 'login:%'")
        attempt(ADMIN[1]); pg.wait_for_url("**/admin",timeout=20000); chk("after the window passes the owner can sign in again", True)
        # successful login clears the pair counter
        pg.goto(BASE+"/admin"); pg.click("aside button:has-text('Log out')"); pg.wait_for_url("**/admin/login",timeout=20000)
        for i in range(3): attempt("bad-pass-xyz-%d"%i)
        attempt(ADMIN[1]); pg.wait_for_url("**/admin",timeout=20000); pg.click("aside button:has-text('Log out')"); pg.wait_for_url("**/admin/login",timeout=20000)
        ms=[attempt("bad-pass-abc-%d"%i) for i in range(4)]
        chk("a successful sign-in resets the failure counter (no accidental lockout)", all("Incorrect" in x for x in ms), str([x[:40] for x in ms]))
        # per-IP flood with many different accounts
        rl()
        res=[attempt("flood-pass-1","user%d@flood.test"%i) for i in range(22)]
        chk("per-visitor flood protection: 21st attempt across many accounts is blocked", "Too many sign-in attempts" in res[-1] and "Too many" not in res[10], res[-1][:100])
        log=open("/tmp/next.log").read()
        chk("server log records failed/blocked logins WITHOUT emails, passwords or raw IPs", '"event":"login_failed"' in log and '"event":"login_blocked"' in log and "admin@test.local" not in log and "wrong-password" not in log and ADMIN[1] not in log and "flood-pass" not in log)
        c.close(); rl()
    logins()

    @section("sessions")
    def sessions():
        q('delete from "Session"'); rl(); c=b.new_context(); pg=c.new_page(); login(pg); pg.wait_for_url("**/admin",timeout=30000)
        tok1=[x for x in c.cookies() if x["name"].endswith("sad_session")][0]["value"]
        q("update \"Session\" set \"lastUsedAt\"=now()-interval '13 hours'")
        pg.goto(BASE+"/admin/cars",wait_until="load")
        chk("idle timeout: session unused for 13 h is rejected", "/admin/login" in pg.url, pg.url)
        chk("idle session row is deleted server-side", dbs()==0)
        rl(); login(pg); pg.wait_for_url("**/admin",timeout=30000); tok2=[x for x in c.cookies() if x["name"].endswith("sad_session")][0]["value"]
        chk("every sign-in issues a brand-new random token (no fixation)", tok1!=tok2 and len(tok2)>=40)
        q("update \"Session\" set \"lastUsedAt\"=now()-interval '10 minutes'"); pg.goto(BASE+"/admin/cars",wait_until="load")
        chk("activity refreshes lastUsedAt (sliding idle window)", q("select \"lastUsedAt\" > now()-interval '2 minutes' from \"Session\"")=="t")
        # open-redirect: next param ignored
        pg.click("aside button:has-text('Log out')"); pg.wait_for_url("**/admin/login",timeout=20000); rl()
        pg.goto(BASE+"/admin/login?next=https://evil.example&redirect=//evil.example&returnTo=https://evil.example"); pg.fill("input[name=email]",ADMIN[0]); pg.fill("input[name=password]",ADMIN[1]); pg.click("button:has-text('Sign in')")
        pg.wait_for_url("**/admin",timeout=30000); chk("no open redirect after sign-in (next/redirect params are ignored)", pg.url.startswith(BASE+"/admin") and "evil" not in pg.url)
        c.close(); rl()
    sessions()

    @section("password-policy")
    def pwpolicy():
        rl(); c=b.new_context(); pg=c.new_page(); login(pg); pg.wait_for_url("**/admin",timeout=30000); pg.goto(BASE+"/admin/account",wait_until="load")
        def change(new, cur=ADMIN[1]):
            pg.fill("input[name=currentPassword]",cur); pg.fill("input[name=newPassword]",new); pg.fill("input[name=confirmPassword]",new); pg.click("button:has-text('Change password')"); pg.wait_for_timeout(2200); return pg.inner_text("main")
        for pw,expect in [("password12345678","too common"),("StarAutoDeal-2026-ok","business name"),("testowner-secret-99","email|name"),("aaaaaaaaaaaaaaaa","repetitive")]:
            m=change(pw); chk(f"weak password refused ({pw}): {expect}", re.search(expect,m) is not None, m[-160:])
        chk("password unchanged after weak-password attempts", q("select \"passwordHash\" from \"User\" where email='admin@test.local'").startswith("$argon2id$"))
        rl(); 
        for i in range(5): change("correct horse battery staple 99", cur="wrong-current-%d"%i)
        m=change("correct horse battery staple 99", cur=ADMIN[1])
        chk("change-password is rate limited (6th attempt blocked even with right password)", "Too many attempts" in m, m[-160:])
        c.close(); rl()
    pwpolicy()

    @section("injection")
    def inj():
        q('delete from "Session"'); rl(); before=(q('select count(*) from "Car"'),q('select count(*) from "User"'),q('select count(*) from "BusinessSettings"'))
        payloads=["' OR 1=1;--","'; DROP TABLE \"Car\";--","\" OR \"\"=\"","1; SELECT pg_sleep(5)--","%27%20UNION%20SELECT%20passwordHash%20FROM%20User--","<script>alert(1)</script>","../../etc/passwd","\x00","${7*7}","{{7*7}}"]
        bad=[]
        for pl in payloads:
            for param in ["q","make","model","bodyType","fuelType","location","sort","page","minPrice","maxYear","availability"]:
                t0=time.time(); r=pub.request.get(BASE+"/cars",params={param:pl}); el=time.time()-t0
                if r.status>=500 or LEAK.search(r.text()) or el>4: bad.append((param,pl,r.status,round(el,1)))
        chk(f"SQL/NoSQL/template injection payloads across {len(payloads)*11} filter requests: no errors, leaks or delays", not bad, str(bad[:3]))
        chk("tables intact after injection attempts", (q('select count(*) from "Car"'),q('select count(*) from "User"'),q('select count(*) from "BusinessSettings"'))==before)
        for u in ["/cars/%00","/cars/abc%00def","/cars?q=%00%00&make=%00"]:
            r=pub.request.get(BASE+u); bad.append((u,r.status)) if r.status>=500 else None
        chk("NUL bytes in URLs/slugs/filters give clean 200/404, never a 500", not [x for x in bad if isinstance(x[0],str) and x[0].startswith("/")], str(bad[:3]))
        r=pub.request.get(BASE+"/cars?q=%3Cscript%3Ealert(1)%3C/script%3E"); chk("reflected XSS: search text is escaped in the page", "<script>alert(1)</script>" not in r.text())
        weird=["/cars?page=1&page=2","/cars?page=999999999999","/cars?minPrice=1e999","/cars?make[]=a&make[]=b","/cars?q="+"A"*5000,"/cars?sort[]=x","/cars?page=-1","/cars?maxMileage=NaN"]
        chk("parameter pollution / absurd values handled gracefully", all(pub.request.get(BASE+w).status<500 for w in weird))
        # SQLi in login + enquiry via UI
        c=b.new_context(); pg=c.new_page(); pg.goto(BASE+"/admin/login",wait_until="load"); pg.fill("input[name=email]","admin@test.local' OR '1'='1"); pg.fill("input[name=password]","' OR '1'='1"); pg.click("button:has-text('Sign in')"); pg.wait_for_timeout(1500)
        chk("SQL injection in the login form does not sign anyone in", "/admin/login" in pg.url and dbs()==0)
        pg.goto(BASE+"/contact",wait_until="load"); pg.wait_for_timeout(2000); pg.fill("input[name=customerName]","Robert'); DROP TABLE \"Enquiry\";--"); pg.fill("input[name=phone]","+91 98765 43210"); pg.fill("textarea[name=message]","'; DELETE FROM \"Car\";-- hello"); pg.click("form button[type=submit]"); pg.wait_for_selector("text=Thank you",timeout=20000)
        chk("SQL in enquiry fields is stored as inert text; tables survive", q('select count(*) from "Enquiry" where "customerName" like $$Robert%$$')=="1" and q('select count(*) from "Car"')==before[0])
        pg.goto(BASE+"/contact",wait_until="load"); pg.wait_for_timeout(2000); pg.fill("input[name=customerName]","Nul Tester"); pg.fill("input[name=phone]","+91 98765 43211"); pg.fill("textarea[name=message]","hello\x00world null byte"); pg.click("form button[type=submit]"); pg.wait_for_selector("text=Thank you",timeout=20000)
        chk("NUL byte inside an enquiry message is stripped, enquiry saved normally", q("select message from \"Enquiry\" where \"customerName\"='Nul Tester'")=="helloworld null byte")
        q('delete from "Enquiry"'); c.close(); rl()
    inj()

    @section("mass-assignment")
    def mass():
        rl(); c=b.new_context(); pg=c.new_page(); login(pg); pg.wait_for_url("**/admin",timeout=30000); pg.goto(BASE+"/admin/cars/new",wait_until="load")
        for k,v in dict(make="Massmake",model="Probe",year="2024",price="1000000",mileage="10",registrationYear="2024").items(): pg.fill(f"input[name={k}]",v)
        pg.select_option("select[name=fuelType]","Petrol"); pg.select_option("select[name=transmission]","Manual"); pg.select_option("select[name=bodyType]","SUV")
        pg.evaluate("""()=>{const f=document.querySelector('form');for(const [n,v] of [['isDemo','true'],['slug','hacked-slug'],['id','evil-id'],['createdAt','2000-01-01'],['role','ADMIN']]){const i=document.createElement('input');i.type='hidden';i.name=n;i.value=v;f.appendChild(i)}}""")
        pg.click("button:has-text('Save car')"); pg.wait_for_url("**/admin/cars/*/edit?created=1*",timeout=60000)
        row=q("select \"isDemo\"||'|'||slug||'|'||(id='evil-id')||'|'||(\"createdAt\" > now()-interval '1 day') from \"Car\" where make='Massmake'")
        chk("mass assignment ignored on car create (isDemo/slug/id/createdAt cannot be set)", row=="false|2024-massmake-probe|false|true", row)
        q("delete from \"Car\" where make='Massmake'")
        v=c.new_page(); v.goto(BASE+"/contact",wait_until="load"); v.wait_for_timeout(2000)
        v.evaluate("""()=>{const f=document.querySelector('main form');for(const [n,val] of [['status','CLOSED'],['emailSentAt','2020-01-01'],['id','evil-enq'],['createdAt','2001-01-01']]){const i=document.createElement('input');i.type='hidden';i.name=n;i.value=val;f.appendChild(i)}}""")
        v.fill("input[name=customerName]","Mass Probe"); v.fill("input[name=phone]","+91 98765 43210"); v.fill("textarea[name=message]","testing mass assignment"); v.click("form button[type=submit]"); v.wait_for_selector("text=Thank you",timeout=20000)
        row=q("select status||'|'||(\"emailSentAt\" is null)||'|'||(id='evil-enq')||'|'||(\"createdAt\" > now()-interval '1 day') from \"Enquiry\" where \"customerName\"='Mass Probe'")
        chk("mass assignment ignored on public enquiry (status/id/emailSentAt/createdAt)", row=="NEW|true|false|true", row)
        q('delete from "Enquiry"'); c.close(); rl()
    mass()

    @section("exposure")
    def exposure():
        for path in ["/.env","/.env.local","/.git/config","/package.json","/prisma/schema.prisma","/src/lib/db.ts","/next.config.ts","/.next/BUILD_ID","/.next/server/app/page.js","/node_modules/next/package.json","/README.md","/tsconfig.json"]:
            r=pub.request.get(BASE+path); chk(f"not exposed: {path}", r.status in (404,403) and "AUTH_SECRET" not in r.text() and "DATABASE_URL" not in r.text(), str(r.status))
        for path in ["/api/local-uploads/..%2f..%2f.env","/api/local-uploads/%2e%2e%2fpackage.json","/api/local-uploads/"+"a"*32+".jpg","/api/local-uploads/..%5c..%5cpackage.json"]:
            chk(f"path traversal blocked: {path[:48]}", pub.request.get(BASE+path).status==404)
        for m,path in [("DELETE","/api/admin/cars/x/images"),("PUT","/api/admin/cars/x/images"),("PATCH","/api/admin/cars/x/images"),("GET","/api/admin/cars/x/images"),("POST","/api/health")]:
            r=pub.request.fetch(BASE+path,method=m); chk(f"wrong HTTP method refused: {m} {path}", r.status==405, str(r.status))
        r=pub.request.get(BASE+"/cars/%E0%A4%A"); chk("malformed URL encoding handled without a leak", r.status in (400,404) and not LEAK.search(r.text()), str(r.status))
        r=pub.request.get(BASE+"/cars/"+"x"*3000); chk("absurdly long slug -> clean 404", r.status==404 and not LEAK.search(r.text()))
        c=b.new_context(); pg=c.new_page(); login(pg); pg.wait_for_url("**/admin",timeout=30000)
        r=pg.evaluate("""async(cid)=>{const r=await fetch('/api/admin/cars/'+cid+'/images',{method:'POST',headers:{'content-type':'multipart/form-data'},body:'garbage'});return {s:r.status,t:await r.text()}}""",cid)
        chk("malformed multipart upload -> friendly JSON error, no stack/paths", r["s"] in (400,500) and not LEAK.search(r["t"]) and "ok" in r["t"], str(r))
        r=pg.evaluate("""async()=>{const r=await fetch('/admin/cars/not-a-real-id/edit');return {s:r.status,t:await r.text()}}"""); chk("admin page for a nonexistent car -> 404 page without leaks", r["s"]==404 and not LEAK.search(r["t"]))
        r=pg.evaluate("""async()=>{const r=await fetch('/admin/cars/%00/edit');return {s:r.status,t:await r.text()}}"""); chk("admin page with a NUL-byte id -> clean 404", r["s"]==404 and not LEAK.search(r["t"]), str(r["s"]))
        c.close(); rl()
    exposure()

    @section("db-outage")
    def outage():
        subprocess.run(["pg_ctlcluster","16","main","stop","-m","immediate"],capture_output=True); time.sleep(2)
        try:
            leaks=[]
            for path in ["/","/cars","/cars/"+slug,"/contact","/admin/login","/api/health"]:
                r=pub.request.get(BASE+path,timeout=40000); t=r.text()
                if LEAK.search(t) or "prisma" in t.lower() or "5432" in t: leaks.append((path,r.status))
            chk("database outage: no page leaks DB errors, hostnames, paths or stack traces", not leaks, str(leaks))
            r=pub.request.get(BASE+"/api/health"); chk("health endpoint reports a bare error status during an outage", r.status>=500 and r.json()=={"status":"error"}, f"{r.status} {r.text()[:80]}")
            pg=pub.new_page(); pg.goto(BASE+"/cars",wait_until="load"); body=pg.inner_text("body")
            chk("customers see a friendly message during an outage", "wrong" in body.lower() or "try again" in body.lower() or "no cars" in body.lower(), body[:150])
            pg.close()
        finally:
            subprocess.run(["pg_ctlcluster","16","main","start"],capture_output=True); time.sleep(4)
        chk("site recovers by itself when the database returns", pub.request.get(BASE+"/api/health").status==200)
    outage()
    b.close()
summary()
