import test from "node:test";
import assert from "node:assert/strict";
import {createGame,startCombat,stepCombat,MATERIALS,elementInfo} from "../src/logic.js";
import {MOB_STATUS,applyMobStatus,advanceMobStatuses,effectiveMobSpeed,towerStatusIds,activeMobStatuses,statusTime,mobAcceleration,acceleratedDistance} from "../src/mob-status.js";
const creature=(boss=false)=>({hp:100,maxHp:100,speed:4,boss,statuses:{},controlLock:0});
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,"expected "+b+", got "+a);
test("burn and corrosion stack independently and refresh instead of multiplying",()=>{
  const e=creature();applyMobStatus(e,"burn");applyMobStatus(e,"corrosion");
  advanceMobStatuses(e,.5);approx(e.hp,94.5);
  applyMobStatus(e,"burn");approx(statusTime(e,"burn"),1.5);approx(statusTime(e,"corrosion"),2.1);
  advanceMobStatuses(e,1.5);approx(e.hp,78);
  assert.deepEqual(activeMobStatuses(e),["corrosion"]);
  advanceMobStatuses(e,.8);approx(e.hp,74.7);
  assert.equal(activeMobStatuses(e).length,0);
});
test("freeze and stun stop motion, then share a recovery window",()=>{
  const e=creature();assert.ok(applyMobStatus(e,"freeze"));
  assert.equal(effectiveMobSpeed(e),0);assert.equal(applyMobStatus(e,"stun"),false);
  approx(advanceMobStatuses(e,1),.8);
  assert.equal(applyMobStatus(e,"stun"),false);
  advanceMobStatuses(e,1.3);assert.ok(applyMobStatus(e,"stun"));
  approx(advanceMobStatuses(e,.55),0);assert.equal(effectiveMobSpeed(e),4);
});
test("slows and hard control partially expire within a tick and bosses resist control",()=>{
  const e=creature();applyMobStatus(e,"slow");applyMobStatus(e,"freeze");
  approx(advanceMobStatuses(e,1),.2*4*.55);
  approx(effectiveMobSpeed(e),2.2);
  const boss=creature(true);applyMobStatus(boss,"freeze");applyMobStatus(boss,"slow");
  approx(statusTime(boss,"freeze"),.4);approx(statusTime(boss,"slow"),.85);
  approx(advanceMobStatuses(boss,.5),.3);approx(effectiveMobSpeed(boss),3);
  applyMobStatus(boss,"burn");approx(statusTime(boss,"burn"),1.5);
});
test("tower families have the intended statuses without changing direct damage",()=>{
  assert.deepEqual(towerStatusIds(elementInfo("frost-quill")),["freeze"]);
  assert.deepEqual(towerStatusIds(MATERIALS.wax),["stun"]);
  assert.deepEqual(towerStatusIds(elementInfo("seal-press")),["stun"]);
  assert.deepEqual(towerStatusIds(elementInfo("venom-quill")),["corrosion"]);
  assert.deepEqual(towerStatusIds(elementInfo("frost-seal")),["slow","stun"]);
  assert.deepEqual(towerStatusIds(MATERIALS.feather),[]);
});
test("Frost Quill launches delayed artillery, then freezes its target",()=>{
 const g=createGame(()=>0);g.phase="ready";startCombat(g);const p=g.route[0];
 g.spawned=g.spawnTotal;g.enemies=[{...creature(),...p,id:500,progress:0,hp:5000,maxHp:5000,speed:0}];
 const t=elementInfo("frost-quill");g.towers=[{...t,id:501,type:"frost-quill",x:p.x+1,z:p.z,cooldown:0}];
 stepCombat(g,.05,()=>0);assert.equal(g.enemies[0].hp,5000);assert.ok(g.towers[0].pendingImpact);
 for(let i=0;i<12;i++)stepCombat(g,.05,()=>0);
 assert.ok(g.enemies[0].hp<5000);assert.ok(statusTime(g.enemies[0],"freeze")>0);
 g.enemies[0].speed=4;const progress=g.enemies[0].progress;stepCombat(g,.05,()=>0);approx(g.enemies[0].progress,progress);
});
test("damage-over-time kills before movement and does not lose lives",()=>{
  const g=createGame(()=>0);g.phase="ready";startCombat(g);
  g.spawned=1;g.spawnTotal=3;g.spawnClock=0;
  const p=g.route.at(-1),e={...creature(),...p,id:502,hp:.1,progress:g.route.length-1-.01};
  applyMobStatus(e,"burn");g.enemies=[e];const lives=g.lives;
  stepCombat(g,.05,()=>0);assert.equal(g.kills,1);assert.equal(g.lives,lives);
});

test("spawn acceleration ramps smoothly to configured top speed at three seconds",()=>{
  const e={...creature(),age:0};
  approx(effectiveMobSpeed(e),1.2);
  approx(mobAcceleration(1.5),.65);
  approx(advanceMobStatuses(e,1.5),acceleratedDistance(0,0,1.5)*4);
  approx(effectiveMobSpeed(e),2.6);
  advanceMobStatuses(e,1.5);approx(effectiveMobSpeed(e),4);
  approx(advanceMobStatuses(e,1),4);
});
test("acceleration is time step independent and composes with status expiry",()=>{
  const a={...creature(),age:0},b={...creature(),age:0};
  const d=advanceMobStatuses(a,3);let sum=0;
  for(let i=0;i<30;i++)sum+=advanceMobStatuses(b,.1);
  approx(d,sum);approx(d,7.8);
  const e={...creature(),age:0};applyMobStatus(e,"freeze");applyMobStatus(e,"slow");
  approx(advanceMobStatuses(e,1),4*.55*acceleratedDistance(0,.8,1));
  approx(effectiveMobSpeed(e),4*.55*mobAcceleration(1));
});
test("spawned game enemies start below their stored normal speed",()=>{
  const g=createGame(()=>0);g.phase="ready";startCombat(g,()=>0);stepCombat(g,.05,()=>0);
  const e=g.enemies[0];assert.ok(e.age>0&&e.age<.1);
  assert.ok(effectiveMobSpeed(e)<e.speed);
});
