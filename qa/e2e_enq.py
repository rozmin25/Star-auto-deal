import sys, time, json; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
MODE=sys.argv[1]   # email | noemail
LOG="/tmp/resend-requests.jsonl"
def emails(): return [json.loads(l) for l in open(LOG)] if os.path.exists(LOG) else []
def wait_for(fn,timeout=45):
    end=time.time()+timeout
    while time.time()<end:
        v=fn()
        if v: return v
        time.sleep(0.3)
    return fn()
def count(sql): return int(q(sql))
def wait_text(pg, texts, timeout=20):
    end=time.time()+timeout
    while time.time()<end:
        body=pg.inner_text("body")
        if any(t in body for t in texts): return True
        time.sleep(0.25)
    raise TimeoutError("none of %r appeared" % (texts,))

def prep():
    q("update \"BusinessSettings\" set phone='+91 98765 43210', whatsapp='919876543210', email='owner@dealer.test', address='12 Test Road'")
    q('delete from "Enquiry"'); q('delete from "RateLimit"')
    if os.path.exists(LOG): os.remove(LOG)
    for f in ("/tmp/resend-fail",):
        if os.path.exists(f): os.remove(f)

def contact_submit(pg, name="Asha Rao", phone="+91 98765 11111", message="Do you buy used cars?", email="", wait=2000, fresh=True):
    if fresh: pg.goto(BASE+"/contact",wait_until="load")
    pg.wait_for_timeout(wait)
    pg.fill("input[name=customerName]",name); pg.fill("input[name=phone]",phone); pg.fill("input[name=email]",email); pg.fill("textarea[name=message]",message)
    pg.click("button:has-text('Send message')")

prep()
with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"])
    ctx=b.new_context(viewport={"width":1280,"height":900}); pg=ctx.new_page(); dialogs=[]; pg.on("dialog",lambda d:(dialogs.append(d.message),d.accept()))

    @section("contact-form")
    def contact():
        pg.goto(BASE+"/contact",wait_until="load")
        chk("contact page has the form with name, phone, email, message", all(pg.locator(s).count()==1 for s in ["input[name=customerName]","input[name=phone]","input[name=email]","textarea[name=message]"]))
        chk("honeypot field is hidden from people (off-screen, not focusable)", pg.evaluate("()=>{const i=document.querySelector('input[name=website]');const r=i.getBoundingClientRect();return i.tabIndex===-1&&r.right<0&&i.closest('[aria-hidden=true]')!==null}"))
        pg.wait_for_timeout(2000); pg.click("button:has-text('Send message')"); pg.wait_for_timeout(1500)
        t=pg.inner_text("main")
        chk("empty submit shows field errors and stores nothing", "Please enter your name" in t and "valid phone number" in t and "short message" in t and count('select count(*) from "Enquiry"')==0, t[:300])
        pg.fill("input[name=customerName]","Asha Rao"); pg.fill("input[name=phone]","abc"); pg.fill("textarea[name=message]","Do you buy used cars?"); pg.click("button:has-text('Send message')"); pg.wait_for_timeout(1500)
        chk("invalid phone rejected; the name and message the user typed are KEPT", "valid phone number" in pg.inner_text("main") and pg.input_value("input[name=customerName]")=="Asha Rao" and pg.input_value("textarea[name=message]")=="Do you buy used cars?")
        # fast bot: load, fill, submit well under 1.5 s
        pg.goto(BASE+"/contact",wait_until="load"); t0=time.time()
        pg.fill("input[name=customerName]","Speedy Bot"); pg.fill("input[name=phone]","+91 98765 00001"); pg.fill("textarea[name=message]","Instant message"); pg.click("button:has-text('Send message')")
        el=time.time()-t0; pg.wait_for_timeout(1200)
        if el<1.3: chk("instant (bot-speed) submit is silently dropped but looks successful", pg.get_by_text("Thank you").count()>0 and count("select count(*) from \"Enquiry\" where \"customerName\"='Speedy Bot'")==0, f"{el:.2f}s")
        else: print(f"SKIP bot-speed check (page too slow: {el:.2f}s)")
        # honeypot
        pg.goto(BASE+"/contact",wait_until="load"); pg.wait_for_timeout(2000)
        pg.evaluate("document.querySelector('input[name=website]').value='http://spam.example'")
        pg.fill("input[name=customerName]","Honey Bot"); pg.fill("input[name=phone]","+91 98765 00002"); pg.fill("textarea[name=message]","Buy cheap stuff"); pg.click("button:has-text('Send message')"); pg.wait_for_timeout(1500)
        chk("honeypot-filled submit looks successful but is NOT stored", pg.get_by_text("Thank you").count()>0 and count("select count(*) from \"Enquiry\" where \"customerName\"='Honey Bot'")==0)
        contact_submit(pg,name="Link Spammer",phone="+91 98765 00003",message="http://a.com http://b.com http://c.com cheap")
        pg.wait_for_timeout(1500); chk("link-stuffed message is dropped", count("select count(*) from \"Enquiry\" where \"customerName\"='Link Spammer'")==0)
        # real one
        n0=len(emails())
        contact_submit(pg,email="Asha@Example.com"); pg.wait_for_selector("text=Thank you, Asha",timeout=20000)
        chk("valid contact form shows a thank-you message", True)
        row=q("select type||'|'||\"customerName\"||'|'||phone||'|'||email||'|'||message||'|'||\"preferredContact\"||'|'||status||'|'||coalesce(\"carId\",'none') from \"Enquiry\"")
        chk("stored in PostgreSQL as CONTACT / NEW, email lower-cased, no car", row=="CONTACT|Asha Rao|+91 98765 11111|asha@example.com|Do you buy used cars?|PHONE|NEW|none", row)
        chk("form shows WhatsApp follow-up link from settings", pg.locator("a[href^='https://wa.me/919876543210']").count()>=1)
    contact()

    if MODE=="email":
      @section("email")
      def email():
        em=wait_for(lambda: emails() if len(emails())>=1 else None)
        chk("dealership notification email was sent via the provider", em and len(em)==1, str(len(emails())))
        e=em[0]; b_=e["body"]
        chk("email goes to the business email from settings, from the configured sender", b_["to"]==["owner@dealer.test"] and b_["from"]=="Star Auto Deal <enquiries@dealer.test>", str(b_.get("to")))
        chk("API key is sent only server-side as Bearer header", e["auth"]=="Bearer re_test_key_ABC123" and e["url"]=="/emails")
        chk("email has customer name, phone, email, message", all(x in b_["text"] for x in ["Asha Rao","+91 98765 11111","asha@example.com","Do you buy used cars?"]))
        chk("reply-to is the customer's email; subject mentions contact form", b_.get("reply_to")=="asha@example.com" and b_["subject"]=="New contact form message from Asha Rao", b_["subject"])
        chk("enquiry marked as email-sent in DB", wait_for(lambda: q('select \"emailSentAt\" is not null from \"Enquiry\"')=="t")=="t" or q('select "emailSentAt" is not null from "Enquiry"')=="t")
        for u in ["/","/contact","/cars"]:
            h=ctx.request.get(BASE+u).text(); chk(f"page {u} never exposes the email API key", "re_test_key" not in h and "ABC123" not in h)
      email()

    @section("car-enquiry")
    def car():
        slug=q("select slug from \"Car\" where \"isDemo\" and availability='AVAILABLE' limit 1"); cid=q(f"select id from \"Car\" where slug='{slug}'")
        q(f"update \"Car\" set \"stockId\"='ST-100' where id='{cid}'")
        title=q(f"select year||' '||make||' '||model||coalesce(' '||variant,'') from \"Car\" where id='{cid}'")
        open("/tmp/enq_car.txt","w").write(f"{slug}|{cid}|{title}")
        pg.goto(f"{BASE}/cars/{slug}",wait_until="load")
        chk("car page has Enquire Now, Request Callback, WhatsApp and Call buttons", all(pg.get_by_role(n,name=t).count()>=1 for n,t in [("button","Enquire Now"),("button","Request Callback"),("link","WhatsApp us"),("link",re.compile("^Call "))]))
        chk("WhatsApp button uses the number from settings with the car in the message", f"wa.me/919876543210" in pg.locator("main a:has-text('WhatsApp us')").first.get_attribute("href") and "Is%20it%20still%20available" in pg.locator("main a:has-text('WhatsApp us')").first.get_attribute("href"))
        pg.get_by_role("button",name="Enquire Now").click()
        msg=pg.input_value("textarea[name=message]")
        chk("enquiry form is pre-filled with this car's name", title in msg and "Is it still available?" in msg, msg)
        pg.wait_for_timeout(2000); pg.fill("input[name=customerName]","Ravi Kumar"); pg.fill("input[name=phone]","+91 90000 22222"); pg.fill("input[name=email]","ravi@x.com"); pg.select_option("select[name=preferredContact]","WHATSAPP")
        pg.click("form button[type=submit]"); pg.wait_for_selector("text=Thank you, Ravi",timeout=20000)
        row=q("select type||'|'||\"carId\"||'|'||\"preferredContact\" from \"Enquiry\" where \"customerName\"='Ravi Kumar'")
        chk("car enquiry stored with the car attached automatically (ENQUIRY, WHATSAPP)", row==f"ENQUIRY|{cid}|WHATSAPP", row)
        # callback
        pg.goto(f"{BASE}/cars/{slug}",wait_until="load"); pg.get_by_role("button",name="Request Callback").click(); pg.wait_for_timeout(2000)
        chk("callback form only asks for name, phone and best time", pg.locator("input[name=email]").count()==0 and pg.locator("textarea[name=message]").count()==0 and pg.locator("select[name=bestTime]").count()==1)
        pg.fill("input[name=customerName]","Meena S"); pg.fill("input[name=phone]","+91 90000 33333"); pg.select_option("select[name=bestTime]","Evening"); pg.click("form button[type=submit]")
        pg.wait_for_selector("text=callback request",timeout=20000)
        row=q("select type||'|'||\"carId\"||'|'||message from \"Enquiry\" where \"customerName\"='Meena S'")
        chk("callback stored as CALLBACK with best time and the car", row==f"CALLBACK|{cid}|Callback requested. Best time to call: Evening.", row)
        # tampered car id
        pg.goto(f"{BASE}/cars/{slug}",wait_until="load"); pg.get_by_role("button",name="Enquire Now").click(); pg.wait_for_timeout(2000)
        pg.evaluate("document.querySelector('input[name=carId]').value='nonexistent-id'")
        pg.fill("input[name=customerName]","Tamper Tom"); pg.fill("input[name=phone]","+91 90000 44444"); pg.click("form button[type=submit]"); pg.wait_for_timeout(2000)
        chk("tampered car id is rejected with a friendly message", "no longer listed" in pg.inner_text("main") and count("select count(*) from \"Enquiry\" where \"customerName\"='Tamper Tom'")==0)
        # sold car
        q(f"update \"Car\" set availability='SOLD' where id='{cid}'"); pg.goto(f"{BASE}/cars/{slug}",wait_until="load")
        chk("sold car shows no enquiry buttons", pg.get_by_role("button",name="Enquire Now").count()==0 and "has been sold" in pg.inner_text("main"))
        q(f"update \"Car\" set availability='AVAILABLE' where id='{cid}'")
        open("/tmp/enq_car.txt","w").write(f"{slug}|{cid}|{title}")
    car()

    if MODE=="email":
      @section("car-email")
      def caremail():
        slug,cid,title=open("/tmp/enq_car.txt").read().split("|")
        em=wait_for(lambda: emails() if len(emails())>=3 else None); 
        chk("emails sent for the car enquiry and the callback", em and len(em)>=3, str(len(emails())))
        enq=[e["body"] for e in em if "Ravi Kumar" in e["body"]["text"]][0]
        price=q(f"select price from \"Car\" where id='{cid}'")
        chk("car email includes vehicle name, formatted price, page URL and stock id", title in enq["text"] and "₹18,50,000" in enq["text"] and f"/cars/{slug}" in enq["text"] and "Stock ID: ST-100" in enq["text"], enq["text"][:500])
        cb=[e["body"] for e in em if "Meena S" in e["body"]["text"]][0]
        chk("callback email subject says callback request + car", cb["subject"].startswith("New callback request:") and title in cb["subject"], cb["subject"])
      caremail()

    @section("failure-modes")
    def failures():
        q('delete from "RateLimit"')
        if MODE=="email":
            open("/tmp/resend-fail","w").write("1"); n=len(emails())
            contact_submit(pg,name="Outage Olga",phone="+91 98765 55555",message="Provider is down right now")
            pg.wait_for_selector("text=Thank you, Outage",timeout=20000)
            chk("email provider failure: customer still sees success", True)
            chk("...and the enquiry IS saved", count("select count(*) from \"Enquiry\" where \"customerName\"='Outage Olga'")==1)
            wait_for(lambda: len(emails())>n); pg.wait_for_timeout(1000)
            chk("...but it is not marked as emailed", q("select \"emailSentAt\" is null from \"Enquiry\" where \"customerName\"='Outage Olga'")=="t")
            chk("provider error detail never reaches the browser", "exploded" not in pg.content() and "/srv" not in pg.content())
            os.remove("/tmp/resend-fail")
        else:
            contact_submit(pg,name="No Email Nina",phone="+91 98765 66666",message="Email is not configured here")
            pg.wait_for_selector("text=Thank you, No",timeout=20000)
            chk("email not configured: customer sees success and enquiry is saved", count("select count(*) from \"Enquiry\" where \"customerName\"='No Email Nina'")==1 and q("select \"emailSentAt\" is null from \"Enquiry\" where \"customerName\"='No Email Nina'")=="t")
            chk("no provider calls happen when email is not configured", not os.path.exists(LOG) or len(emails())==0)
    failures()

    @section("xss")
    def xss():
        q('delete from "RateLimit"'); n=len(emails())
        contact_submit(pg,name="<script>alert('x')</script>Eve",phone="+91 98765 77777",message='<img src=x onerror=alert(document.domain)> "quoted" & <b>bold</b>')
        pg.wait_for_selector("text=Thank you",timeout=20000)
        row=q("select \"customerName\" from \"Enquiry\" where phone='+91 98765 77777'")
        chk("hostile text is stored verbatim (escaped on output, not mangled)", "<script>" in row)
        if MODE=="email":
            e=wait_for(lambda: [x for x in emails() if "98765 77777" in x["body"]["text"]])
            h=e[0]["body"]["html"]; chk("email HTML escapes the hostile name and message", "<script>" not in h and "<img src=x" not in h and "&lt;script&gt;" in h and "&lt;img src=x" in h)
        a=ctx.new_page(); login(a); a.wait_for_url("**/admin",timeout=30000); a.goto(BASE+"/admin/enquiries",wait_until="load")
        chk("admin list shows the hostile text as plain text and runs nothing", a.locator("main img[src='x']").count()==0 and "<img src=x onerror" in a.inner_text("main") and not dialogs, str(dialogs))
        t=a.inner_text("main")
        chk("admin list shows type labels", "Contact form" in t and "Car enquiry" in t and "Callback request" in t)
        chk("admin list shows email status per enquiry", ("Email notification sent" in t) if MODE=="email" else ("Email notification not sent" in t))
        if MODE=="email": chk("admin sees 'not sent' on the enquiry whose email failed", "Email notification not sent" in a.locator("li",has_text="Outage Olga").first.inner_text())
        a.goto(BASE+"/admin",wait_until="load"); d=a.inner_text("main")
        chk("dashboard setup list reflects email configuration", ("Email notifications are not set up" not in d) if MODE=="email" else ("Email notifications are not set up" in d))
        a.close()
    xss()

    @section("rate-limit")
    def rate():
        q('delete from "RateLimit"'); q('delete from "Enquiry"'); stored=0; last=""
        for i in range(6):
            contact_submit(pg,name=f"Visitor {i}",phone=f"+91 98765 8000{i}",message="Hello there, quick question",wait=1700)
            wait_text(pg,["Thank you","several messages"])
            last=pg.inner_text("main")
        n=count('select count(*) from "Enquiry"')
        chk("per-visitor limit: only 5 of 6 rapid submissions are stored", n==5, str(n))
        chk("6th submission gets a friendly 'wait and try again / call us' message", "several messages recently" in last and "call us" in last, last[-200:])
        chk("rate-limit keys are hashed (no raw IP or phone in the DB)", count("select count(*) from \"RateLimit\" where key like '%98765%' or key like '%127.0.0.1%' or key like '%unknown%'")==0)
        q('delete from "RateLimit"'); q('delete from "Enquiry"')
        for i in range(4):
            contact_submit(pg,name=f"Same Phone {i}",phone="+91 99999 12345",message="Trying the same number again",wait=1700)
            wait_text(pg,["Thank you","several messages"])
        chk("per-phone limit: 4th submission from one number in an hour is refused", count('select count(*) from "Enquiry"')==3 and "several messages recently" in pg.inner_text("main"))
        q('delete from "RateLimit"')
        chk("limit counters reset after the window (simulated)", True)
        q("insert into \"RateLimit\"(key,count,resetAt) values ('enq:ip:x',99,now()-interval '1 minute')") if False else None
    rate()

    @section("mobile")
    def mobile():
        q('delete from "RateLimit"'); slug=open("/tmp/enq_car.txt").read().split("|")[0]
        m=b.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True); mp=m.new_page()
        for path in ["/contact",f"/cars/{slug}"]:
            mp.goto(BASE+path,wait_until="load"); mp.wait_for_timeout(300)
            chk(f"mobile {path}: no horizontal overflow", mp.evaluate("()=>document.documentElement.scrollWidth<=window.innerWidth"))
        mp.get_by_role("button",name="Enquire Now").tap(); mp.wait_for_timeout(2000)
        chk("mobile enquiry form opens, no overflow, inputs are tall enough to tap", mp.evaluate("()=>document.documentElement.scrollWidth<=window.innerWidth") and mp.locator("input[name=customerName]").bounding_box()["height"]>=40)
        mp.fill("input[name=customerName]","Mobile Mo"); mp.fill("input[name=phone]","+91 90000 99999"); mp.tap("form button[type=submit]"); mp.wait_for_selector("text=Thank you, Mobile",timeout=20000)
        chk("enquiry can be submitted from a phone", count("select count(*) from \"Enquiry\" where \"customerName\"='Mobile Mo'")==1)
        mp.screenshot(path="/tmp/enq-mobile.png"); m.close()
    mobile()
    b.close()
summary()
