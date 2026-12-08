import { handleRace } from "./server/race-api.mjs";
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root=resolve(fileURLToPath(new URL(".",import.meta.url)));
const port=Number(process.env.PORT??8000);
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp"};
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url??"/","http://localhost");
    if(await handleRace(req,res,url))return;
    const file=url.pathname==="/"?"/index.html":decodeURIComponent(url.pathname);
    if(file.split("/").some(part=>part.startsWith(".")&&part!=="."&&part!=="..")){res.writeHead(403).end("Forbidden");return;}
    const path=resolve(root,"."+file);
    if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403).end("Forbidden");return;}
    if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405).end("Method not allowed");return;}
    if(!(await stat(path)).isFile())throw Error("Not a file");
    const body=await readFile(path);
    res.writeHead(200,{"Content-Type":types[extname(path)]??"application/octet-stream","Cache-Control":"no-store"});
    res.end(req.method==="HEAD"?undefined:body);
  } catch {
    res.writeHead(404,{"Content-Type":"text/plain; charset=utf-8"}).end("Not found");
  }
});
server.listen(port,()=>console.log("Mazequill is running at http://localhost:"+server.address().port));
