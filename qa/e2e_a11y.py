import sys, time, json; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
AXE=open("/tmp/axe/node_modules/axe-core/axe.min.js").read()
SLUG="2023-seomake-roadster-gt-2-0"
TAGS=["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa","best-practice"]
RUN="""axe.run(document,{runOnly:{type:'tag',values:%s}}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,n:v.nodes.length,t:v.nodes.slice(0,3).map(n=>n.target.join(' ')+' :: '+(n.failureSummary||'').split('\\n').slice(0,2).join(' ').slice(0,160))})))"""%json.dumps(TAGS)
def audit(pg,label):
    pg.evaluate(AXE); v=pg.evaluate(RUN)
    chk(f"axe (WCAG 2.2 AA + best practice): {label}", not v, json.dumps([(x['id'],x['impact'],x['n'],x['t'][:2]) for x in v])[:700])

q("insert into \"Enquiry\"(id,\"customerName\",phone,message,\"updatedAt\") values ('a11y1','Test Person','+91 90000 11111','Hello there','2026-01-01') on conflict do nothing")
with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"])
    # ---------- automated audits (CSP bypassed ONLY so the audit script can run)
    @section("axe-public")
    def axe_public():
        for vp,name in [({"width":1280,"height":900},"desktop"),({"width":390,"height":844},"phone")]:
            c=b.new_context(viewport=vp,bypass_csp=True); pg=c.new_page()
            for path,label in [("/","home"),("/cars","inventory"),("/cars?make=Fillmake&fuelType=Petrol","inventory with filters"),("/cars/"+SLUG,"car page"),("/contact","contact"),("/about","about"),("/faq","FAQs"),("/privacy","privacy"),("/terms","terms"),("/nope","404")]:
                pg.goto(BASE+path,wait_until="load"); pg.wait_for_timeout(300)
                if name=="phone" and path.startswith("/cars?"): pass
                audit(pg,f"{label} [{name}]")
            pg.goto(BASE+"/cars/"+SLUG,wait_until="load"); pg.get_by_role("button",name="Enquire Now").click(); pg.wait_for_timeout(500); audit(pg,f"car page with enquiry form open [{name}]")
            pg.get_by_role("button",name="Request Callback").click(); pg.wait_for_timeout(500); audit(pg,f"car page with callback form open [{name}]")
            pg.goto(BASE+"/faq",wait_until="load"); pg.locator("details summary").first.click(); pg.locator("details summary").nth(2).click(); pg.wait_for_timeout(300); audit(pg,f"FAQ page with answers open [{name}]")
            pg.goto(BASE+"/contact",wait_until="load"); pg.wait_for_timeout(2000); pg.click("form button[type=submit]"); pg.wait_for_timeout(800); audit(pg,f"contact form showing validation errors [{name}]")
            if name=="phone":
                pg.goto(BASE+"/cars",wait_until="load"); pg.click("label[for=filters-toggle]"); pg.wait_for_timeout(300); audit(pg,"inventory with filter panel open [phone]")
            c.close()
    axe_public()

    @section("axe-admin")
    def axe_admin():
        for vp,name in [({"width":1280,"height":900},"desktop"),({"width":390,"height":844},"phone")]:
            c=b.new_context(viewport=vp,bypass_csp=True); pg=c.new_page(); q('delete from "RateLimit"')
            pg.goto(BASE+"/admin/login",wait_until="load"); audit(pg,f"admin login [{name}]")
            login(pg); pg.wait_for_url("**/admin",timeout=30000)
            for path,label in [("/admin","dashboard"),("/admin/cars","cars list"),("/admin/cars/new","add car"),("/admin/cars/seoA/edit","edit car"),("/admin/enquiries","enquiries"),
                               ("/admin/settings/homepage","homepage settings"),("/admin/settings/business","business info"),("/admin/settings/contact","contact info"),("/admin/settings/social","social links"),("/admin/settings/hours","hours"),("/admin/faqs","FAQs"),("/admin/account","password")]:
                pg.goto(BASE+path,wait_until="load"); pg.wait_for_timeout(300); audit(pg,f"admin {label} [{name}]")
            if name=="phone":
                pg.goto(BASE+"/admin",wait_until="load"); pg.click("summary"); pg.wait_for_timeout(300); audit(pg,"admin dashboard with mobile menu open [phone]")
            c.close()
    axe_admin()

    # ---------- keyboard and user-preference behaviour (normal CSP stays ON)
    @section("keyboard")
    def keyboard():
        c=b.new_context(viewport={"width":1280,"height":900}); pg=c.new_page()
        pg.goto(BASE+"/",wait_until="load"); pg.keyboard.press("Tab")
        info=pg.evaluate("()=>{const e=document.activeElement;const r=e.getBoundingClientRect();return {t:e.textContent.trim(),vis:r.top>=0&&r.left>=0&&r.width>10,href:e.getAttribute('href')}}")
        chk("first Tab stop is a visible 'Skip to content' link", info["t"]=="Skip to content" and info["vis"] and info["href"]=="#main", str(info))
        pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
        chk("activating the skip link moves focus into the main landmark", pg.evaluate("document.activeElement.id")=="main" and pg.url.endswith("#main"))
        pg.goto(BASE+"/",wait_until="load"); bad=[]
        for i in range(14):
            pg.keyboard.press("Tab"); r=pg.evaluate("()=>{const e=document.activeElement;const s=getComputedStyle(e);return {tag:e.tagName,txt:(e.textContent||e.name||'').trim().slice(0,20),o:s.outlineStyle,w:parseFloat(s.outlineWidth),bs:s.boxShadow}}")
            if not ((r["o"]!="none" and r["w"]>0) or r["bs"]!="none"): bad.append(r)
        chk("every one of the first 14 keyboard focus stops shows a visible focus ring", not bad, str(bad[:3]))
        pg.goto(BASE+"/contact",wait_until="load"); pg.wait_for_timeout(2000); pg.click("form button[type=submit]"); pg.wait_for_timeout(600)
        chk("after a failed submit, focus moves to the first invalid field", pg.evaluate("document.activeElement.name")=="customerName")
        chk("errors are linked to their fields (aria-describedby + role=alert)", pg.evaluate("()=>{const i=document.querySelector('input[name=customerName]');const d=document.getElementById(i.getAttribute('aria-describedby'));return i.getAttribute('aria-invalid')==='true'&&d&&d.getAttribute('role')==='alert'&&d.textContent.length>3}"))
        pg.goto(BASE+"/cars/"+SLUG,wait_until="load"); btn=pg.locator("button[aria-label^='View photo 1']"); btn.focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(400)
        chk("opening the photo viewer moves focus inside the dialog", pg.evaluate("document.querySelector('dialog').open && document.querySelector('dialog').contains(document.activeElement)"))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        chk("closing the viewer with Escape returns focus to the photo button", pg.evaluate("document.activeElement.getAttribute('aria-label')||''").startswith("View photo 1"))
        pg.goto(BASE+"/cars/"+SLUG,wait_until="load"); pg.get_by_role("button",name="Enquire Now").focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
        chk("'Enquire Now' works from the keyboard and reports expanded state", pg.locator("textarea[name=message]").count()==1 and pg.get_by_role("button",name="Enquire Now").get_attribute("aria-expanded")=="true")
        c.close()
        m=b.new_context(viewport={"width":390,"height":844}); mp=m.new_page(); mp.goto(BASE+"/cars",wait_until="load")
        chk("phone: detailed filters start collapsed, search stays visible", mp.locator("select[name=make]").is_hidden() and mp.locator("input[name=q]").is_visible())
        mp.locator("#filters-toggle").focus(); mp.keyboard.press("Space"); mp.wait_for_timeout(200)
        chk("phone: the Filters toggle works from the keyboard (Space)", mp.locator("select[name=make]").is_visible())
        m.close()
        rm=b.new_context(viewport={"width":1280,"height":900},reduced_motion="reduce"); rp=rm.new_page(); rp.goto(BASE+"/cars/"+SLUG,wait_until="load")
        chk("'reduce motion' setting disables smooth scrolling and transitions", rp.evaluate("getComputedStyle(document.querySelector(\"ul[aria-label$='photos']\")).scrollBehavior")=="auto" and rp.evaluate("parseFloat(getComputedStyle(document.querySelector('a[href=\"/cars\"]')).transitionDuration)")<0.01)
        rm.close()
    keyboard()

    @section("reflow")
    def reflow():
        c=b.new_context(viewport={"width":320,"height":640}); pg=c.new_page()
        for path in ["/","/cars","/cars/"+SLUG,"/contact","/about","/privacy","/terms","/nope"]:
            pg.goto(BASE+path,wait_until="load"); pg.wait_for_timeout(200)
            chk(f"320px wide (400% zoom): no horizontal scrolling on {path}", pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth"), str(pg.evaluate("[document.documentElement.scrollWidth,window.innerWidth]")))
        c.close()
        t=b.new_context(viewport={"width":1280,"height":900}); pg=t.new_page(); pg.goto(BASE+"/",wait_until="load"); pg.add_style_tag(content="*{line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important}") if False else None
        t.close()
    reflow()
    b.close()
summary()
