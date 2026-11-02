// Minimal Resend stand-in: logs every request (incl. Authorization header) and can be told to fail.
import http from "node:http"; import fs from "node:fs";
const LOG="/tmp/resend-requests.jsonl", FAIL="/tmp/resend-fail";
http.createServer(async (req,res)=>{
  const chunks=[]; for await (const c of req) chunks.push(c);
  let body=null; try{body=JSON.parse(Buffer.concat(chunks).toString());}catch{}
  fs.appendFileSync(LOG,JSON.stringify({url:req.url,method:req.method,auth:req.headers.authorization,body})+"\n");
  res.setHeader("content-type","application/json");
  if(fs.existsSync(FAIL)){res.statusCode=500;return res.end(JSON.stringify({message:"provider exploded at /srv/secret/path"}));}
  res.end(JSON.stringify({id:"email_"+Date.now()}));
}).listen(8097,"127.0.0.1");
