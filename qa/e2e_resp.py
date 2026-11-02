import sys, time, json, re, gzip, subprocess, os; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
SLUG="2023-seomake-roadster-gt-2-0"
PGLOG="/var/log/postgresql/postgresql-16-main.log"
VPS=[(360,740,"small phone"),(390,844,"phone"),(768,1024,"tablet"),(1024,768,"small laptop"),(1366,768,"laptop"),(1920,1080,"desktop")]
PAGES=["/","/cars","/cars/"+SLUG,"/contact","/about","/faq"]
TAP_JS="""()=>{const out=[];const sel='a[href],button,input:not([type=hidden]),select,textarea,summary,label[for]';
 for(const e of document.querySelectorAll(sel)){const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')continue;const r=e.getBoundingClientRect();if(r.width===0||r.height===0)continue;
  if(e.classList.contains('sr-only')||e.closest('.sr-only')||e.closest('[aria-hidden=true]'))continue;
  if(e.tagName==='A'&&e.closest('p')&&cs.display==='inline')continue;
  out.push({t:(e.getAttribute('aria-label')||e.textContent||e.name||e.tagName).trim().slice(0,28),w:Math.round(r.width),h:Math.round(r.height),tag:e.tagName})}
 return out}"""
OBS="""window.__cls=0;window.__lcp=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});
new PerformanceObserver(l=>{const es=l.getEntries();window.__lcp=es[es.length-1].startTime}).observe({type:'largest-contentful-paint',buffered:true})}catch(e){}"""

with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"])
    @section("viewports")
    def viewports():
        for w,h,name in VPS:
            c=b.new_context(viewport={"width":w,"height":h}); pg=c.new_page(); bad=[]
            for path in PAGES:
                pg.goto(BASE+path,wait_until="load"); pg.wait_for_timeout(150)
                if not pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth"): bad.append(path)
            chk(f"{w}x{h} ({name}): no horizontal overflow on {len(PAGES)} key pages", not bad, str(bad))
            pg.goto(BASE+"/",wait_until="load"); menu=pg.get_by_role("button",name="Menu").is_visible(); desk=pg.locator("header nav.hidden, header nav").first.is_visible() if w>=768 else False
            chk(f"{w}x{h}: navigation adapts ({'desktop links' if w>=768 else 'hamburger menu'})", (not menu and pg.get_by_role("link",name="Contact").first.is_visible()) if w>=768 else menu)
            c.close()
    viewports()

    @section("mobile-ux")
    def mobile():
        m=b.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True); pg=m.new_page()
        pg.goto(BASE+"/cars",wait_until="load")
        chk("phone: filters collapsed by default, search visible, toggle shows 'Filters'", pg.locator("select[name=make]").is_hidden() and pg.locator("input[name=q]").is_visible() and pg.locator("label[for=filters-toggle]").inner_text().strip()=="Filters")
        pg.locator("label[for=filters-toggle]").tap(); pg.wait_for_timeout(200); chk("phone: tapping Filters reveals every filter", all(pg.locator(f"[name={n}]").first.is_visible() for n in ["make","model","bodyType","fuelType","transmission","location","minPrice","maxPrice","minYear","maxYear","maxMileage","sort"]))
        pg.goto(BASE+"/cars?make=Fillmake&fuelType=Petrol",wait_until="load")
        chk("phone: with active filters the panel is open and the toggle shows the count", pg.locator("select[name=make]").is_visible() and "Filters (2)" in pg.locator("label[for=filters-toggle]").inner_text())
        d=b.new_context(viewport={"width":1280,"height":900}); dp=d.new_page(); dp.goto(BASE+"/cars",wait_until="load")
        chk("desktop: all filters visible, no 'Filters' toggle", dp.locator("select[name=make]").is_visible() and dp.locator("label[for=filters-toggle]").is_hidden()); d.close()
        # car page contact bar
        pg.goto(BASE+"/cars/"+SLUG,wait_until="load"); bar=pg.locator("[aria-label='Quick contact']")
        chk("phone: sticky Call / WhatsApp / Enquire bar is shown on a car page", bar.is_visible() and bar.get_by_role("link",name="Call").get_attribute("href")=="tel:+919876543210" and "wa.me/919876543210" in bar.get_by_role("link",name="WhatsApp").get_attribute("href") and bar.get_by_role("link",name="Enquire").get_attribute("href")=="#enquire")
        chk("phone: the bar stays pinned to the bottom of the screen while scrolling", pg.evaluate("()=>{window.scrollTo(0,300);const r=document.querySelector(\"[aria-label='Quick contact']\").getBoundingClientRect();return Math.abs(r.bottom-window.innerHeight)<2}"))
        pg.evaluate("window.scrollTo(0,document.body.scrollHeight)"); pg.wait_for_timeout(200)
        chk("phone: at the end of the page the bar rests ABOVE the footer (never covers it)", pg.evaluate("()=>document.querySelector(\"[aria-label='Quick contact']\").getBoundingClientRect().bottom<=document.querySelector('footer').getBoundingClientRect().top+1"))
        bar.get_by_role("link",name="Enquire").tap(); pg.wait_for_timeout(500)
        chk("phone: tapping Enquire opens the enquiry form directly", pg.locator("textarea[name=message]").count()==1 and pg.locator("textarea[name=message]").is_visible())
        pg.goto(BASE+"/cars/2021-seomake-sold-sedan",wait_until="load"); chk("sold car: no contact bar and no enquiry buttons", pg.locator("[aria-label='Quick contact']").count()==0 and pg.get_by_role("button",name="Enquire Now").count()==0)
        d=b.new_context(viewport={"width":1280,"height":900}); dp=d.new_page(); dp.goto(BASE+"/cars/"+SLUG,wait_until="load"); chk("desktop: the phone bar is hidden", dp.locator("[aria-label='Quick contact']").is_hidden()); d.close()
        # swipeable gallery
        pg.goto(BASE+"/cars/"+SLUG,wait_until="load"); g=pg.evaluate("()=>{const u=document.querySelector(\"ul[aria-label$='photos']\");const s=getComputedStyle(u);return {snap:s.scrollSnapType,ox:s.overflowX,sw:u.scrollWidth>u.clientWidth,n:u.children.length}}")
        chk("phone: photo gallery is a native swipe carousel (scroll-snap) with 3 slides", g["snap"].startswith("x") and g["ox"]=="auto" and g["sw"] and g["n"]==3, str(g))
        m.close()
    mobile()

    @section("tap-targets")
    def taps():
        m=b.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True); pg=m.new_page()
        for path in ["/","/cars","/cars/"+SLUG,"/contact","/about","/faq"]:
            pg.goto(BASE+path,wait_until="load"); pg.wait_for_timeout(200); items=pg.evaluate(TAP_JS)
            small=[i for i in items if i["h"]<44]
            chk(f"phone {path}: all {len(items)} touch targets are >= 44px tall", not small, str(small[:6]))
        pg.goto(BASE+"/cars/"+SLUG,wait_until="load"); pg.get_by_role("button",name="Enquire Now").tap(); pg.wait_for_timeout(300); items=pg.evaluate(TAP_JS)
        chk("phone: enquiry form fields and buttons are >= 44px tall", not [i for i in items if i["h"]<44], str([i for i in items if i["h"]<44][:6]))
        m.close()
    taps()

    @section("web-vitals")
    def vitals():
        for w,h,name in [(1280,900,"desktop"),(390,844,"phone")]:
            c=b.new_context(viewport={"width":w,"height":h}); pg=c.new_page(); pg.add_init_script(OBS)
            for path in ["/","/cars","/cars/"+SLUG,"/contact"]:
                pg.goto(BASE+path,wait_until="load"); pg.wait_for_timeout(2500); v=pg.evaluate("[window.__cls,window.__lcp]")
                chk(f"{name} {path}: CLS {v[0]:.3f} < 0.1 and LCP {v[1]:.0f} ms < 2500", v[0]<0.1 and v[1]<2500, str(v))
            c.close()
    vitals()

    @section("delivery")
    def delivery():
        c=b.new_context(); ctx_req=c.request; pg=c.new_page(); sizes={}
        def sz(path):
            tot=[]; pg2=c.new_page()
            pg2.on("response",lambda r: tot.append(len(gzip.compress(r.body()))) if r.url.endswith(".js") and r.status==200 else None)
            pg2.goto(BASE+path,wait_until="networkidle"); pg2.close(); return sum(tot)
        for path,limit in [("/",150),("/cars",150),("/cars/"+SLUG,170),("/contact",150)]:
            kb=sz(path)/1024; chk(f"first-load JavaScript for {path}: {kb:.0f} KB gzipped (budget {limit} KB)", kb<=limit, f"{kb:.0f}")
        pubcc=[ctx_req.get(BASE+u).headers.get("cache-control","") for u in ["/","/cars","/cars/"+SLUG,"/contact"]]
        chk("public pages allow the browser back/forward cache (no 'no-store') but still revalidate", all("no-store" not in c and "no-cache" in c for c in pubcc), str(pubcc))
        chk("admin pages stay no-store", "no-store" in ctx_req.get(BASE+"/admin/login").headers.get("cache-control",""))
        r=ctx_req.get(BASE+"/",headers={"Accept-Encoding":"gzip"}); chk("HTML responses are compressed (gzip)", r.headers.get("content-encoding")=="gzip", str(r.headers.get("content-encoding")))
        html=ctx_req.get(BASE+"/").text(); js=re.findall(r'/_next/static/[^"\\]+\.js',html)[0]; css=re.findall(r'/_next/static/[^"\\]+\.css',html)
        h=ctx_req.get(BASE+js,headers={"Accept-Encoding":"gzip"}).headers
        chk("static JS is immutable-cached for a year and compressed", "immutable" in h.get("cache-control","") and "31536000" in h.get("cache-control","") and h.get("content-encoding")=="gzip", str(h.get("cache-control")))
        chk("static CSS is immutable-cached for a year", css and "immutable" in ctx_req.get(BASE+css[0]).headers.get("cache-control",""))
        for path in ["/opengraph-image","/icon","/apple-icon"]: chk(f"{path} is cacheable", "max-age" in ctx_req.get(BASE+path).headers.get("cache-control",""))
        car=ctx_req.get(BASE+"/cars/"+SLUG).text(); imgs=re.findall(r"<img [^>]*>",car)
        gal=[i for i in imgs if "seomake" in i.lower() or "photo" in i.lower()][:6]
        first=[i for i in imgs if 'alt="2023 Seomake Roadster GT 2.0 photo 1"' in i]
        chk("car page: the first gallery photo is eager (not lazy) and preloaded in <head> (LCP)", first and 'loading="lazy"' not in first[0] and re.search(r'<link rel="preload" as="image"[^>]*seo-a1', car) is not None, first[0][:120] if first else "none")
        later=[i for i in imgs if 'photo 2"' in i or 'photo 3"' in i]; chk("car page: later gallery photos are lazy-loaded", later and all('loading="lazy"' in i for i in later), str(later[:1]))
        chk("car page: images are responsive (srcset + sizes) and served via the optimizer", all("srcSet" in i or "srcset" in i for i in imgs if "_next/image" in i) and any("_next/image" in i for i in imgs))
        cards=re.findall(r"<img [^>]*>",ctx_req.get(BASE+"/cars").text()); chk("inventory: every card image is lazy-loaded with a sizes hint", cards==[] or all('loading="lazy"' in i and "sizes=" in i for i in cards if "_next/image" in i))
        c.close()
    delivery()

    @section("db-queries")
    def queries():
        q("alter system set log_statement='all'"); q("select pg_reload_conf()"); time.sleep(1)
        c=b.new_context(); r=c.request
        def count(path):
            off=os.path.getsize(PGLOG); r.get(BASE+path); time.sleep(1.2)
            txt=open(PGLOG,errors="ignore").read()[off:]; lines=[l for l in txt.split("\n") if re.search(r"(execute [^:]*|statement): .*(SELECT|INSERT|UPDATE|DELETE)",l)]
            return len(lines), lines
        n_home,_=count("/"); n_a,la=count("/cars?make=Fillmake"); n_b,_=count("/cars?make=Seomake"); n_p2,_=count("/cars?page=2"); n_car,lc=count("/cars/"+SLUG); n_car2,_=count("/cars/2020-fillmake-model-1")
        print("   statements -> home:",n_home," /cars (12 cars):",n_a," /cars (3 cars):",n_b," /cars?page=2:",n_p2," car (3 photos):",n_car," car (0 photos):",n_car2)
        chk("inventory page issues the same number of queries for 12 cars as for 3 (no N+1)", n_a==n_b==n_p2, f"{n_a},{n_b},{n_p2}")
        chk("car page issues the same number of queries with 3 photos as with none (no N+1)", n_car==n_car2, f"{n_car},{n_car2}")
        chk("every public page needs <= 20 database queries", max(n_home,n_a,n_car)<=20, f"{n_home},{n_a},{n_car}")
        chk("filter dropdowns use SQL GROUP BY (the database does the work, not the app)", sum("GROUP BY" in l.upper() for l in la)>=6, str(sum("GROUP BY" in l.upper() for l in la)))
        q("alter system reset log_statement"); q("select pg_reload_conf()"); c.close()
    queries()
    b.close()
summary()
