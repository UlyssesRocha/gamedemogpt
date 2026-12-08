import test from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {SCROLL_ROOTS,protectedTile} from "../src/logic.js";
test("four independent HTTP clients join, draft, place and launch a shared wave",{timeout:15000},async t=>{
  const child=spawn(process.execPath,["server.mjs"],{cwd:new URL("../",import.meta.url),env:{...process.env,PORT:"0"},stdio:["ignore","pipe","pipe"]});
  t.after(()=>{child.kill();});
  const [chunk]=await once(child.stdout,"data");
  const base=chunk.toString().match(/http:\/\/localhost:\d+/)?.[0];assert.ok(base);
  const origin=base.replace("localhost","127.0.0.1");
  const menu=await fetch(origin);assert.equal(menu.status,200);assert.match(await menu.text(),/Single Player/);
  const post=async(path,data)=>{const res=await fetch(origin+"/api/race/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const json=await res.json();assert.equal(res.status,200,JSON.stringify(json));return json;};
  const sessions=[await post("create",{name:"A"})];
  for(let i=1;i<4;i++)sessions.push(await post("join",{name:"P"+i,code:sessions[0].code}));
  const act=(session,action)=>post("action",{code:session.code,token:session.token,action});
  for(const session of sessions)await act(session,{type:"vote",root:"coal"});
  for(const session of sessions)await act(session,{type:"draft",roots:SCROLL_ROOTS.filter(r=>r!=="coal").slice(0,5)});
  const first=sessions[0],snapshot=()=>post("state",{code:first.code,token:first.token});
  let state=(await snapshot()).state;assert.equal(state.phase,"race");assert.equal(state.banned,"coal");
  const route=new Set(state.players[0].board.route.map(p=>p.x+","+p.z));
  let count=0;
  for(let x=0;x<17&&count<5;x++)for(let z=0;z<17&&count<5;z++){
    if(protectedTile(x,z)||route.has(x+","+z))continue;
    state=(await act(first,{type:"place",chapter:1,x,z})).state;count++;
  }
  assert.equal(count,5);const id=state.players[0].board.placements[0].id;
  await act(first,{type:"keep",chapter:1,id});
  state=(await act(first,{type:"seal",chapter:1})).state;
  assert.equal(state.chapter,1);assert.ok(state.players.every(p=>p.board.activeWaves.some(w=>w.wave===1)));
});
