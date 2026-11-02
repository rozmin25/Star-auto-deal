import sys, time, json; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import *
LOG="/tmp/cloudinary-requests.jsonl"
def reqs(): return [json.loads(l) for l in open(LOG)] if os.path.exists(LOG) else []

import base64
def post_image(pg,cid,path="/tmp/fx/a.jpg",name="a.jpg",mime="image/jpeg"):
    b64=base64.b64encode(open(path,"rb").read()).decode()
    return pg.evaluate("""async ([cid,b64,name,mime])=>{const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const fd=new FormData();fd.set('file',new File([bin],name,{type:mime}));
      const r=await fetch('/api/admin/cars/'+cid+'/images',{method:'POST',body:fd});return {status:r.status,text:await r.text()}}""",[cid,b64,name,mime])
MODE=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(args=["--no-proxy-server"]); ctx=b.new_context(); pg=ctx.new_page(); pg.on("dialog",lambda d:d.accept())
    login(pg); pg.wait_for_url("**/admin",timeout=30000)
    if MODE=="unconfigured":
        cid=q('select id from "Car" limit 1')
        r=post_image(pg,cid)
        chk("production without Cloudinary: upload refused (503) with friendly message", r["status"]==503 and "not configured" in r["text"] and "/home" not in r["text"], f"{r}")
        chk("production never falls back to local disk storage", not os.path.exists("/home/claude/run/.local-uploads") or not os.listdir("/home/claude/run/.local-uploads"))
        chk("dev-only local file route is 404 in production", ctx.request.get(BASE+"/api/local-uploads/"+"a"*32+".jpg").status==404)
        pg.goto(BASE+"/admin",wait_until="load"); chk("dashboard warns that photo storage is not configured", "Photo storage is not configured" in pg.inner_text("main"))
        pg.goto(BASE+"/admin/cars/new",wait_until="load"); chk("Add Car page warns about missing photo storage", "Photo storage is not configured" in pg.inner_text("main"))
    else:
        open(LOG,"w").close()
        pg.goto(BASE+"/admin/cars/new",wait_until="load")
        for k,v in dict(make="Prodmake",model="Cloud",year="2024",price="1500000",mileage="5000",registrationYear="2024",stockId="PRD-1").items(): pg.fill(f"input[name={k}]",v)
        pg.select_option("select[name=fuelType]","Petrol"); pg.select_option("select[name=transmission]","Manual"); pg.select_option("select[name=bodyType]","Hatchback")
        pg.set_input_files("input[aria-label='Choose photos']",["/tmp/fx/wide.png","/tmp/fx/a.jpg"]); end=time.time()+60
        while pg.locator("img[alt^='Selected photo']").count()<2 and time.time()<end: time.sleep(0.3)
        pg.click("button:has-text('Save car')"); pg.wait_for_url("**/admin/cars/*/edit?created=1*",timeout=90000)
        cid=q("select id from \"Car\" where make='Prodmake'")
        rows=q(f"select \"imageUrl\"||'|'||\"publicId\"||'|'||\"sortOrder\"||'|'||\"isPrimary\" from \"CarImage\" where \"carId\"='{cid}' order by \"sortOrder\"").split("\n")
        chk("2 photos stored via Cloudinary provider, in order, first primary", len(rows)==2 and rows[0].endswith("|0|true") and rows[1].endswith("|1|false"), str(rows))
        chk("stored URLs are Cloudinary https URLs allowed by next.config", all(r.startswith("https://res.cloudinary.com/demo/image/upload/") for r in rows))
        up=[r for r in reqs() if r["url"].endswith("/upload")]
        chk("Cloudinary received 2 uploads with VALID signatures", len(up)==2 and all(r["valid"] for r in up), str(up)[:300])
        chk("uploads go to the star-auto-deal/cars folder, jpg/png/webp only", all(r["fields"]["folder"]=="star-auto-deal/cars" and r["fields"]["allowed_formats"]=="jpg,png,webp" for r in up))
        chk("uploaded bytes are real JPEG (ffd8ff), re-encoded by the browser", all(r["file"]["magic"]=="ffd8ff" and r["file"]["size"]<4*1024*1024 for r in up))
        chk("API secret never sent to Cloudinary", not any(r["hasSecret"] for r in reqs()))
        chk("page HTML never contains the API secret/key", "mock-secret" not in pg.content())
        # delete one photo -> destroy call
        pg.wait_for_timeout(1500)
        pg.locator("ul.grid > li").nth(1).get_by_role("button",name="Delete").click(); pg.wait_for_timeout(2500)
        d=[r for r in reqs() if r["url"].endswith("/destroy")]
        chk("deleting a photo calls Cloudinary destroy with valid signature + its public_id", len(d)==1 and d[0]["valid"] and d[0]["fields"]["public_id"]==rows[1].split("|")[1], str(d))
        # failure path
        open("/tmp/cloudinary-fail","w").write("1")
        r=post_image(pg,cid)
        chk("Cloudinary outage -> friendly 502, no internal detail leaked", r["status"]==502 and "could not be uploaded" in r["text"] and "secret" not in r["text"] and "/srv" not in r["text"], str(r)[:200])
        chk("failed upload leaves no DB row", q(f"select count(*) from \"CarImage\" where \"carId\"='{cid}'")=="1")
        os.remove("/tmp/cloudinary-fail")
        # delete the whole car -> destroy remaining
        pg.goto(BASE+"/admin/cars?q=Prodmake",wait_until="load"); pg.locator("ul > li",has_text="PRD-1").first.get_by_role("button",name="Delete").click(); pg.wait_for_timeout(3000)
        d=[r for r in reqs() if r["url"].endswith("/destroy")]
        chk("deleting a car removes its remaining photo from Cloudinary", q('select count(*) from "Car" where make=$$Prodmake$$')=="0" and len(d)==2 and d[1]["valid"], f"{len(d)}")
    b.close()
summary()
