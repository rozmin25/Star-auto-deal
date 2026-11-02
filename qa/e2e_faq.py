import sys, io, re, json, time; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
from PIL import Image
def wait_db(sql,expected,timeout=45):
    end=time.time()+timeout
    while time.time()<end:
        if q(sql)==expected: return True
        time.sleep(0.3)
    return False
def faqs(): return q("select string_agg(question,'|' order by \"sortOrder\") from \"Faq\"").split("|")
def pub_questions(pg): return [t.strip() for t in pg.locator("details summary span:first-child").all_inner_texts()]
q('delete from "RateLimit"')
q("update \"BusinessSettings\" set phone='+91 98765 43210', whatsapp='919876543210', email='sales@stardeal.example', address='12 Test Road, Test City'")
with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"])
    ctx=b.new_context(viewport={"width":1280,"height":900}); pg=ctx.new_page(); dialogs=[]; pg.on("dialog",lambda d:(dialogs.append(d.message),d.accept()))

    @section("public-faq")
    def public():
        db=faqs(); chk("(setup) 6 sample FAQs were seeded", len(db)==6, str(len(db)))
        pg.goto(BASE+"/faq",wait_until="load")
        chk("FAQ page: one h1 and every question listed in the owner's order", pg.locator("h1").count()==1 and pub_questions(pg)==db, str(pub_questions(pg)))
        d=pg.locator("details").first
        chk("accordion: all answers start collapsed", all(x.get_attribute("open") is None for x in pg.locator("details").element_handles()) and not d.locator("p").is_visible())
        d.locator("summary").click(); chk("clicking a question opens its answer", d.locator("p").is_visible() and "Available, Reserved or Sold" in d.locator("p").inner_text())
        d.locator("summary").click(); chk("clicking again closes it", not d.locator("p").is_visible())
        pg.locator("details").nth(1).locator("summary").focus(); pg.keyboard.press("Enter"); chk("keyboard: Enter opens a question", pg.locator("details").nth(1).locator("p").is_visible())
        pg.keyboard.press("Space"); chk("keyboard: Space closes it", not pg.locator("details").nth(1).locator("p").is_visible())
        chk("'Still have a question?' offers WhatsApp, call and the contact page", pg.get_by_role("heading",name="Still have a question?").is_visible() and pg.locator("main a[href*='wa.me']").count()>=1 and pg.get_by_role("link",name="Contact page").is_visible())
        ld=[json.loads(x) for x in pg.evaluate("[...document.querySelectorAll('script[type=\"application/ld+json\"]')].map(s=>s.textContent)")]
        fp=[x for x in ld if x["@type"]=="FAQPage"][0]
        chk("FAQPage structured data lists all 6 questions with answers", len(fp["mainEntity"])==6 and fp["mainEntity"][0]["name"]==db[0] and "Available" in fp["mainEntity"][0]["acceptedAnswer"]["text"])
        m=pg.evaluate("()=>({t:document.title,c:document.querySelector('link[rel=canonical]').getAttribute('href'),d:document.querySelector('meta[name=description]').content,r:(document.querySelector('meta[name=robots]')||{}).content||''})")
        chk("FAQ page: title, description, canonical, indexable", "Frequently Asked Questions" in m["t"] and m["d"] and m["c"].endswith("/faq") and "noindex" not in m["r"], str(m))
        pg.goto(BASE+"/",wait_until="load")
        chk("header and footer both link to the FAQs page", pg.locator("header nav a[href='/faq']").is_visible() and pg.locator("footer a[href='/faq']").count()==1)
        sec=pg.locator("section[aria-labelledby=faq-heading]")
        chk("home page: FAQ section shows the first 5 questions and an 'All FAQs' link", sec.locator("details").count()==5 and sec.get_by_role("link",name="All FAQs").get_attribute("href")=="/faq")
        sec.get_by_role("link",name="All FAQs").click(); pg.wait_for_url("**/faq",timeout=20000); chk("'All FAQs' goes to the full page", pg.locator("details").count()==6)
        mm=b.new_context(viewport={"width":390,"height":844}); mp=mm.new_page(); mp.goto(BASE+"/",wait_until="load"); mp.get_by_role("button",name="Menu").click()
        chk("phone menu includes FAQs", mp.locator("#mobile-nav a[href='/faq']").is_visible()); mm.close()
        chk("sitemap lists /faq", "/faq</loc>" in ctx.request.get(BASE+"/sitemap.xml").text())
    public()

    @section("admin-faq")
    def admin():
        login(pg); pg.wait_for_url("**/admin",timeout=30000); pg.goto(BASE+"/admin/faqs",wait_until="load")
        chk("admin FAQs page lists all 6 with Add form; sidebar link present", pg.locator("main ul > li form").count()==6 and pg.get_by_role("heading",name="Add a question").is_visible() and pg.locator("aside a[href='/admin/faqs']").count()==1)
        pg.fill("input[name=question]","Why?"); pg.fill("textarea[name=answer]","ok"); pg.get_by_role("button",name="Add question").click(); pg.wait_for_timeout(4000)
        chk("too-short question/answer are rejected with messages and nothing is saved", "too short" in pg.inner_text("main") and len(faqs())==6)
        pg.locator("main form").first.locator("input[name=question]").fill("Do you offer test drives?"); pg.locator("main form").first.locator("textarea[name=answer]").fill("Please contact us and we will arrange a visit.\nBring your driving licence.")
        pg.get_by_role("button",name="Add question").click()
        chk("a valid question is added at the end", wait_db('select count(*) from "Faq"',"7") and faqs()[-1]=="Do you offer test drives?")
        pg.goto(BASE+"/faq",wait_until="load"); chk("new question is live on the public page, in last position", pub_questions(pg)[-1]=="Do you offer test drives?")
        pg.locator("details").last.locator("summary").click(); chk("answer keeps its line break", "\n" in pg.locator("details").last.locator("p").inner_text() or pg.evaluate("getComputedStyle(document.querySelector('details:last-of-type p')).whiteSpace")=="pre-line")
        pg.goto(BASE+"/admin/faqs",wait_until="load"); row=pg.locator("main ul > li").nth(6); row.locator("input[name=question]").fill("Can I take a test drive?"); row.get_by_role("button",name="Save changes").click()
        chk("editing saves and appears publicly", wait_db("select question from \"Faq\" order by \"sortOrder\" desc limit 1","Can I take a test drive?"))
        pg.goto(BASE+"/admin/faqs",wait_until="load"); row=pg.locator("main ul > li").nth(6); row.locator("input[name=published]").uncheck(); row.get_by_role("button",name="Save changes").click()
        chk("hiding a question removes it from the site", wait_db("select published from \"Faq\" order by \"sortOrder\" desc limit 1","f") and "Can I take a test drive?" not in ctx.request.get(BASE+"/faq").text())
        pg.goto(BASE+"/admin/faqs",wait_until="load"); chk("admin marks it as hidden", "(hidden)" in pg.locator("main ul > li").nth(6).text_content().lower())
        hj=ctx.request.get(BASE+"/faq").text(); chk("hidden question is also absent from structured data", "test drive" not in hj.split("application/ld+json")[1])
        row=pg.locator("main ul > li").nth(6); row.locator("input[name=published]").check(); row.get_by_role("button",name="Save changes").click(); chk("showing it again works", wait_db("select published from \"Faq\" order by \"sortOrder\" desc limit 1","t"))
        pg.goto(BASE+"/admin/faqs",wait_until="load"); chk("first question cannot move up; last cannot move down", pg.locator("main ul > li").first.get_by_role("button",name=re.compile("Move question 1 up")).is_disabled() and pg.locator("main ul > li").last.get_by_role("button",name=re.compile("Move question 7 down")).is_disabled())
        before=faqs(); pg.locator("main ul > li").last.get_by_role("button",name=re.compile("up")).click()
        chk("Move up swaps with the previous question", wait_db("select string_agg(question,'|' order by \"sortOrder\") from \"Faq\"","|".join(before[:5]+[before[6],before[5]])))
        pg.goto(BASE+"/faq",wait_until="load"); chk("public order follows the admin order", pub_questions(pg)==faqs())
        pg.goto(BASE+"/admin/faqs",wait_until="load"); pg.locator("main ul > li").nth(5).get_by_role("button",name=re.compile("down")).click(); chk("Move down swaps back", wait_db("select string_agg(question,'|' order by \"sortOrder\") from \"Faq\"","|".join(before)))
        chk("sort order stays contiguous 0..n-1", q("select string_agg(\"sortOrder\"::text,',' order by \"sortOrder\") from \"Faq\"")=="0,1,2,3,4,5,6")
        pg.goto(BASE+"/admin/faqs",wait_until="load"); pg.locator("main ul > li").nth(2).get_by_role("button",name="Delete").click()
        chk("delete removes the question and renumbers the rest", wait_db('select count(*) from "Faq"',"6") and wait_db("select string_agg(\"sortOrder\"::text,',' order by \"sortOrder\") from \"Faq\"","0,1,2,3,4,5"))
        pg.goto(BASE+"/",wait_until="load"); chk("home page shows exactly 5 of the 6 remaining questions", pg.locator("section[aria-labelledby=faq-heading] details").count()==5)
    admin()

    @section("security")
    def security():
        dialogs.clear()   # earlier steps legitimately used the delete confirmation; here only alert() would be an attack
        pg.goto(BASE+"/admin/faqs",wait_until="load")
        pg.locator("main form").first.locator("input[name=question]").fill("<img src=x onerror=alert(1)> Is </script><script>window.__faqpwn=1</script> ok?"); pg.locator("main form").first.locator("textarea[name=answer]").fill('<script>alert("a")</script> & "quotes" <b>bold</b>'); pg.get_by_role("button",name="Add question").click()
        chk("hostile text is stored as inert text", wait_db("select count(*) from \"Faq\" where question like '%<img src=x%'","1"))
        for path in ["/faq","/"]:
            raw=ctx.request.get(BASE+path).text(); pg.goto(BASE+path,wait_until="load"); pg.wait_for_timeout(600)
            chk(f"{path}: hostile FAQ text is escaped (no live tag, no script, no dialog)", "<img src=x" not in raw and "<script>alert" not in raw and pg.evaluate("window.__faqpwn")is None and not dialogs and pg.locator("details img").count()==0, str(dialogs))
        raw=ctx.request.get(BASE+"/faq").text(); blocks=re.findall(r'<script type="application/ld\+json">(.*?)</script>',raw,re.S)
        chk("FAQ structured data cannot be broken out of with </script>", len(blocks)==1 and "<" not in blocks[0] and "faqpwn" in blocks[0])
        q("delete from \"Faq\" where question like '%<img src=x%'")
        c2=b.new_context(); p2=c2.new_page(); login(p2); p2.wait_for_url("**/admin",timeout=30000); p2.goto(BASE+"/admin/faqs",wait_until="load"); n=q('select count(*) from "Faq"')
        c2.clear_cookies(); p2.locator("main form").first.locator("input[name=question]").fill("Sneaky question without a session?"); p2.locator("main form").first.locator("textarea[name=answer]").fill("This must not be saved."); p2.get_by_role("button",name="Add question").click(); p2.wait_for_timeout(5000)
        chk("adding a question without a session is refused server-side", "session has expired" in p2.inner_text("main").lower() and q('select count(*) from "Faq"')==n)
        p2.locator("main ul > li").first.get_by_role("button",name="Delete").click(); p2.wait_for_timeout(4000); chk("deleting without a session is refused", q('select count(*) from "Faq"')==n); c2.close()
        r=ctx.request.get(BASE+"/admin/faqs",max_redirects=0); chk("the admin FAQ page redirects visitors who are not signed in", r.status in (302,303,307,308) and "login" in r.headers.get("location",""))
    security()

    @section("empty-state")
    def empty():
        q('delete from "Faq"'); pg.goto(BASE+"/faq",wait_until="load")
        chk("no FAQs: friendly message and no structured data", "appear here soon" in pg.inner_text("main") and pg.locator('script[type="application/ld+json"]').count()==0)
        pg.goto(BASE+"/",wait_until="load"); chk("no FAQs: the home page section disappears", pg.locator("section[aria-labelledby=faq-heading]").count()==0)
        pg.goto(BASE+"/admin/faqs",wait_until="load"); chk("admin shows an empty-state hint", "No questions yet" in pg.inner_text("main"))
    empty()

    @section("light-theme")
    def theme():
        js="""(sel)=>{const e=document.querySelector(sel);const c=getComputedStyle(e);const m=c.backgroundColor.match(/[\\d.]+/g).map(Number);return {bg:c.backgroundColor,lum:(0.2126*m[0]+0.7152*m[1]+0.0722*m[2])/255,color:c.color}}"""
        DARKJS="""()=>{const bad=[];for(const e of document.querySelectorAll('header,footer,main,main *,header *,footer *,aside,aside *')){const c=getComputedStyle(e);const m=c.backgroundColor.match(/[\\d.]+/g);if(!m||(m[3]!==undefined&&+m[3]===0))continue;const l=(0.2126*m[0]+0.7152*m[1]+0.0722*m[2])/255;if(l<0.35&&!e.closest('svg')&&!e.matches('.bg-accent,.bg-accent-dark,.bg-fg,.bg-emerald-700,.bg-sky-700,[class*=bg-black]'))bad.push(e.tagName+'.'+String(e.className).slice(0,40))}return bad.slice(0,5)}"""
        pg.goto(BASE+"/",wait_until="load")
        body=pg.evaluate(js,"body"); hdr=pg.evaluate(js,"header"); ftr=pg.evaluate(js,"footer")
        chk("page background is light grey, text is near-black", body["bg"]=="rgb(246, 246, 248)" and body["color"]=="rgb(22, 22, 29)", str(body))
        chk("header and footer are light", hdr["lum"]>0.95 and ftr["lum"]>0.95, f"{hdr} {ftr}")
        chk("browser is told the site is a light page (color-scheme, theme-color)", pg.evaluate("document.querySelector('meta[name=color-scheme]').content")=="light" and pg.evaluate("document.querySelector('meta[name=theme-color]').content")=="#ffffff")
        pg.goto(BASE+"/cars",wait_until="load"); card=pg.evaluate(js,"article"); inp=pg.evaluate(js,"input[name=q]")
        chk("cards and form inputs are white", card["lum"]>0.95 and inp["lum"]>0.95, f"{card} {inp}")
        out=b.new_context(); lp=out.new_page(); lp.goto(BASE+"/admin/login",wait_until="load"); chk("admin login page is light too", lp.evaluate(js,"body")["lum"]>0.9); out.close()
        pg.goto(BASE+"/admin",wait_until="load"); side=pg.evaluate(js,"aside")
        chk("admin sidebar is white and the admin page background is light", side["lum"]>0.95 and pg.evaluate(js,"body")["lum"]>0.9, str(side))
        chk("no unintended dark backgrounds remain on the admin dashboard", not pg.evaluate(DARKJS), str(pg.evaluate(DARKJS)))
        for path in ["/","/cars","/faq","/contact","/about"]:
            pg.goto(BASE+path,wait_until="load"); dark=pg.evaluate(DARKJS)
            chk(f"{path}: only intended solid colours (buttons, badges, overlays) are dark", not dark, str(dark))
    theme()

    @section("branding")
    def brand():
        pg.goto(BASE+"/",wait_until="load")
        logo=pg.locator("header a[href='/']").first
        chk("header logo: badge + name + tagline, link text carries the business name", "star auto deal" in logo.text_content().lower() and "pre-owned cars" in logo.text_content().lower() and logo.locator("svg").get_attribute("aria-hidden")=="true")
        g=pg.evaluate("""()=>{const h=document.querySelector('header').getBoundingClientRect();const s=document.querySelector('header a svg').getBoundingClientRect();const a=document.querySelector('header a[href=\"/\"]').getBoundingClientRect();return {h:h.height,mark:s.width,markH:s.height,mid:Math.abs((s.top+s.height/2)-(h.top+h.height/2)),link:a.height}}""")
        chk("logo proportions: 40px badge in the 64px header, vertically centred, 44px+ tap area", 38<=g["mark"]<=42 and abs(g["mark"]-g["markH"])<1 and g["mid"]<2 and g["link"]>=44, str(g))
        for w in (320,390,768):
            c=b.new_context(viewport={"width":w,"height":700}); p3=c.new_page(); p3.goto(BASE+"/",wait_until="load")
            chk(f"logo fits next to the menu at {w}px without wrapping or overflow", p3.evaluate("document.documentElement.scrollWidth<=window.innerWidth") and p3.evaluate("(()=>{const l=document.querySelector('header a svg').getBoundingClientRect(); const n=document.querySelector('header a .truncate').getBoundingClientRect(); return n.height<28 && l.right<=window.innerWidth})()")); c.close()
        chk("footer shows the logo too", pg.locator("footer svg").count()>=1)
        out=b.new_context(); lp=out.new_page(); lp.goto(BASE+"/admin/login",wait_until="load"); chk("admin login shows the logo", lp.locator("main svg").count()>=1); out.close()
        px=lambda path,xy: Image.open(io.BytesIO(ctx.request.get(BASE+path).body())).convert("RGBA").getpixel(xy)
        r=px("/icon",(4,32)); chk("browser-tab icon is the red badge", abs(r[0]-179)<12 and abs(r[1]-32)<12 and abs(r[2]-42)<12 and r[3]==255, str(r))
        chk("home-screen icon: badge on a white tile", px("/apple-icon",(3,3))[:3]==(255,255,255) and px("/apple-icon",(35,90))[0]>150 and px("/apple-icon",(35,90))[1]<80, str((px("/apple-icon",(3,3)),px("/apple-icon",(35,90)))))
        r=px("/opengraph-image",(5,5)); chk("link-preview image uses the light background", r[:3]==(246,246,248), str(r))
        chk("page head links the icon", pg.evaluate("[...document.querySelectorAll('link[rel~=icon]')].length")>=1)
    brand()
    b.close()
summary()
