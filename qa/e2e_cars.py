import sys, time, glob; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
from PIL import Image
UP="/home/claude/run/.local-uploads"
def wait_db(sql,expected,timeout=45):
    end=time.time()+timeout; v=None
    while time.time()<end:
        v=q(sql)
        if v==expected: return True
        time.sleep(0.3)
    return False
def wait_gone(path,timeout=45):
    end=time.time()+timeout
    while time.time()<end:
        if not os.path.exists(path): return True
        time.sleep(0.3)
    return not os.path.exists(path)
def img_dims(url):
    import urllib.request
    data=urllib.request.urlopen(BASE+url).read(); im=Image.open(io.BytesIO(data)); return im.size, im.format, len(data)

with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"])
    ctx=b.new_context(viewport={"width":1280,"height":900}); pg=ctx.new_page(); pg.on("dialog",lambda d:d.accept())
    login(pg); pg.wait_for_url("**/admin",timeout=20000)
    base_cars=int(q('select count(*) from "Car"'))

    def fill_car(pg,**o):
        d=dict(make="Testmake",model="Roadster",variant="GT 2.0",year="2023",price="2750000",mileage="12000",fuel="Diesel",trans="Automatic",body="SUV",
               engine="2.0L turbo",color="Red",reg="2023",owners="1",insurance="Valid till 2027",desc="Great car",loc="Test City",stock="TST-001",featured=True,features="Sunroof\nRear camera")
        d.update(o)
        pg.fill("input[name=make]",d["make"]); pg.fill("input[name=model]",d["model"]); pg.fill("input[name=variant]",d["variant"])
        pg.fill("input[name=year]",d["year"]); pg.fill("input[name=price]",d["price"]); pg.fill("textarea[name=description]",d["desc"])
        pg.fill("input[name=mileage]",d["mileage"]); pg.select_option("select[name=fuelType]",d["fuel"]); pg.select_option("select[name=transmission]",d["trans"]); pg.select_option("select[name=bodyType]",d["body"])
        pg.fill("input[name=engine]",d["engine"]); pg.fill("input[name=color]",d["color"]); pg.fill("input[name=registrationYear]",d["reg"]); pg.fill("input[name=owners]",d["owners"])
        pg.fill("input[name=insurance]",d["insurance"]); pg.fill("input[name=location]",d["loc"]); pg.fill("input[name=stockId]",d["stock"])
        pg.set_checked("input[name=featured]",d["featured"]); pg.fill("textarea[name=features]",d["features"])

    @section("A-add")
    def add():
        pg.goto(BASE+"/admin/cars/new",wait_until="load")
        pg.click("button:has-text('Save car')"); pg.wait_for_timeout(4000)
        txt=pg.inner_text("body")
        chk("empty form shows validation errors", "Make is required" in txt and "Model is required" in txt, txt[:200])
        chk("empty form creates no car", int(q('select count(*) from "Car"'))==base_cars)
        # invalid values
        fill_car(pg,make="Testmake",price="-5",year="1850",reg="2020",fuel="Diesel"); pg.click("button:has-text('Save car')"); pg.wait_for_timeout(4000)
        txt=pg.inner_text("body")
        chk("bad price/year/registration rejected with messages", "Price must be at least 1" in txt and "Year must be at least 1980" in txt, txt[:300])
        # valid with photos
        fill_car(pg,price="2750000",year="2023",reg="2023")
        pg.set_input_files("input[aria-label='Choose photos']",["/tmp/fx/big.jpg","/tmp/fx/wide.png","/tmp/fx/small.webp"])
        pg.wait_for_function("document.querySelectorAll('img[alt^=\"Selected photo\"]').length===3",timeout=60000)
        chk("3 photo previews appear (incl. 8.8 MB JPEG resized in browser)", True)
        pg.click("button[aria-label='Move photo 3 earlier']"); pg.wait_for_timeout(300)
        chk("pending photo reorder works (first is 'Main photo')", pg.get_by_text("Main photo").count()==1)
        pg.click("button:has-text('Save car')")
        pg.wait_for_url("**/admin/cars/*/edit?created=1*",timeout=90000)
        chk("saved car redirects to its edit page with success note", pg.get_by_text("Car saved and live on the website").is_visible())
        row=q("select id||'|'||slug||'|'||featured||'|'||\"isDemo\"||'|'||coalesce(\"stockId\",'') from \"Car\" where make='Testmake'")
        cid,slug,feat,demo,stock=row.split("|")
        chk("slug auto-generated (SEO friendly)", slug=="2023-testmake-roadster-gt-2-0", slug)
        chk("featured saved, not demo, stock id saved", feat=="true" and demo=="false" and stock=="TST-001")
        chk("2 features saved", q(f"select count(*) from \"CarFeature\" where \"carId\"='{cid}'")=="2")
        imgs=q(f"select \"imageUrl\",\"sortOrder\",\"isPrimary\" from \"CarImage\" where \"carId\"='{cid}' order by \"sortOrder\"").split("\n")
        chk("3 images saved with sortOrder 0,1,2 and only #0 primary", [l.split("|")[1] for l in imgs]==["0","1","2"] and [l.split("|")[2] for l in imgs]==["t","f","f"], str(imgs))
        dims=[img_dims(l.split("|")[0]) for l in imgs]
        chk("order respected: [big jpg, small webp, wide png]", [max(d[0]) for d in dims]==[2000,800,2000] and dims[1][0]==(800,600), str(dims))
        chk("all stored as JPEG, each <= 4 MB (resized from 8.8 MB original)", all(d[1]=="JPEG" and d[2]<=4*1024*1024 for d in dims), str(dims))
        chk("stored files have random server-chosen names", all(re.fullmatch(r"/api/local-uploads/[a-f0-9]{32}\.jpg",l.split("|")[0]) for l in imgs))
        open("/tmp/car1.txt","w").write(f"{cid}|{slug}")
        # second car: slug collision
        pg.goto(BASE+"/admin/cars/new",wait_until="load"); fill_car(pg,stock="TST-002",featured=False)
        pg.click("button:has-text('Save car')"); pg.wait_for_url("**/admin/cars/*/edit?created=1*",timeout=60000)
        chk("duplicate make/model/year gets unique slug (-2)", q("select count(*) from \"Car\" where slug='2023-testmake-roadster-gt-2-0-2'")=="1")
        # duplicate stock id
        n=q('select count(*) from "Car"')
        pg.goto(BASE+"/admin/cars/new",wait_until="load"); fill_car(pg,stock="TST-001",model="Other"); pg.click("button:has-text('Save car')"); pg.wait_for_timeout(5000)
        chk("duplicate Stock ID rejected with clear message", "already used" in pg.inner_text("body") and q('select count(*) from "Car"')==n)
    add()

    @section("A-public")
    def public():
        cid,slug=open("/tmp/car1.txt").read().split("|")
        q(f"update \"Car\" set description='<script>alert(1)</script> Nice & clean' where id='{cid}'")
        r=ctx.request.get(f"{BASE}/cars/{slug}"); html=r.text()
        chk("new car page is live (200)", r.status==200)
        chk("description with <script> is escaped (XSS-safe)", "<script>alert(1)</script>" not in html and "&lt;script&gt;alert(1)&lt;/script&gt;" in html)
        pg2=ctx.new_page(); pg2.goto(f"{BASE}/cars/{slug}",wait_until="load")
        n=pg2.locator("ul[aria-label$='photos'] li").count()
        pg2.wait_for_timeout(4000)
        loaded=pg2.evaluate("()=>[...document.querySelectorAll(\"ul[aria-label$='photos'] img\")].every(i=>i.complete&&i.naturalWidth>0)")
        chk("public gallery shows 3 uploaded photos and they load", n==3 and loaded, f"{n} {loaded}")
        chk("car appears in public inventory", f'href="/cars/{slug}"' in ctx.request.get(BASE+"/cars?q=roadster").text())
        chk("featured car appears on the homepage", f'href="/cars/{slug}"' in ctx.request.get(BASE+"/").text())
        pg2.close()
    public()

    @section("B-images")
    def images():
        cid,slug=open("/tmp/car1.txt").read().split("|")
        pg.goto(f"{BASE}/admin/cars/{cid}/edit",wait_until="load")
        order=lambda: q(f"select id from \"CarImage\" where \"carId\"='{cid}' order by \"sortOrder\"").split("\n")
        before=order(); lis=pg.locator("ul.grid > li")
        chk("edit page lists 3 photos", lis.count()==3)
        lis.nth(2).get_by_role("button",name="Make main").click()
        chk("'Make main' moves photo 3 to the front", wait_db(f"select id from \"CarImage\" where \"carId\"='{cid}' and \"isPrimary\"",before[2]) and order()==[before[2],before[0],before[1]], str(order()))
        o2=order(); pg.wait_for_timeout(800)
        pg.locator("ul.grid > li").nth(0).get_by_role("button",name="Move photo 1 later").click()
        chk("'move later' swaps photos 1 and 2 (primary follows first position)", wait_db(f"select id from \"CarImage\" where \"carId\"='{cid}' and \"isPrimary\"",o2[1]) and order()==[o2[1],o2[0],o2[2]], str(order()))
        chk("exactly one primary after reorders", q(f"select count(*) from \"CarImage\" where \"carId\"='{cid}' and \"isPrimary\"")=="1")
        # add one more photo from the edit page
        pg.set_input_files("input[aria-label='Add photos']","/tmp/fx/a.jpg")
        chk("upload from edit page adds 4th photo at the end, not primary", wait_db(f"select count(*) from \"CarImage\" where \"carId\"='{cid}'","4",30) and q(f"select \"isPrimary\" from \"CarImage\" where \"carId\"='{cid}' order by \"sortOrder\" desc limit 1")=="f")
        o3=order(); victim=q(f"select \"publicId\" from \"CarImage\" where id='{o3[1]}'"); pg.wait_for_timeout(1000); pg.reload(wait_until="load")
        chk("file exists on storage before delete", os.path.exists(f"{UP}/{victim}"))
        pg.locator("ul.grid > li").nth(1).get_by_role("button",name="Delete").click()
        chk("delete photo removes row", wait_db(f"select count(*) from \"CarImage\" where \"carId\"='{cid}'","3"))
        chk("delete photo removes file from storage", wait_gone(f"{UP}/{victim}"))
        chk("sort order is renumbered contiguously 0,1,2", wait_db(f"select string_agg(\"sortOrder\"::text,',' order by \"sortOrder\") from \"CarImage\" where \"carId\"='{cid}'","0,1,2") or q(f"select string_agg(\"sortOrder\"::text,',' order by \"sortOrder\") from \"CarImage\" where \"carId\"='{cid}'")=="0,1,2")
        pg.wait_for_timeout(1000); pg.reload(wait_until="load")
        pg.locator("ul.grid > li").nth(0).get_by_role("button",name="Delete").click()
        # Wait for the deletion itself first (a primary photo at position 0 already exists before it happens).
        ok_=wait_db(f"select count(*) from \"CarImage\" where \"carId\"='{cid}'","2") and wait_db(f"select count(*) from \"CarImage\" where \"carId\"='{cid}' and \"isPrimary\" and \"sortOrder\"=0","1")
        chk("deleting the primary promotes the next photo", ok_, q(f"select string_agg(id||':'||\"sortOrder\"||':'||\"isPrimary\", ' | ' order by \"sortOrder\") from \"CarImage\" where \"carId\"='{cid}'"))
        first=q(f"select \"imageUrl\" from \"CarImage\" where \"carId\"='{cid}' order by \"sortOrder\" limit 1")
        html=ctx.request.get(f"{BASE}/cars/{slug}").text()
        chk("public page shows the new main photo first", html.find(first.split("/")[-1])>0 and html.find(first.split("/")[-1])==min(html.find(x.split("/")[-1]) for x in q(f"select \"imageUrl\" from \"CarImage\" where \"carId\"='{cid}'").split("\n")))
    images()

    @section("C-edit")
    def edit():
        cid,slug=open("/tmp/car1.txt").read().split("|")
        pg.goto(f"{BASE}/admin/cars/{cid}/edit",wait_until="load")
        pg.fill("input[name=price]","0"); pg.click("button:has-text('Save changes')"); pg.wait_for_timeout(4000)
        chk("invalid edit shows error and does not change DB", "Price must be at least 1" in pg.inner_text("body") and q(f"select price from \"Car\" where id='{cid}'")=="2750000")
        pg.fill("input[name=price]","2650000"); pg.fill("input[name=color]","Blue"); pg.fill("textarea[name=features]","Sunroof\nLeather seats\nABS")
        pg.click("button:has-text('Save changes')"); pg.wait_for_selector("text=Changes saved",timeout=15000)
        chk("edit saves price/colour/features", q(f"select price||color from \"Car\" where id='{cid}'")=="2650000Blue" and q(f"select count(*) from \"CarFeature\" where \"carId\"='{cid}'")=="3")
        chk("slug unchanged after edit (stable URL)", q(f"select slug from \"Car\" where id='{cid}'")==slug)
        chk("public page reflects the new price", "26,50,000" in ctx.request.get(f"{BASE}/cars/{slug}").text())
        # list actions
        pg.goto(BASE+"/admin/cars?q=roadster",wait_until="load")
        card=pg.locator("ul > li",has_text="GT 2.0").filter(has_text="TST-001").first
        card.get_by_role("button",name="Mark sold").click()
        chk("Mark sold updates DB", wait_db(f"select availability from \"Car\" where id='{cid}'","SOLD"))
        html=ctx.request.get(f"{BASE}/cars/{slug}").text()
        chk("public car page shows SOLD badge", ">SOLD<" in html)
        inlist=lambda path: f'href="/cars/{slug}"' in ctx.request.get(BASE+path).text()
        chk("sold car still listed publicly by default (with SOLD badge)", inlist("/cars?q=roadster"))
        chk("sold car not offered on homepage featured", not inlist("/"))
        # hide sold publicly
        pg.goto(BASE+"/admin/settings/homepage",wait_until="load"); pg.set_checked("input[name=showSoldCars]",False); pg.click("button:has-text('Save')"); pg.wait_for_selector("text=Saved.",timeout=15000)
        chk("with 'show sold' OFF the sold car leaves the public list", not inlist("/cars?q=roadster") and not inlist("/cars?availability=SOLD"))
        chk("...but its page still opens (shared links keep working)", ctx.request.get(f"{BASE}/cars/{slug}").status==200)
        chk("sitemap drops sold car when hidden", f"/cars/{slug}</loc>" not in ctx.request.get(BASE+"/sitemap.xml").text())
        pg.set_checked("input[name=showSoldCars]",True); pg.click("button:has-text('Save')"); pg.wait_for_selector("text=Saved.",timeout=15000)
        chk("with 'show sold' ON the car is listed again", inlist("/cars?q=roadster"))
        pg.goto(BASE+"/admin/cars?q=roadster",wait_until="load")
        pg.locator("ul > li",has_text="TST-001").first.get_by_role("button",name="Mark available").click()
        chk("Mark available restores it", wait_db(f"select availability from \"Car\" where id='{cid}'","AVAILABLE"))
        pg.reload(wait_until="load"); pg.locator("ul > li",has_text="TST-001").first.get_by_role("button",name="Unfeature").click()
        chk("Unfeature updates DB + homepage", wait_db(f"select featured from \"Car\" where id='{cid}'","f") and not inlist("/"))
        pg.reload(wait_until="load"); pg.locator("ul > li",has_text="TST-001").first.get_by_role("button",name="Feature").click()
        chk("Feature puts it back on homepage", wait_db(f"select featured from \"Car\" where id='{cid}'","t") and inlist("/"))
        # delete second car
        c2=q("select id from \"Car\" where \"stockId\"='TST-002'"); s2=q(f"select slug from \"Car\" where id='{c2}'")
        pg.goto(BASE+"/admin/cars?q=TST-002",wait_until="load"); pg.locator("ul > li",has_text="TST-002").first.get_by_role("button",name="Delete").click()
        chk("Delete removes the car", wait_db(f"select count(*) from \"Car\" where id='{c2}'","0") and ctx.request.get(f"{BASE}/cars/{s2}").status==404)
        # delete car with photos -> files removed
        files=[f for f in q(f"select \"publicId\" from \"CarImage\" where \"carId\"='{cid}'").split("\n") if f]
        chk("(setup) car1 has photo files on disk", len(files)==2 and all(os.path.exists(f"{UP}/{f}") for f in files))
    edit()

    @section("D-hostile")
    def hostile():
        cid,slug=open("/tmp/car1.txt").read().split("|")
        n_rows=q('select count(*) from "CarImage"'); n_files=len(os.listdir(UP))
        def up(path,name,mime,origin=BASE,car=cid):
            return ctx.request.post(f"{BASE}/api/admin/cars/{car}/images",headers={"Origin":origin},multipart={"file":{"name":name,"mimeType":mime,"buffer":open(path,"rb").read()}})
        cases=[("PHP script named shell.jpg","/tmp/fx/shell.jpg","shell.jpg","image/jpeg",415),("SVG with onload","/tmp/fx/x.svg","x.svg","image/svg+xml",415),
               ("GIF","/tmp/fx/anim.gif","anim.gif","image/gif",415),("JPEG bytes but .png name+type","/tmp/fx/lies.png","lies.png","image/png",415),
               ("5 MB file","/tmp/fx/huge.jpg","huge.jpg","image/jpeg",413),("traversal filename","/tmp/fx/shell.jpg","../../../etc/passwd.jpg","image/jpeg",415)]
        for label,path,name,mime,code in cases:
            r=up(path,name,mime); chk(f"upload rejected ({label}) -> {code}", r.status==code and r.json().get("ok") is False, f"{r.status} {r.text()[:100]}")
        r=ctx.request.post(f"{BASE}/api/admin/cars/{cid}/images",headers={"Origin":BASE},multipart={"other":"x"}); chk("upload with no file field -> 400", r.status==400, r.status)
        r=up("/tmp/fx/a.jpg","a.jpg","image/jpeg",origin="http://evil.example"); chk("cross-origin upload (valid session cookie) -> 403", r.status==403, r.status)
        r=up("/tmp/fx/a.jpg","a.jpg","image/jpeg",car="doesnotexist"); chk("upload to unknown car -> 404", r.status==404, r.status)
        chk("no rows or files were created by any rejected upload", q('select count(*) from "CarImage"')==n_rows and len(os.listdir(UP))==n_files)
        # per-car limit
        q(f"insert into \"CarImage\"(id,\"carId\",\"imageUrl\",\"publicId\",\"sortOrder\",\"isPrimary\") select 'lim'||n,'{cid}','/x','x',100+n,false from generate_series(1,18) n")
        r=up("/tmp/fx/a.jpg","a.jpg","image/jpeg"); chk("20-photo limit enforced", r.status==400 and "at most 20" in r.text(), f"{r.status} {r.text()[:80]}")
        q("delete from \"CarImage\" where id like 'lim%'")
    hostile()

    @section("E-authz")
    def authz():
        cid,slug=open("/tmp/car1.txt").read().split("|")
        ctx2=b.new_context(); p2=ctx2.new_page(); p2.on("dialog",lambda d:d.accept()); login(p2); p2.wait_for_url("**/admin",timeout=20000)
        p2.goto(f"{BASE}/admin/cars/{cid}/edit",wait_until="load"); p2.fill("input[name=price]","1111111")
        ctx2.clear_cookies()   # session vanishes while the page is still open
        p2.click("button:has-text('Save changes')"); p2.wait_for_timeout(5000)
        chk("edit action without a session is refused server-side", "session has expired" in p2.inner_text("body").lower() and q(f"select price from \"Car\" where id='{cid}'")=="2650000", p2.inner_text("body")[:200])
        ctx2.close()
        ctx3=b.new_context(); p3=ctx3.new_page(); p3.on("dialog",lambda d:d.accept()); login(p3); p3.wait_for_url("**/admin",timeout=20000)
        p3.goto(BASE+"/admin/cars?q=TST-001",wait_until="load"); ctx3.clear_cookies()
        card=p3.locator("ul > li",has_text="TST-001").first
        card.get_by_role("button",name="Mark sold").click(); p3.wait_for_timeout(5000)
        chk("'Mark sold' without a session is refused", q(f"select availability from \"Car\" where id='{cid}'")=="AVAILABLE" and "session has expired" in p3.inner_text("body").lower())
        card.get_by_role("button",name="Delete").click(); p3.wait_for_timeout(5000)
        chk("'Delete' without a session is refused", q(f"select count(*) from \"Car\" where id='{cid}'")=="1")
        ctx3.close()
        # STAFF role cannot change settings but can manage cars
        h=q("select \"passwordHash\" from \"User\" where email='admin@test.local'")
        q(f"insert into \"User\"(id,name,email,\"passwordHash\",role,\"updatedAt\") values ('staff1','Staff','staff@test.local','{h}','STAFF',now()) on conflict do nothing")
        ctx4=b.new_context(); p4=ctx4.new_page(); login(p4,"staff@test.local"); p4.wait_for_url("**/admin",timeout=20000)
        p4.goto(BASE+"/admin/settings/business",wait_until="load"); p4.fill("input[name=businessName]","Hacked Name"); p4.fill("textarea[name=address]","1 Test Road"); p4.click("button:has-text('Save')"); p4.wait_for_timeout(5000)
        chk("STAFF role is refused when changing settings (403)", "do not have permission" in p4.inner_text("body") and q("select \"businessName\" from \"BusinessSettings\"")=="Star Auto Deal")
        p4.goto(BASE+"/admin/cars",wait_until="load"); chk("STAFF can still view cars", "All cars" in p4.inner_text("body"))
        ctx4.close(); q("delete from \"User\" where id='staff1'")
    authz()
    b.close()
summary()
