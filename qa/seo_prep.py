import sys; sys.path.insert(0,__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from e2e_common import q
def prep():
    q("update \"BusinessSettings\" set phone='+91 98765 43210', whatsapp='919876543210', email='sales@stardeal.example', address='12 Test Road, Test City', \"mapsUrl\"='https://maps.app.goo.gl/abc', \"socialLinks\"='[{\"label\":\"Facebook\",\"url\":\"https://facebook.com/stardealtest\"}]', \"openingHours\"='[{\"label\":\"Monday\",\"value\":\"10:00 AM - 7:00 PM\"}]'")
    cols='id,make,model,variant,slug,year,price,mileage,"fuelType",transmission,"bodyType",engine,color,"registrationYear",owners,description,location,availability,featured,"stockId","isDemo","updatedAt"'
    q(f"""insert into "Car"({cols}) values
     ('seoA','Seomake','Roadster','GT 2.0','2023-seomake-roadster-gt-2-0',2023,2750000,12000,'Diesel','Automatic','SUV','2.0L turbo','Red',2023,1,'Great car </script><script>window.__ldpwn=1</script> & "quotes" <b>bold</b>','Test City','AVAILABLE',true,'SEO-1',false,now()),
     ('seoB','Seomake','Sold Sedan',null,'2021-seomake-sold-sedan',2021,900000,50000,'Petrol','Manual','Sedan',null,null,null,null,'Already sold','Test City','SOLD',false,'SEO-2',false,now()),
     ('seoC','Seomake','Reserved Hatch',null,'2022-seomake-reserved-hatch',2022,700000,20000,'Petrol','Manual','Hatchback',null,null,null,null,null,'Test City','RESERVED',false,'SEO-3',false,now())""")
    q("""insert into "CarImage"(id,"carId","imageUrl","publicId","sortOrder","isPrimary") values
     ('si1','seoA','https://res.cloudinary.com/demo/image/upload/v1/seo-a1.jpg','a1',0,true),('si2','seoA','https://res.cloudinary.com/demo/image/upload/v1/seo-a2.jpg','a2',1,false),('si3','seoA','https://res.cloudinary.com/demo/image/upload/v1/seo-a3.jpg','a3',2,false)""")
    q(f"""insert into "Car"({cols}) select 'fill'||n,'Fillmake','Model '||n,null,'2020-fillmake-model-'||n,2020,500000+n*1000,10000*n,'Petrol','Manual','Hatchback',null,null,null,null,null,'Fill City','AVAILABLE',false,'FIL-'||n,false,now() from generate_series(1,14) n""")
if __name__=="__main__": prep(); print("prepared", q('select count(*) from "Car"'),"cars")
