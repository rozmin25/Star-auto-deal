import sys, time, json, re, io; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
from PIL import Image
import xml.etree.ElementTree as ET
SITE="https://www.stardeal.example"
SLUG="2023-seomake-roadster-gt-2-0"

META_JS="""()=>{const m=(s)=>{const e=document.querySelector(s);return e?e.getAttribute('content'):null};
 const heads=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h=>+h.tagName[1]);
 return {title:document.title, desc:m('meta[name=description]'), canonical:(document.querySelector('link[rel=canonical]')||{getAttribute:()=>null}).getAttribute('href'), robots:m('meta[name=robots]'),
  og:{title:m('meta[property="og:title"]'),desc:m('meta[property="og:description"]'),url:m('meta[property="og:url"]'),type:m('meta[property="og:type"]'),site:m('meta[property="og:site_name"]'),image:m('meta[property="og:image"]'),alt:m('meta[property="og:image:alt"]')},
  tw:{card:m('meta[name="twitter:card"]'),title:m('meta[name="twitter:title"]'),image:m('meta[name="twitter:image"]')},
  lang:document.documentElement.lang, viewport:m('meta[name=viewport]'), theme:m('meta[name=theme-color]'), h:heads, h1:heads.filter(x=>x===1).length,
  noAlt:[...document.images].filter(i=>!i.hasAttribute('alt')).length, mains:document.querySelectorAll('main').length, banners:document.querySelectorAll('header').length, footers:document.querySelectorAll('footer').length,
  ld:[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>s.textContent)}}"""

def flat(raw):
    out=[]
    for x in raw:
        j=json.loads(x); out+= j if isinstance(j,list) else [j]
    return out

with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"])
    ctx=b.new_context(viewport={"width":1280,"height":900}); pg=ctx.new_page()
    def meta(path):
        pg.goto(BASE+path,wait_until="load"); return pg.evaluate(META_JS)

    @section("meta")
    def metas():
        pages={"/":"/","/cars":"/cars","/cars/"+SLUG:"/cars/"+SLUG,"/about":"/about","/faq":"/faq","/contact":"/contact","/privacy":"/privacy","/terms":"/terms"}
        titles=[]
        for path,canon in pages.items():
            m=meta(path); titles.append(m["title"])
            chk(f"{path}: title present and <= 70 chars", m["title"] and len(m["title"])<=70, m["title"])
            chk(f"{path}: meta description 50-165 chars", m["desc"] and 50<=len(m["desc"])<=165, str(len(m["desc"] or "")))
            exp=SITE+("" if canon=="/" else canon)
            chk(f"{path}: canonical URL is absolute and correct", m["canonical"]==exp, f"{m['canonical']} vs {exp}")
            o=m["og"]; chk(f"{path}: Open Graph title/description/url/type/site/image complete", all([o["title"],o["desc"],o["type"]=="website",o["site"]=="Star Auto Deal",o["image"] and o["image"].startswith("http")]) and o["url"]==exp, str(o))
            chk(f"{path}: twitter card is summary_large_image with image", m["tw"]["card"]=="summary_large_image" and bool(m["tw"]["image"]))
            chk(f"{path}: exactly one <h1>, no skipped heading levels", m["h1"]==1 and m["h"][0]==1 and all(b_<=a+1 for a,b_ in zip(m["h"],m["h"][1:])), str(m["h"]))
            chk(f"{path}: every image has an alt attribute", m["noAlt"]==0, str(m["noAlt"]))
            chk(f"{path}: html lang, viewport, theme-color, one main/header/footer landmark", m["lang"]=="en-IN" and "width=device-width" in (m["viewport"] or "") and m["theme"]=="#ffffff" and (m["mains"],m["banners"],m["footers"])==(1,1,1), str((m["lang"],m["viewport"],m["theme"],m["mains"],m["banners"],m["footers"])))
            chk(f"{path}: indexable (no noindex)", not m["robots"] or "noindex" not in m["robots"], str(m["robots"]))
        chk("every page has a unique title", len(set(titles))==len(titles), str(titles))
    metas()

    @section("car-page")
    def carpage():
        m=meta("/cars/"+SLUG)
        chk("car title contains year, make, model, variant", "2023 Seomake Roadster GT 2.0" in m["title"], m["title"])
        chk("car description has price, mileage, fuel, transmission, location and dealer name", all(x in m["desc"] for x in ["₹27,50,000","12,000 km","Diesel","Automatic","Test City","Star Auto Deal"]), m["desc"])
        chk("car og:image is the car's own primary photo", m["og"]["image"]=="https://res.cloudinary.com/demo/image/upload/v1/seo-a1.jpg" and m["tw"]["image"]==m["og"]["image"], str(m["og"]["image"]))
        lds=flat(m["ld"])
        car=[x for x in lds if x["@type"]=="Car"][0]; bc=[x for x in lds if x["@type"]=="BreadcrumbList"][0]
        chk("Car JSON-LD parses and has offer price, INR, InStock, mileage, brand, 3 images, sku", car["offers"]["price"]==2750000 and car["offers"]["priceCurrency"]=="INR" and car["offers"]["availability"].endswith("InStock") and car["mileageFromOdometer"]["value"]==12000 and car["brand"]["name"]=="Seomake" and len(car["image"])==3 and car["sku"]=="SEO-1", json.dumps(car)[:300])
        chk("Car JSON-LD URL is the canonical absolute URL; seller is the dealer", car["url"]==f"{SITE}/cars/{SLUG}" and car["offers"]["seller"]["name"]=="Star Auto Deal")
        chk("Breadcrumb JSON-LD has Home > Cars > car with absolute URLs", [i["name"] for i in bc["itemListElement"]]==["Home","Cars","2023 Seomake Roadster GT 2.0"] and bc["itemListElement"][1]["item"]==SITE+"/cars")
        raw=ctx.request.get(BASE+"/cars/"+SLUG).text()
        ld_blocks=re.findall(r'<script type="application/ld\+json">(.*?)</script>',raw,re.S)
        chk("hostile </script> in a description cannot break out of the JSON-LD block", len(ld_blocks)==2 and "<" not in "".join(ld_blocks) and "window.__ldpwn" in ld_blocks[0] and "&lt;/script&gt;" in raw or "\\u003c/script\\u003e" in raw)
        pg.goto(BASE+"/cars/"+SLUG,wait_until="load"); pg.wait_for_timeout(500)
        chk("the injected script never ran", pg.evaluate("window.__ldpwn")is None)
        chk("breadcrumb is a real ordered list with the current page marked", pg.locator("nav[aria-label=Breadcrumb] ol li").count()==5 and pg.locator("[aria-current=page]").count()==1)
        # states
        ms=meta("/cars/2021-seomake-sold-sedan"); sold=[x for x in flat(ms["ld"]) if x["@type"]=="Car"][0]
        chk("sold car: JSON-LD says SoldOut, page stays indexable", sold["offers"]["availability"].endswith("SoldOut") and "noindex" not in (ms["robots"] or ""))
        mr=meta("/cars/2022-seomake-reserved-hatch"); res=[x for x in flat(mr["ld"]) if x["@type"]=="Car"][0]; chk("reserved car: LimitedAvailability", res["offers"]["availability"].endswith("LimitedAvailability"))
        demo=q("select slug from \"Car\" where \"isDemo\" limit 1"); md=meta("/cars/"+demo)
        chk("demo car: noindex and NO structured data", "noindex" in (md["robots"] or "") and not any(x["@type"]=="Car" for x in flat(md["ld"])), str(md["robots"]))
        r=ctx.request.get(BASE+"/cars/does-not-exist"); mn=meta("/cars/does-not-exist")
        chk("unknown car: real 404 status and noindex", r.status==404 and "noindex" in (mn["robots"] or ""), f"{r.status} {mn['robots']}")
    carpage()

    @section("home-ld")
    def home():
        m=meta("/"); lds=flat(m["ld"]); dealer=[x for x in lds if x["@type"]=="AutoDealer"][0]
        chk("home JSON-LD: AutoDealer with the REAL phone, email, address, social links", dealer["telephone"]=="+91 98765 43210" and dealer["email"]=="sales@stardeal.example" and dealer["address"]["streetAddress"]=="12 Test Road, Test City" and "https://facebook.com/stardealtest" in dealer["sameAs"] and any("instagram.com/star.autodeal" in u for u in dealer["sameAs"]), json.dumps(dealer)[:300])
        chk("home JSON-LD also has WebSite with a search action", any(x["@type"]=="WebSite" and "search_term_string" in json.dumps(x) for x in lds))
        q("update \"BusinessSettings\" set phone='+00 00000 00000 (placeholder)', email='placeholder@example.com', address='Placeholder address - update in admin'")
        m2=meta("/"); d2=[x for x in flat(m2["ld"]) if x["@type"]=="AutoDealer"][0]
        chk("placeholder contact details are NEVER published in structured data", not any(k in d2 for k in ["telephone","email","address"]), json.dumps(d2)[:200])
        q("update \"BusinessSettings\" set phone='+91 98765 43210', email='sales@stardeal.example', address='12 Test Road, Test City'")
    home()

    @section("inventory-seo")
    def inventory():
        m=meta("/cars?make=Fillmake"); chk("filtered list: noindex,follow and canonical points to /cars", "noindex" in m["robots"] and "follow" in m["robots"] and m["canonical"]==SITE+"/cars", str((m["robots"],m["canonical"])))
        m=meta("/cars?sort=price-asc"); chk("sorted list is noindex", "noindex" in (m["robots"] or ""))
        m=meta("/cars?q=roadster"); chk("search results are noindex", "noindex" in (m["robots"] or ""))
        m=meta("/cars?page=2"); chk("page 2 is indexable with its own canonical and title", m["canonical"]==SITE+"/cars?page=2" and "Page 2" in m["title"] and "noindex" not in (m["robots"] or ""), str((m["canonical"],m["title"],m["robots"])))
        m=meta("/cars?page=2&make=Fillmake"); chk("filtered page 2 is noindex and canonical /cars", "noindex" in (m["robots"] or "") and m["canonical"]==SITE+"/cars")
        m=meta("/cars?utm_source=instagram"); chk("tracking parameters do not create indexable duplicates", m["canonical"]==SITE+"/cars" or "noindex" in (m["robots"] or ""), str((m["canonical"],m["robots"])))
        pg.goto(BASE+"/cars?page=2",wait_until="load"); chk("page 2 lists the remaining cars", pg.locator("article").count()>=1)
        chk("inventory cards use <h2> under the page <h1>", pg.locator("article h2").count()>=1 and pg.locator("article h3").count()==0)
    inventory()

    @section("assets")
    def assets():
        for path,w,h in [("/opengraph-image",1200,630),("/icon",64,64),("/apple-icon",180,180)]:
            r=ctx.request.get(BASE+path); im=Image.open(io.BytesIO(r.body())) if r.status==200 else None
            chk(f"{path}: PNG {w}x{h}", r.status==200 and r.headers["content-type"]=="image/png" and im.size==(w,h), f"{r.status} {im.size if im else ''}")
        chk("OG image is cacheable", "max-age" in ctx.request.get(BASE+"/opengraph-image").headers.get("cache-control",""))
        rb=ctx.request.get(BASE+"/robots.txt").text(); chk("robots.txt blocks /admin and /api and links the sitemap", "Disallow: /admin" in rb and "Disallow: /api" in rb and f"Sitemap: {SITE}/sitemap.xml" in rb, rb)
        x=ctx.request.get(BASE+"/sitemap.xml"); chk("sitemap.xml is served as XML", x.status==200 and "xml" in x.headers["content-type"])
        ns={"s":"http://www.sitemaps.org/schemas/sitemap/0.9","i":"http://www.google.com/schemas/sitemap-image/1.1"}; root=ET.fromstring(x.text())
        urls=[u.find("s:loc",ns).text for u in root.findall("s:url",ns)]
        chk("sitemap lists the 7 static pages with absolute URLs", all(SITE+p in urls for p in ["","/cars","/about","/faq","/contact","/privacy","/terms"]) and all(u.startswith(SITE) for u in urls))
        chk("sitemap lists real cars (available, reserved, sold) and excludes demo cars", f"{SITE}/cars/{SLUG}" in urls and f"{SITE}/cars/2021-seomake-sold-sedan" in urls and not any("demo-" in u for u in urls), str(urls[:12]))
        a=[u for u in root.findall("s:url",ns) if u.find("s:loc",ns).text==f"{SITE}/cars/{SLUG}"][0]
        chk("sitemap car entry has lastmod, priority and its photo", a.find("s:lastmod",ns) is not None and a.find("s:priority",ns).text=="0.8" and a.find("i:image/i:loc",ns).text.endswith("seo-a1.jpg"))
        q("update \"BusinessSettings\" set \"showSoldCars\"=false"); urls2=[u.find("s:loc",ns).text for u in ET.fromstring(ctx.request.get(BASE+"/sitemap.xml").text()).findall("s:url",ns)]
        chk("sitemap drops sold cars when the dealership hides them", f"{SITE}/cars/2021-seomake-sold-sedan" not in urls2); q("update \"BusinessSettings\" set \"showSoldCars\"=true")
        chk("404 pages for unknown URLs have no secrets and a friendly message", "Page not found" in ctx.request.get(BASE+"/nope").text() or "not found" in ctx.request.get(BASE+"/nope").text().lower())
    assets()
    b.close()
summary()
