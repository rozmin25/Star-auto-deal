import sys, subprocess, os; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
ENV={**os.environ,"DATABASE_URL":"postgresql://sad:sadpass@localhost:5432/star_auto_deal"}
def reset(email,pw):
    r=subprocess.run(["npx","tsx","prisma/reset-admin-password.ts"],cwd="/home/claude/run",env={**ENV,"ADMIN_EMAIL":email,"NEW_ADMIN_PASSWORD":pw},capture_output=True,text=True,timeout=120)
    return r.returncode,(r.stdout+r.stderr).strip().split("\n")[-1]
NEW="my-showroom-opens-at-ten-am"
q('delete from "RateLimit"'); q('delete from "Session"')
h0=q("select \"passwordHash\" from \"User\" where email='admin@test.local'")
rc,msg=reset("admin@test.local","password12345678"); chk("reset tool refuses a weak password and changes nothing", rc!=0 and "rejected" in msg and q("select \"passwordHash\" from \"User\" where email='admin@test.local'")==h0, msg)
rc,msg=reset("nobody@test.local",NEW); chk("reset tool refuses an unknown email", rc!=0 and "No user" in msg, msg)
rc,msg=reset("",NEW); chk("reset tool refuses missing input", rc!=0 and "Set ADMIN_EMAIL" in msg, msg)
with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"])
    c=b.new_context(); pg=c.new_page(); login(pg); pg.wait_for_url("**/admin",timeout=30000)
    # lock the owner out as well
    c2=b.new_context(); p2=c2.new_page()
    for i in range(6):
        p2.goto(BASE+"/admin/login",wait_until="load"); p2.fill("input[name=email]","admin@test.local"); p2.fill("input[name=password]","forgotten-pass-%d"%i); p2.click("button:has-text('Sign in')"); p2.wait_for_timeout(900)
    chk("(setup) the owner is locked out after repeated wrong guesses", "Too many sign-in attempts" in p2.inner_text("main"))
    rc,msg=reset("admin@test.local",NEW); chk("reset tool succeeds and reports sessions + lockouts cleared", rc==0 and "Password updated" in msg and "signed out" in msg, msg)
    pg.goto(BASE+"/admin/cars",wait_until="load"); chk("the old signed-in session was ended", "/admin/login" in pg.url, pg.url)
    chk("new hash is argon2id and differs from the old one", q("select \"passwordHash\" from \"User\" where email='admin@test.local'").startswith("$argon2id$") and q("select \"passwordHash\" from \"User\" where email='admin@test.local'")!=h0)
    p2.goto(BASE+"/admin/login",wait_until="load"); p2.fill("input[name=email]","admin@test.local"); p2.fill("input[name=password]",ADMIN[1]); p2.click("button:has-text('Sign in')"); p2.wait_for_timeout(1500)
    chk("the old password no longer works (and the lockout is gone, so this is a normal failure)", "Incorrect email or password" in p2.inner_text("main"))
    p2.fill("input[name=password]",NEW); p2.click("button:has-text('Sign in')"); p2.wait_for_url("**/admin",timeout=30000); chk("the owner can sign in immediately with the new password", True)
    b.close()
rc,msg=reset("admin@test.local",ADMIN[1]); chk("(cleanup) original test password restored", rc==0, msg)
summary()
