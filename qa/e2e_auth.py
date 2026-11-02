import sys; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *

with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"])

    @section("unauth")
    def unauth():
        ctx=b.new_context(); pg=ctx.new_page()
        for path in ["/admin","/admin/cars","/admin/cars/new","/admin/enquiries","/admin/settings/hours","/admin/account"]:
            r=ctx.request.get(BASE+path,max_redirects=0)
            chk(f"unauthenticated GET {path} -> redirect to login", r.status in (302,303,307,308) and "/admin/login" in r.headers.get("location",""), f"{r.status} {r.headers.get('location')}")
        carid=q('select id from "Car" limit 1')
        r=ctx.request.post(f"{BASE}/api/admin/cars/{carid}/images",headers={"Origin":BASE},multipart={"file":{"name":"a.jpg","mimeType":"image/jpeg","buffer":open("/tmp/fx/a.jpg","rb").read()}})
        chk("unauthenticated image upload -> 401",r.status==401,r.status)
        chk("upload 401 body is friendly JSON (no stack/paths)", "stack" not in r.text() and "/home" not in r.text() and r.json().get("ok") is False)
        r=ctx.request.post(f"{BASE}/api/admin/cars/{carid}/images",multipart={"file":{"name":"a.jpg","mimeType":"image/jpeg","buffer":b"x"}})
        chk("upload without Origin header -> 403",r.status==403,r.status)
        chk("no image row was created by unauthenticated upload", q('select count(*) from "CarImage"')=="0")
        h=ctx.request.get(BASE+"/admin/login").headers
        chk("admin pages send no-store + noindex", "no-store" in h.get("cache-control","") and "noindex" in h.get("x-robots-tag",""), str(h))
        ctx.close()
    unauth()

    @section("login")
    def logins():
        ctx=b.new_context(); pg=ctx.new_page()
        login(pg,"admin@test.local","wrong-password-xx"); pg.wait_for_timeout(1500)
        m1=pg.locator("[role=alert]").first.inner_text() if pg.locator("[role=alert]").count() else ""
        pg.reload(); login(pg,"nobody@test.local","wrong-password-xx"); pg.wait_for_timeout(1500)
        m2=pg.locator("[role=alert]").first.inner_text() if pg.locator("[role=alert]").count() else ""
        chk("wrong password shows generic error",m1=="Incorrect email or password.",m1)
        chk("unknown email shows the SAME error (no account enumeration)",m1==m2,m2)
        chk("still on login page after failures","/admin/login" in pg.url)
        chk("failed logins create no sessions", q('select count(*) from "Session"')=="0")
        login(pg); pg.wait_for_url("**/admin",timeout=20000)
        chk("valid login reaches dashboard", pg.get_by_role("heading",name="Dashboard").is_visible())
        ck={c["name"]:c for c in ctx.cookies()}
        sc=ck.get("__Host-sad_session")
        chk("production cookie: __Host- prefix, HttpOnly, Secure, SameSite=Lax, path=/", sc and sc["httpOnly"] and sc["secure"] and sc["sameSite"]=="Lax" and sc["path"]=="/", str(list(ck)))
        chk("cookie not readable from JavaScript", "sad_session" not in pg.evaluate("document.cookie"))
        stored=q('select "tokenHash" from "Session" limit 1')
        chk("raw token is NOT stored in DB (only a hash)", sc and stored and stored!=sc["value"] and sc["value"] not in stored)
        chk("password stored as argon2id hash", q('select "passwordHash" from "User" limit 1').startswith("$argon2id$"))
        chk("session expires in ~7 days", q("select (\"expiresAt\" > now()+interval '6 days 23 hours') and (\"expiresAt\" < now()+interval '7 days 1 hour') from \"Session\" limit 1")=="t")
        pg.goto(BASE+"/admin/login"); pg.wait_for_url("**/admin",timeout=10000)
        chk("visiting login while signed in redirects to dashboard", pg.url.rstrip("/").endswith("/admin"))
        # dashboard content
        pg.goto(BASE+"/admin"); body=pg.inner_text("body")
        for t in ["Total cars","Available cars","Sold cars","Featured cars","New enquiries","Follow-ups"]: chk(f"dashboard shows '{t}'",t in body)
        chk("dashboard setup checklist flags placeholder contact details","Add your real phone number" in body and "Remove the 4 demo cars" in body)
        chk("sidebar has all required sections", all(t in pg.inner_text("aside") for t in ["Dashboard","All cars","Add car","New","Contacted","Follow-up","Closed","Homepage settings","Business information","Contact information","Social links","Business hours","Change password","Log out"]))
        # logout
        pg.click("aside button:has-text('Log out')"); pg.wait_for_url("**/admin/login",timeout=15000)
        chk("logout lands on login", True)
        chk("logout deletes the session row", q('select count(*) from "Session"')=="0")
        r=ctx.request.get(BASE+"/admin",max_redirects=0)
        chk("after logout /admin redirects to login", r.status in (302,303,307,308))
        # expired session
        login(pg); pg.wait_for_url("**/admin",timeout=20000)
        q("update \"Session\" set \"expiresAt\"=now()-interval '1 minute'")
        pg.goto(BASE+"/admin/cars",wait_until="load")
        chk("expired session is rejected server-side (cookie still present)", "/admin/login" in pg.url, pg.url)
        chk("expired session row is cleaned up", q('select count(*) from "Session"')=="0")
        # tampered / garbage cookie
        ctx.clear_cookies(); ctx.add_cookies([{"name":"__Host-sad_session","value":"garbage-token","domain":"127.0.0.1","path":"/","secure":True,"httpOnly":True,"sameSite":"Lax"}]); 
        r=ctx.request.get(BASE+"/admin/cars",max_redirects=0)
        chk("forged cookie value is rejected", r.status in (302,303,307,308) and "login" in r.headers.get("location",""), r.status)
        ctx.close()
    logins()
    b.close()
summary()
