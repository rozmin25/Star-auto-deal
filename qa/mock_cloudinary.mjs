// Minimal Cloudinary stand-in: verifies signatures exactly like the real API and logs what it received.
import http from "node:http"; import { createHash, randomBytes } from "node:crypto"; import fs from "node:fs";
const SECRET="mock-secret", LOG="/tmp/cloudinary-requests.jsonl", FAIL="/tmp/cloudinary-fail";
const sign=(p)=>createHash("sha1").update(Object.keys(p).sort().map(k=>`${k}=${p[k]}`).join("&")+SECRET).digest("hex");
http.createServer(async (req,res)=>{
  const chunks=[]; for await (const c of req) chunks.push(c);
  const ct=req.headers["content-type"]||""; const fields={}; let file=null;
  if(ct.startsWith("multipart/")){ const f=await new Response(Buffer.concat(chunks),{headers:{"content-type":ct}}).formData(); for(const [k,v] of f.entries()){ if(typeof v==="string") fields[k]=v; else file={type:v.type,size:v.size,magic:Buffer.from(await v.arrayBuffer()).subarray(0,3).toString("hex")}; } }
  else Object.assign(fields,Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString())));
  const {signature,api_key,...signed}=fields; const valid=api_key==="mock-key"&&signature===sign(signed);
  fs.appendFileSync(LOG,JSON.stringify({url:req.url,valid,fields:signed,file,hasSecret:JSON.stringify(fields).includes(SECRET)})+"\n");
  res.setHeader("content-type","application/json");
  if(fs.existsSync(FAIL)){res.statusCode=500;return res.end(JSON.stringify({error:{message:"internal cloudinary detail /srv/secret/path"}}));}
  if(!valid){res.statusCode=401;return res.end(JSON.stringify({error:{message:"Invalid Signature"}}));}
  if(req.url.endsWith("/upload")){const id=`${signed.folder}/${randomBytes(6).toString("hex")}`;return res.end(JSON.stringify({public_id:id,secure_url:`https://res.cloudinary.com/demo/image/upload/v1/${id}.jpg`}));}
  res.end(JSON.stringify({result:"ok"}));
}).listen(8098,"127.0.0.1");
