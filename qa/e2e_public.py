import sys, re, time; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
A="2022-toyota-fortuner-2-8-4x4-at"
def titles(pg): return [t.strip() for t in pg.locator("article h2").all_inner_texts()]
def prices(pg): return [int(re.search(r"₹([\d,]+)",a).group(1).replace(",","")) for a in pg.locator("article").all_inner_texts()]
def years(pg): return [int(t.split()[0]) for t in titles(pg)]
def count_text(pg): return pg.locator("[aria-live=polite]").inner_text().strip()
def n_found(pg): return int(re.match(r"(\d+)",count_text(pg)).group(1))

with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"]); ctx=b.new_context(viewport={"width":1280,"height":900}); pg=ctx.new_page()
    def go(qs): pg.goto(BASE+"/cars"+qs,wait_until="load")

    @section("home")
    def home():
        pg.goto(BASE+"/",wait_until="load"); t=pg.inner_text("body")
        chk("home: hero headline, description and both buttons", pg.locator("h1").count()==1 and pg.get_by_role("link",name="Browse Cars").first.is_visible() and pg.get_by_role("link",name="Contact Us").first.is_visible())
        feat=pg.locator("section:has(h2:has-text('Featured cars')) article")
        chk("home: featured section shows exactly the 3 featured, non-sold cars", feat.count()==3, str(feat.count()))
        ft=feat.first.inner_text()
        chk("home: featured card shows image, make/model/year, price, mileage, fuel, transmission, availability, View details", feat.first.locator("img").count()==1 and all(x in " ".join(feat.all_inner_texts()) for x in ["2022 Toyota Fortuner","₹35,00,000","21,000 km","Diesel","Automatic","Available","View details"]), ft)
        chk("home: 'Why choose us' has the five items", all(x in t for x in ["Quality Cars","Transparent Pricing","Trusted Service","Customer Support","Easy Enquiry"]))
        body_links=pg.locator("section:has(h2:has-text('Browse by body type')) a").all_inner_texts()
        chk("home: body-type shortcuts list every body type with cars still for sale (the only Luxury car is sold, so it is not offered)", set(body_links)=={"SUV","Sedan","Hatchback"}, str(body_links))
        pg.locator("section:has(h2:has-text('Browse by body type')) a",has_text="SUV").click(); pg.wait_for_url("**/cars?bodyType=SUV",timeout=15000)
        chk("home: body-type link filters the inventory to SUVs only (3 cars)", n_found(pg)==3 and all(any(k in x for k in ["Fortuner","Creta","Nexon"]) for x in titles(pg)), str(titles(pg)))
        pg.goto(BASE+"/",wait_until="load"); chk("home: enquiry/CTA section with WhatsApp, contact and Instagram", pg.get_by_text("Looking for something specific?").is_visible() and pg.locator("main a[href*='wa.me/919876543210']").count()>=1 and pg.locator("main a[href*='instagram.com/star.autodeal']").count()>=1)
        f=pg.locator("footer").inner_text(); fl=pg.locator("footer a").evaluate_all("els=>els.map(e=>e.getAttribute('href'))")
        chk("footer: phone, WhatsApp, email, address, hours, Instagram, quick links, Privacy, Terms", all(x in f for x in ["+91 98765 43210","sales@stardeal.example","12 Test Road, Test City","Monday: 10:00 AM - 7:00 PM","Sunday: Closed","Privacy Policy","Terms","Follow us on Instagram"]) and any("wa.me" in (h or "") for h in fl) and "/privacy" in fl and "/terms" in fl and "/cars" in fl)
    home()

    @section("navigation")
    def nav():
        for label,path,h1 in [("Cars","/cars","Inventory"),("About","/about","About"),("FAQs","/faq","Frequently asked"),("Contact","/contact","Contact"),("Home","/","")]:
            pg.goto(BASE+"/",wait_until="load"); pg.locator("header nav").get_by_role("link",name=label,exact=True).click(); pg.wait_for_url("**"+path if path!="/" else BASE+"/",timeout=15000)
            chk(f"nav: '{label}' goes to {path}", (h1 in pg.locator("h1").first.inner_text()) if h1 else pg.locator("h1").count()==1)
        pg.goto(BASE+"/",wait_until="load"); chk("nav: header WhatsApp button uses the settings number", "wa.me/919876543210" in pg.locator("header a:has-text('WhatsApp us')").get_attribute("href"))
        pg.locator("header a",has_text="Star Auto Deal").first.click(); pg.wait_for_url(BASE+"/"); chk("nav: logo returns home", True)
        m=b.new_context(viewport={"width":390,"height":844}); mp=m.new_page(); mp.goto(BASE+"/",wait_until="load"); mp.get_by_role("button",name="Menu").click()
        chk("mobile nav: hamburger shows all links and the WhatsApp/Call buttons", all(mp.get_by_role("link",name=x,exact=True).first.is_visible() for x in ["Home","Cars","About","FAQs","Contact"]) and mp.locator("#mobile-nav a:has-text('WhatsApp us')").is_visible() and mp.locator("#mobile-nav a:has-text('Call us')").is_visible())
        mp.get_by_role("link",name="Contact",exact=True).first.click(); mp.wait_for_url("**/contact",timeout=15000); chk("mobile nav: link navigates", True); m.close()
    nav()

    @section("search")
    def search():
        go(""); chk("inventory: default shows all 16 cars (sold included while 'show sold' is on) with a count", n_found(pg)==16 and "cars found" in count_text(pg))
        for qs,expect,label in [("?q=swift",1,"model"),("?q=FORTUNER",1,"upper-case"),("?q=toyota",1,"make"),("?q=honda%20city",1,"two words (make + model)"),("?q=diesel%20suv",2,"keywords (fuel + body type)"),("?q=white",1,"colour keyword"),("?q=mumbai",2,"location keyword"),("?q=zzzz",0,"no match"),("?q=%20%20swift%20%20",1,"extra spaces")]:
            go(qs); chk(f"search '{qs[3:]}' ({label}) -> {expect} result(s)", n_found(pg)==expect, str(n_found(pg)))
        go("?q=zzzz"); chk("no results shows a helpful message", "No cars match" in pg.inner_text("main"))
        go("?q=swift"); chk("search term stays in the box after searching", pg.input_value("input[name=q]")=="swift")
    search()

    @section("filters")
    def filters():
        cases=[("?make=Toyota",1),("?make=toyota",1),("?model=Creta",1),("?minPrice=1000000&maxPrice=1500000",2),("?minYear=2021&maxYear=2023",3),("?fuelType=Electric",1),("?fuelType=Diesel",2),("?transmission=Manual",12),
               ("?bodyType=SUV",3),("?bodyType=Luxury",1),("?maxMileage=35000",3),("?location=Pune",2),("?availability=SOLD",1),("?availability=RESERVED",1),("?availability=AVAILABLE",14),
               ("?fuelType=Diesel&bodyType=SUV&location=Pune",1),("?fuelType=Petrol&transmission=Manual&minYear=2019&maxPrice=1000000",2),("?make=Toyota&fuelType=Electric",0)]
        for qs,expect in cases:
            go(qs); chk(f"filter {qs} -> {expect}", n_found(pg)==expect, str(n_found(pg)))
        go("?fuelType=Diesel&bodyType=SUV"); chk("filters are pre-selected in the form from the URL", pg.input_value("select[name=fuelType]")=="Diesel" and pg.input_value("select[name=bodyType]")=="SUV")
        go(""); pg.select_option("select[name=bodyType]","Sedan"); pg.select_option("select[name=location]","Pune"); pg.click("button:has-text('Apply filters')"); pg.wait_for_url("**bodyType=Sedan**",timeout=15000)
        chk("applying the filter form works and shows only Honda City", titles(pg)==["2019 Honda City ZX CVT"], str(titles(pg)))
        pg.click("a:has-text('Reset')"); pg.wait_for_url(BASE+"/cars",timeout=15000); chk("Reset clears every filter", n_found(pg)==16)
        opts=pg.locator("select[name=make] option").all_inner_texts(); chk("brand dropdown lists each make in stock (sorted)", opts[1:]==sorted(opts[1:]) and set(opts[1:])=={"BMW","Fillmake","Honda","Hyundai","Maruti","Tata","Toyota"}, str(opts))
        go("?minPrice=abc&maxPrice=-5&page=abc&sort=bogus"); chk("garbage filter values are ignored, page still works", n_found(pg)==16)
    filters()

    @section("sorting")
    def sorting():
        go("?sort=price-asc"); p_=prices(pg); chk("sort price low to high", p_==sorted(p_) and p_[0]==301000, str(p_[:4]))
        go("?sort=price-desc"); p_=prices(pg); chk("sort price high to low", p_==sorted(p_,reverse=True) and p_[0]==3500000, str(p_[:4]))
        go("?sort=newest"); y=years(pg); chk("sort newest model year first", y==sorted(y,reverse=True) and y[0]==2023, str(y))
        go("?sort=oldest"); y=years(pg); chk("sort oldest model year first", y==sorted(y) and y[0]==2017, str(y))
        go("?sort=recent"); chk("sort recently added: newest listing first", titles(pg)[0].startswith("2023 Tata Nexon EV"), titles(pg)[0])
        go(""); chk("default sort is recently added", titles(pg)[0].startswith("2023 Tata Nexon EV"))
        go("?fuelType=Petrol&sort=price-asc"); p_=prices(pg); chk("sorting works together with filters", p_==sorted(p_) and n_found(pg)==13, str(n_found(pg)))
        go("?sort=price-asc"); pg.select_option("select[name=sort]","price-desc"); pg.click("button:has-text('Apply filters')"); pg.wait_for_url("**sort=price-desc**",timeout=15000); chk("changing the Sort dropdown re-sorts", prices(pg)[0]==3500000)
    sorting()

    @section("pagination")
    def paging():
        go(""); chk("page 1 shows 12 cars and 'Page 1 of 2'", len(titles(pg))==12 and "Page 1 of 2" in pg.inner_text("nav[aria-label=Pagination]"))
        first=titles(pg); pg.click("nav[aria-label=Pagination] a:has-text('Next')"); pg.wait_for_url("**page=2",timeout=15000)
        second=titles(pg); chk("page 2 shows the remaining 4 cars, no duplicates across pages", len(second)==4 and not set(first)&set(second) and len(set(first+second))==16, str(len(second)))
        chk("page 2 has Previous but no Next", pg.locator("nav[aria-label=Pagination] a:has-text('Previous')").count()==1 and pg.locator("nav[aria-label=Pagination] a:has-text('Next')").count()==0)
        pg.click("nav[aria-label=Pagination] a:has-text('Previous')"); pg.wait_for_url(BASE+"/cars",timeout=15000); chk("Previous returns to page 1 (clean URL)", titles(pg)==first)
        go("?fuelType=Petrol&sort=price-asc"); a1=titles(pg); pg.click("nav[aria-label=Pagination] a:has-text('Next')"); pg.wait_for_url("**page=2**",timeout=15000)
        chk("pagination keeps filters and sort in the URL", "fuelType=Petrol" in pg.url and "sort=price-asc" in pg.url and not set(a1)&set(titles(pg)))
        go("?page=99"); pg.wait_for_url("**page=2",timeout=15000); chk("a page number past the end redirects to the last real page", len(titles(pg))==4 and "Page 2 of 2" in pg.inner_text("nav[aria-label=Pagination]"), pg.url)
        go("?bodyType=SUV&page=50"); chk("...and for a single-page result goes back to the clean list URL", pg.url.endswith("/cars?bodyType=SUV") and n_found(pg)==3, pg.url)
        go("?bodyType=SUV"); chk("single page of results shows no pagination", pg.locator("nav[aria-label=Pagination]").count()==0)
    paging()

    @section("sharing")
    def sharing():
        c2=b.new_context(); p2=c2.new_page(); p2.goto(BASE+"/cars?fuelType=Diesel&bodyType=SUV&sort=price-desc",wait_until="load")
        chk("a shared filtered URL opens with the same results, order and form state", titles(p2)[0].startswith("2022 Toyota Fortuner") and len(titles(p2))==2 and p2.input_value("select[name=sort]")=="price-desc"); c2.close()
    sharing()

    @section("car-detail")
    def detail():
        pg.goto(f"{BASE}/cars/{A}",wait_until="load"); t=pg.inner_text("main")
        chk("car page: title, price, availability badge", pg.locator("h1").inner_text()=="2022 Toyota Fortuner 2.8 4x4 AT" and "₹35,00,000" in t and pg.locator("main").get_by_text("Available",exact=True).first.is_visible())
        specs=pg.locator("dl").inner_text()
        for x in ["Make","Toyota","Model","Fortuner","Variant","2.8 4x4 AT","Year","2022","Registration year","Mileage","21,000 km","Fuel","Diesel","Transmission","Automatic","Body type","SUV","Engine","2.8L diesel","Colour","White","Owners","Insurance","Valid till Dec 2027","Location","Mumbai","Stock ID","ST-001"]: 
            if x not in specs: chk(f"car page: specification '{x}' shown", False, specs[:200]); break
        else: chk("car page: all 15 specifications are shown", True)
        chk("car page: features and description", all(x in t for x in ["Sunroof","Rear camera","Leather seats","Single owner, full service history."]))
        chk("car page: Enquire Now, Request Callback, WhatsApp and Call buttons", pg.get_by_role("button",name="Enquire Now").is_visible() and pg.get_by_role("button",name="Request Callback").is_visible() and "Is%20it%20still%20available" in pg.locator("main a:has-text('WhatsApp us')").first.get_attribute("href") and pg.locator("main a[href='tel:+919876543210']").count()>=1)
        pg.goto(BASE+"/cars/2020-maruti-swift-vxi",wait_until="load"); chk("reserved car: 'Reserved' badge, can still be enquired about", pg.locator("main").get_by_text("Reserved",exact=True).first.is_visible() and pg.get_by_role("button",name="Enquire Now").is_visible())
        pg.goto(BASE+"/cars/2018-bmw-3-series-320d",wait_until="load"); chk("sold car: 'SOLD' badge, no enquiry buttons, link to available cars", pg.locator("main").get_by_text("SOLD",exact=True).first.is_visible() and pg.get_by_role("button",name="Enquire Now").count()==0 and pg.get_by_role("link",name="See available cars").count()==1)
        r=ctx.request.get(BASE+"/cars/nope"); chk("unknown car: 404 page", r.status==404)
        pg.goto(BASE+"/cars",wait_until="load"); pg.locator("article",has_text="Fortuner").click(); pg.wait_for_url(f"**/cars/{A}",timeout=15000); chk("clicking a card opens that car's page", pg.locator("h1").inner_text().startswith("2022 Toyota"))
        pg.goto(BASE+"/contact",wait_until="load"); t=pg.inner_text("main"); chk("contact page: address, hours, email, Maps link, Instagram and form", all(x in t for x in ["12 Test Road, Test City","Monday: 10:00 AM - 7:00 PM","sales@stardeal.example","Open in Maps","@star.autodeal","Send us a message"]) and pg.locator("form").count()==1)
    detail()

    @section("gallery")
    def gallery():
        pg.goto(f"{BASE}/cars/{A}",wait_until="load"); pg.wait_for_timeout(1500)
        chk("gallery: 3 slides, 3 thumbnails, all images load", pg.locator("ul[aria-label$='photos'] li").count()==3 and pg.locator("button[aria-label^='Show photo']").count()==3 and pg.evaluate("[...document.querySelectorAll(\"ul[aria-label$='photos'] img\")].every(i=>i.complete&&i.naturalWidth>0)"))
        chk("gallery: photo counter is readable (white text on its dark badge) in the light theme", pg.evaluate("""()=>{const e=[...document.querySelectorAll('p')].find(p=>/^\\d+ \\/ \\d+$/.test(p.textContent.trim()));const c=getComputedStyle(e);return c.color==='rgb(255, 255, 255)'&&parseFloat(c.backgroundColor.match(/[\\d.]+/g)[3])>0.4}"""))
        pg.locator("button[aria-label='Show photo 3']").click(); pg.wait_for_timeout(900); chk("gallery: thumbnail jumps to photo 3 (counter + highlight)", pg.get_by_text("3 / 3").first.is_visible() and pg.locator("button[aria-label='Show photo 3']").get_attribute("aria-current")=="true")
        pg.locator("button[aria-label='Next photo']").first.click(); pg.wait_for_timeout(900); chk("gallery: next arrow wraps around to photo 1", pg.get_by_text("1 / 3").first.is_visible())
        pg.locator("button[aria-label^='View photo 1']").click(); pg.wait_for_timeout(400); chk("gallery: full-screen viewer opens", pg.evaluate("document.querySelector('dialog').open"))
        pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(200); chk("full-screen viewer: arrow key moves to photo 2", pg.locator("dialog").get_by_text("2 / 3").is_visible())
        pg.locator("dialog button[aria-label='Close full screen viewer']").click(); pg.wait_for_timeout(300); chk("full-screen viewer: close button works, page gallery follows", not pg.evaluate("document.querySelector('dialog').open") and pg.get_by_text("2 / 3").first.is_visible())
        pg.goto(BASE+"/cars/2019-honda-city-zx-cvt",wait_until="load"); chk("single-photo car: no thumbnails or arrows", pg.locator("button[aria-label^='Show photo']").count()==0 and pg.locator("button[aria-label='Next photo']").count()==0)
    gallery()
    b.close()
summary()
