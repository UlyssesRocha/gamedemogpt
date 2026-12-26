import {randomBytes} from "node:crypto";
import {RaceRoom} from "./race-room.js";

const rooms=new Map();
const MAX_ROOMS=64,IDLE_MS=30*60*1000;
function reply(res,status,data){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(JSON.stringify(data));}
async function readJSON(req){
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>8192)throw Error("Request too large.");chunks.push(chunk);}
  const data=JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if(!data||typeof data!=="object"||Array.isArray(data))throw Error("Invalid request.");
  return data;
}
const codeFor=()=>randomBytes(4).toString("hex").toUpperCase();
function join(room,name){const seat=room.match.join(name),token=randomBytes(24).toString("hex");room.tokens.set(token,seat);room.touched=Date.now();return {seat,token,code:room.code,state:room.match.snapshot(seat,true)};}
export async function handleRace(req,res,url){
  if(!url.pathname.startsWith("/api/race/"))return false;
  if(url.pathname==="/api/race/status"&&req.method==="GET"){reply(res,200,{race:true});return true;}
  if(req.method!=="POST"){reply(res,405,{error:"POST required."});return true;}
  try{
    const data=await readJSON(req);
    if(url.pathname==="/api/race/create"){
      if(rooms.size>=MAX_ROOMS)throw Error("Server room limit reached.");
      let code=codeFor();while(rooms.has(code))code=codeFor();
      const room={code,match:new RaceRoom(),tokens:new Map(),touched:Date.now()};
      const result=join(room,data.name);rooms.set(code,room);reply(res,200,result);return true;
    }
    const room=rooms.get(String(data.code??"").trim().toUpperCase());
    if(!room)throw Error("Room not found or expired.");
    if(url.pathname==="/api/race/join"){reply(res,200,join(room,data.name));return true;}
    if(!room.tokens.has(data.token)){reply(res,403,{error:"Invalid room session."});return true;}
    const seat=room.tokens.get(data.token);room.touched=Date.now();
    if(url.pathname==="/api/race/action")room.match.command(seat,data.action);
    else if(url.pathname!=="/api/race/state"){reply(res,404,{error:"Unknown endpoint."});return true;}
    reply(res,200,{state:room.match.snapshot(seat,true)});
  }catch(error){reply(res,400,{error:error.message||"Invalid request."});}
  return true;
}
let previous=performance.now();
setInterval(()=>{
  const now=performance.now(),dt=Math.min(.1,(now-previous)/1000);previous=now;
  for(const [code,room] of rooms){
    if(Date.now()-room.touched>IDLE_MS){rooms.delete(code);continue;}
    try{room.match.tick(dt);}catch(error){console.error("Race simulation failed",code,error);room.match.phase="error";}
  }
},50).unref();
