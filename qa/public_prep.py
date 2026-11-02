import sys, os, shutil, secrets; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import q
UP="/home/claude/run/.local-uploads"
def prep():
    q('delete from "Car"'); os.makedirs(UP,exist_ok=True)
    q("update \"BusinessSettings\" set phone='+91 98765 43210', whatsapp='919876543210', email='sales@stardeal.example', address='12 Test Road, Test City', \"mapsUrl\"='https://maps.app.goo.gl/abc', \"showSoldCars\"=true, \"openingHours\"='[{\"label\":\"Monday\",\"value\":\"10:00 AM - 7:00 PM\"},{\"label\":\"Sunday\",\"value\":\"Closed\"}]'")
    cols='id,make,model,variant,slug,year,price,mileage,"fuelType",transmission,"bodyType",engine,color,"registrationYear",owners,insurance,description,location,availability,featured,"stockId","isDemo","createdAt","updatedAt"'
    cars=[("A","Toyota","Fortuner","2.8 4x4 AT",2022,3500000,21000,"Diesel","Automatic","SUV","2.8L diesel","White",2022,1,"Valid till Dec 2027","Single owner, full service history.","Mumbai","AVAILABLE",True,"ST-001",5),
          ("B","Honda","City","ZX CVT",2019,900000,54000,"Petrol","Manual","Sedan","1.5L petrol","Silver",2019,2,"Valid till Mar 2027","Well maintained sedan.","Pune","AVAILABLE",False,"ST-002",4),
          ("C","Maruti","Swift","VXi",2020,650000,32000,"Petrol","Manual","Hatchback","1.2L petrol","Red",2020,1,None,"Zippy city hatchback.","Mumbai","RESERVED",True,"ST-003",3),
          ("D","Hyundai","Creta","SX(O)",2021,1400000,40000,"Diesel","Automatic","SUV","1.5L diesel","Black",2021,1,None,"Feature-rich compact SUV.","Pune","AVAILABLE",False,"ST-004",2),
          ("E","BMW","3 Series","320d",2018,2200000,61000,"Petrol","Automatic","Luxury","2.0L","Blue",2018,2,None,"Luxury sedan.","Delhi","SOLD",False,"ST-005",1),
          ("F","Tata","Nexon EV","Max",2023,1250000,8000,"Electric","Automatic","SUV",None,"Green",2023,1,None,"Nearly new electric SUV.","Delhi","AVAILABLE",True,"ST-006",0)]
    for (i,mk,md,vr,yr,pr,km,fu,tr,bd,en,co,ry,ow,ins,de,lo,av,ft,st,days) in cars:
        sql=lambda v: "null" if v is None else (f"'{v}'" if isinstance(v,str) else str(v).lower() if isinstance(v,bool) else str(v))
        slug=f"{yr}-{mk}-{md}-{vr}".lower().replace(" ","-").replace("(","").replace(")","").replace(".","-")
        q(f"insert into \"Car\"({cols}) values ('{i}','{mk}','{md}',{sql(vr)},'{slug}',{yr},{pr},{km},'{fu}','{tr}','{bd}',{sql(en)},{sql(co)},{ry},{ow},{sql(ins)},{sql(de)},{sql(lo)},'{av}',{str(ft).lower()},'{st}',false,now()-interval '{days} hours',now())")
    q(f"""insert into "Car"({cols}) select 'fill'||n,'Fillmake','Model '||n,null,'2017-fillmake-model-'||n,2017,300000+n*1000,70000+n*100,'Petrol','Manual','Hatchback',null,null,null,null,null,'Fill '||n,'Fill City','AVAILABLE',false,'FIL-'||n,false,now()-interval '1 day'*n,now() from generate_series(1,10) n""")
    q("insert into \"CarFeature\"(id,\"carId\",feature) values ('f1','A','Sunroof'),('f2','A','Rear camera'),('f3','A','Leather seats')")
    for n,src in enumerate(["a.jpg","b.jpg","small.webp"]):
        name=secrets.token_hex(16)+("."+src.split(".")[-1].replace("jpg","jpg"))
        shutil.copy("/tmp/fx/"+src,f"{UP}/{name}")
        q(f"insert into \"CarImage\"(id,\"carId\",\"imageUrl\",\"publicId\",\"sortOrder\",\"isPrimary\") values ('pi{n}','A','/api/local-uploads/{name}','{name}',{n},{str(n==0).lower()})")
    for cid in "BCDEF":
        name=secrets.token_hex(16)+".jpg"; shutil.copy("/tmp/fx/b.jpg",f"{UP}/{name}")
        q(f"insert into \"CarImage\"(id,\"carId\",\"imageUrl\",\"publicId\",\"sortOrder\",\"isPrimary\") values ('pc{cid}','{cid}','/api/local-uploads/{name}','{name}',0,true)")
if __name__=="__main__": prep(); print("cars:",q('select count(*) from "Car"'))
