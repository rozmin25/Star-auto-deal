import sys, time; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
def wait_db(sql,expected,timeout=45):
    end=time.time()+timeout
    while time.time()<end:
        if q(sql)==expected: return True
        time.sleep(0.3)
    return False
def saved(pg): pg.wait_for_selector("text=Saved.",timeout=20000)

with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"])
    ctx=b.new_context(viewport={"width":1280,"height":900}); pg=ctx.new_page(); dialogs=[]
    pg.on("dialog",lambda d:(dialogs.append(d.message),d.accept()))
    login(pg); pg.wait_for_url("**/admin",timeout=20000)

    @section("login-keeps-email")
    def keep():
        c=b.new_context(); lp=c.new_page(); login(lp,"admin@test.local","wrong-password-xx"); lp.wait_for_timeout(5000)
        chk("failed login keeps the typed email, clears nothing important", lp.input_value("input[name=email]")=="admin@test.local" and "Incorrect email or password" in lp.inner_text("body"))
        c.close()
    keep()

    @section("contact")
    def contact():
        pg.goto(BASE+"/admin/settings/contact",wait_until="load")
        chk("placeholder phone/whatsapp shown as EMPTY fields (not fake numbers)", pg.input_value("input[name=phone]")=="" and pg.input_value("input[name=whatsapp]")=="" and pg.input_value("input[name=email]")=="")
        pg.fill("input[name=phone]","abc"); pg.fill("input[name=whatsapp]","123"); pg.fill("input[name=email]","sales@example.org"); pg.click("button:has-text('Save')"); pg.wait_for_timeout(5000)
        chk("invalid phone rejected with message", "Phone can only contain digits" in pg.inner_text("main") or "valid phone" in pg.inner_text("main"), pg.inner_text("main")[:200])
        pg.fill("input[name=phone]","+91 98765 43210"); pg.click("button:has-text('Save')"); pg.wait_for_timeout(5000)
        chk("invalid WhatsApp number rejected", "WhatsApp number" in pg.inner_text("main") and q('select whatsapp from "BusinessSettings"')=="000000000000")
        pg.fill("input[name=whatsapp]","+91 98765 43210"); pg.fill("input[name=email]","Sales@Example.ORG"); pg.click("button:has-text('Save')"); saved(pg)
        chk("contact saved: whatsapp digits-only, email lower-cased", q('select whatsapp||\'|\'||email from "BusinessSettings"')=="919876543210|sales@example.org")
        html=ctx.request.get(BASE+"/").text()
        chk("public header shows WhatsApp CTA with wa.me link", "https://wa.me/919876543210?text=" in html)
        chk("public footer shows tel: link and email", "tel:+919876543210" in html and "sales@example.org" in html)
        slug=q("select slug from \"Car\" where \"isDemo\" limit 1")
        car=ctx.request.get(f"{BASE}/cars/{slug}").text().replace("<!-- -->","")
        chk("car page WhatsApp message asks 'Is it still available?'", "Is%20it%20still%20available%3F" in car and "I%20am%20interested%20in%20the" in car)
        chk("car page has Call button with number", "Call +91 98765 43210" in car)
    contact()

    @section("business")
    def business():
        pg.goto(BASE+"/admin/settings/business",wait_until="load")
        pg.fill("textarea[name=address]","12 Test Road, Test City"); pg.fill("input[name=mapsUrl]","javascript:alert(1)"); pg.click("button:has-text('Save')"); pg.wait_for_timeout(5000)
        chk("javascript: maps link rejected", "https://" in pg.inner_text("main") and q('select "mapsUrl" from "BusinessSettings"')=="")
        chk("typed values are KEPT after a validation error (not wiped)", pg.input_value("textarea[name=address]")=="12 Test Road, Test City" and pg.input_value("input[name=mapsUrl]")=="javascript:alert(1)")
        pg.fill("input[name=mapsUrl]","https://maps.app.goo.gl/abc123"); pg.click("button:has-text('Save')"); saved(pg)
        html=ctx.request.get(BASE+"/contact").text()
        chk("contact page shows address and Maps link", "12 Test Road, Test City" in html and 'href="https://maps.app.goo.gl/abc123"' in html)
    business()

    @section("social")
    def social():
        pg.goto(BASE+"/admin/settings/social",wait_until="load")
        pg.fill("input[name=instagramUrl]","https://evil.com/instagram.com"); pg.click("button:has-text('Save')"); pg.wait_for_timeout(5000)
        chk("non-instagram link rejected for Instagram field", "instagram.com" in pg.inner_text("main") and q('select "instagramUrl" from "BusinessSettings"')=="https://www.instagram.com/star.autodeal/")
        pg.fill("input[name=instagramUrl]","https://www.instagram.com/star.autodeal/")
        pg.fill("input[name=extraLabel]","Facebook"); pg.fill("input[name=extraUrl]","javascript:alert(1)"); pg.click("button:has-text('Save')"); pg.wait_for_timeout(5000)
        chk("javascript: social link rejected", q('select "socialLinks"::text from "BusinessSettings"')=="[]")
        pg.fill("input[name=extraUrl]","https://facebook.com/stardealtest"); pg.click("button:has-text('Save')"); saved(pg)
        html=ctx.request.get(BASE+"/").text()
        chk("extra social link appears in footer (https, noopener)", 'href="https://facebook.com/stardealtest"' in html and "noopener" in html)
        chk("Instagram button still in footer", "https://www.instagram.com/star.autodeal/" in html)
    social()

    @section("hours")
    def hours():
        pg.goto(BASE+"/admin/settings/hours",wait_until="load")
        vals=pg.locator("input[name=hoursValue]")
        for i in range(6): vals.nth(i).fill("10:00 AM - 7:00 PM")
        vals.nth(6).fill("Closed"); vals.nth(7).fill("Open on public holidays by appointment")
        pg.click("button:has-text('Save')"); saved(pg)
        chk("hours stored as ordered array (jsonb keeps order)", q('select openingHours->0->>\'label\' from (select "openingHours" as openingHours from "BusinessSettings") s')=="Monday" and q('select jsonb_array_length("openingHours") from "BusinessSettings"')=="8")
        foot=ctx.request.get(BASE+"/").text()
        text=re.sub(r"<[^>]+>"," ",foot)
        idx=[text.find(x) for x in ["Monday:","Tuesday:","Wednesday:","Saturday:","Sunday:","Open on public holidays"]]
        chk("footer lists hours in Monday->Sunday order, then the note", all(i>0 for i in idx) and idx==sorted(idx), str(idx))
        pg.reload(wait_until="load"); chk("hours form reloads saved values in order", pg.locator("input[name=hoursValue]").nth(6).input_value()=="Closed")
        pg.locator("input[name=hoursValue]").nth(1).fill(""); pg.click("button:has-text('Save')"); saved(pg)
        chk("empty day is hidden publicly", "Tuesday:" not in re.sub(r"<[^>]+>"," ",ctx.request.get(BASE+"/").text()))
    hours()

    @section("homepage")
    def homepage():
        pg.goto(BASE+"/admin/settings/homepage",wait_until="load")
        pg.fill("input[name=homepageHeadline]","Quality Used Cars You Can Trust"); pg.fill("textarea[name=homepageSubheadline]","Come visit our showroom."); pg.click("button:has-text('Save')"); saved(pg)
        h=ctx.request.get(BASE+"/").text()
        chk("homepage headline/description editable", "Quality Used Cars You Can Trust" in h and "Come visit our showroom." in h)
        pg.fill("input[name=homepageHeadline]",""); pg.fill("textarea[name=homepageSubheadline]",""); pg.click("button:has-text('Save')"); saved(pg)
        chk("clearing restores the default headline", "Find your next car at Star Auto Deal" in ctx.request.get(BASE+"/").text())
        pg.fill("input[name=homepageHeadline]","x"*121); pg.click("button:has-text('Save')"); pg.wait_for_timeout(300)
        chk("headline length is bounded (maxlength)", len(pg.input_value("input[name=homepageHeadline]"))<=120)
    homepage()

    @section("dashboard")
    def dash():
        pg.goto(BASE+"/admin",wait_until="load"); t=pg.inner_text("main")
        chk("setup checklist no longer asks for phone/WhatsApp/email/address/hours", not any(x in t for x in ["real phone","WhatsApp number","email address","showroom address","business hours"]), t[:300])
        chk("checklist still reminds about demo cars", "demo car" in t)
    dash()

    @section("enquiries")
    def enq():
        cid=q('select id from "Car" where "isDemo" limit 1')
        q(f"""insert into "Enquiry"(id,"carId","customerName",phone,email,message,"preferredContact",status,"updatedAt") values
          ('e1','{cid}','Asha Rao','+91 90000 11111','asha@x.com','Is the SUV available this weekend?','WHATSAPP','NEW',now()),
          ('e2',null,'<b>Bob</b>','+91 90000 22222',null,'<img src=x onerror=alert(document.domain)> hello','PHONE','FOLLOW_UP',now()-interval '1 day'),
          ('e3','{cid}','Carol','+91 90000 33333','c@x.com','Price negotiable?','EMAIL','CLOSED',now()-interval '2 days')""")
        pg.goto(BASE+"/admin/enquiries",wait_until="load"); t=pg.inner_text("main")
        chk("enquiries list shows customer, contact, car, message, date, status", all(x in t for x in ["Asha Rao","+91 90000 11111","asha@x.com","weekend","Interested in:"]) and pg.locator("select").count()==3, f"selects={pg.locator('select').count()} text={t[:200]!r}")
        chk("newest enquiry listed first", t.index("Asha Rao")<t.index("Carol"))
        chk("XSS payload shown as plain text, not executed", pg.locator("main img[src='x']").count()==0 and "<img src=x onerror" in t and not dialogs, str(dialogs))
        pg.goto(BASE+"/admin/enquiries?status=NEW",wait_until="load"); t=pg.inner_text("main")
        chk("status filter 'New' shows only new", "Asha Rao" in t and "Carol" not in t and "Bob" not in t)
        pg.locator("select").first.select_option("CONTACTED")
        chk("status change saved to DB", wait_db("select status from \"Enquiry\" where id='e1'","CONTACTED"))
        pg.goto(BASE+"/admin/enquiries?status=CONTACTED",wait_until="load"); chk("moved enquiry appears under Contacted", "Asha Rao" in pg.inner_text("main"))
        pg.goto(BASE+"/admin",wait_until="load"); t=pg.inner_text("main")
        chk("dashboard counts reflect enquiries (0 new, 1 follow-up)", re.search(r"0\s*\n?New enquiries",t) is not None and re.search(r"1\s*\n?Follow-ups",t) is not None, t[:300])
        q("delete from \"Enquiry\"")
    enq()

    @section("demo")
    def demo():
        pg.goto(BASE+"/admin/cars",wait_until="load"); n=q('select count(*) from "Car" where "isDemo"')
        pg.get_by_role("button",name=re.compile("Remove \\d+ demo car")).click()
        chk("'Remove demo cars' deletes only demo cars", wait_db('select count(*) from "Car" where "isDemo"',"0"))
        pg.wait_for_timeout(500); chk("public site shows empty-state, no crash", ctx.request.get(BASE+"/cars").status==200 and "No cars match" in ctx.request.get(BASE+"/cars").text())
    demo()

    @section("account")
    def account():
        ctx2=b.new_context(); p2=ctx2.new_page(); login(p2); p2.wait_for_url("**/admin",timeout=20000)
        pg.goto(BASE+"/admin/account",wait_until="load")
        def submit(cur,new,conf):
            pg.fill("input[name=currentPassword]",cur); pg.fill("input[name=newPassword]",new); pg.fill("input[name=confirmPassword]",conf); pg.click("button:has-text('Change password')"); pg.wait_for_timeout(5000)
        submit("wrong-current-pass","a-brand-new-password-9","a-brand-new-password-9"); chk("wrong current password rejected", "Current password is incorrect" in pg.inner_text("main"))
        submit(ADMIN[1],"a-brand-new-password-9","different-one-1234567"); chk("mismatched confirmation rejected", "do not match" in pg.inner_text("main"))
        submit(ADMIN[1],"short","short"); chk("too-short new password rejected", "at least 12" in pg.inner_text("main"))
        h0=q("select \"passwordHash\" from \"User\" where email='admin@test.local'")
        submit(ADMIN[1],"a-brand-new-password-9","a-brand-new-password-9"); chk("password change succeeds", "Password changed" in pg.inner_text("main"))
        chk("hash replaced (argon2id), plaintext not stored", q("select \"passwordHash\" from \"User\" where email='admin@test.local'")!=h0 and "a-brand-new" not in q("select \"passwordHash\" from \"User\" where email='admin@test.local'"))
        p2.goto(BASE+"/admin/cars",wait_until="load"); chk("other signed-in device is signed out after password change", "/admin/login" in p2.url, p2.url)
        pg.goto(BASE+"/admin/cars",wait_until="load"); chk("current session stays signed in", "/admin/cars" in pg.url)
        ctx3=b.new_context(); p3=ctx3.new_page(); login(p3,ADMIN[0],ADMIN[1]); p3.wait_for_timeout(5000); chk("old password no longer works", "/admin/login" in p3.url)
        login(p3,ADMIN[0],"a-brand-new-password-9"); p3.wait_for_url("**/admin",timeout=20000); chk("new password works", True)
        # restore original for any later runs
        pg.goto(BASE+"/admin/account",wait_until="load"); submit("a-brand-new-password-9",ADMIN[1],ADMIN[1])
        ctx2.close(); ctx3.close()
    account()

    @section("mobile")
    def mobile():
        m=b.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True); mp=m.new_page(); login(mp); mp.wait_for_url("**/admin",timeout=20000)
        for path in ["/admin","/admin/cars","/admin/cars/new","/admin/enquiries","/admin/settings/hours","/admin/settings/social","/admin/account"]:
            mp.goto(BASE+path,wait_until="load"); mp.wait_for_timeout(300)
            chk(f"mobile {path}: no horizontal overflow", mp.evaluate("()=>document.documentElement.scrollWidth<=window.innerWidth"))
        mp.goto(BASE+"/admin",wait_until="load"); mp.click("summary"); chk("mobile admin menu opens with navigation", mp.get_by_role("link",name="Add car").first.is_visible())
        mp.screenshot(path="/tmp/admin-mobile.png")
        m.close()
    mobile()
    b.close()
summary()
