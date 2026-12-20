import test from "node:test";
import assert from "node:assert/strict";
import {SCROLL_ROOTS,MATERIALS,RECIPES,recipeRoots,validScrolls,isStarterOffence,createGame,startCombat,stepCombat,towerForScrolls,atlasCurve,boostsFor,availableBindings} from "../src/logic.js";
import {atlasSets,atlasFor} from "../src/atlases.js";
import {plans} from "../src/planner.js";
import {towerProfile} from "../src/tower-inspector.js";
import {tickArtifact,linkPartner} from "../src/artifacts.js";

test("all sets have one signature, ten opening pairs and viable air and ground damage",()=>{
 assert.equal(SCROLL_ROOTS.length,10);
 assert.equal(new Set(atlasSets.map(r=>r.join())).size,252);
 assert.equal(new Set(RECIPES.map(r=>r.id)).size,RECIPES.length);
 const names=new Set(),titles=new Set();
 for(const roots of atlasSets){
  assert.ok(validScrolls(roots));
  const atlas=atlasFor(roots,plans);
  const pool=availableBindings({scrollRoots:roots});
  const sig=pool.filter(r=>r.sig);
  assert.equal(sig.length,1);
  assert.deepEqual(new Set(recipeRoots(sig[0].id)),new Set(roots));
  assert.equal(atlas.signature.r.id,sig[0].id);
  names.add(atlas.name);titles.add(sig[0].name);
  assert.ok(atlasCurve(roots)&&atlas.strategy&&atlas.weakness);
  const open=pool.filter(isStarterOffence);
  assert.equal(open.length,10);
  assert.ok(open.some(r=>r.air),roots.join());
  assert.equal(createGame(()=>.95,roots,"turbo").hand.every(t=>roots.includes(MATERIALS[t].root)),true);
 }
 assert.equal(names.size,252);assert.equal(titles.size,252);
 for(const r of RECIPES)assert.ok(!/undefined|NaN/.test(towerProfile(r).description),r.name);
});
test("all 252 signature builds fight mixed waves without invalid combat state",()=>{
 for(const roots of atlasSets){
  const game=createGame(()=>.37,roots,"turbo");
  const pool=availableBindings(game);
  const team=[pool.find(r=>r.sig),pool.find(r=>isStarterOffence(r)&&r.air),pool.find(isStarterOffence)];
  game.towers=team.map((r,i)=>({...towerForScrolls(r,roots),type:r.id,id:++game.nextId,x:i===1?3:1,z:3+i,cooldown:0}));
  game.phase="ready";startCombat(game,()=>.37);
  for(let i=0;i<95&&game.phase==="combat";i++){
   stepCombat(game,.1,()=>.37);
   assert.ok(game.enemies.every(e=>Number.isFinite(e.hp+e.progress)),roots.join());
  }
  assert.ok(game.kills>0,roots.join());
 }
});
test("wire chooses a crossing and hits only on entry",()=>{
 const t={x:0,z:0,id:1,artifact:"fence"},b={x:2,z:0,id:2},c={x:0,z:1,id:3};
 const e={id:7,x:1,z:0},g={route:[e],towers:[t,b,c],time:1};
 assert.equal(linkPartner(t,g.towers,g.route),b);
 let hits=0;
 for(let i=0;i<3;i++){tickArtifact(g,t,.1,[e],{strike:()=>hits++,status:()=>{}});g.time+=2;}
 assert.equal(hits,1);
});
test("local and global support take strongest eligible value",()=>{
 const t={id:1,power:"single",x:1,z:2,damage:10};
 const towers=[t,{id:2,power:"boost",special:"power",utility:.1},{id:3,x:1,z:1,stage:2,artifact:"well"}];
 assert.ok(boostsFor(t,towers,0).power>.2);
 t.z=5;assert.equal(boostsFor(t,towers,0).power,.1);
});
test("a fallen enemy only raises once and its spirit expires",()=>{
 const t={x:1,z:1,range:3,artifact:"raise"},g={time:0,fallen:[{x:1,z:1,hp:0}]};
 for(const time of [0,3,7]){g.time=time;tickArtifact(g,t,.1,[],{});assert.equal(t.relic.spirits.length,time<7?1:0);}
});
