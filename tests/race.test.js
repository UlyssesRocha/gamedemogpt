import test from "node:test";
import assert from "node:assert/strict";
import {RaceRoom,weightedBan} from "../server/race-room.js";
import {SCROLL_ROOTS,normalWaveStats,planWave,placeElement} from "../src/logic.js";
const votes=["feather","coal","coal","coal"];
function room(){
  const r=new RaceRoom({rng:()=>.9,seed:123});
  for(let i=0;i<4;i++)r.join("P"+i);
  votes.forEach((v,i)=>r.vote(i,v));
  const roots=SCROLL_ROOTS.filter(x=>x!==r.banned).slice(0,5);
  for(let i=0;i<4;i++)r.draft(i,roots);
  return r;
}
test("weighted ban selects one vote rather than one distinct root",()=>{
  assert.equal(weightedBan(votes,()=>.24),"feather");
  for(const n of [.25,.5,.75,.99])assert.equal(weightedBan(votes,()=>n),"coal");
  assert.throws(()=>weightedBan(["coal"]));
});
test("draft rejects banned and duplicate roots, hides locked votes until reveal",()=>{
  const r=new RaceRoom({rng:()=>.9,seed:1});
  for(let i=0;i<4;i++)r.join("P"+i);
  r.vote(0,"feather");assert.equal(r.snapshot(1).players[0].vote,null);
  for(let i=1;i<4;i++)r.vote(i,"coal");
  assert.equal(r.phase,"draft");assert.equal(r.banned,"coal");
  assert.throws(()=>r.draft(0,["coal","paper","wax","water","sand"]));
  assert.throws(()=>r.draft(0,["paper","paper","wax","water","sand"]));
});
test("first eligible seal starts full waves on all boards and permits overlap",()=>{
  const r=room();assert.equal(r.phase,"race");assert.throws(()=>r.seal(0));
  r.players[0].game.phase="ready";r.seal(0);
  assert.equal(r.chapter,1);
  for(const p of r.players){assert.equal(p.game.activeWaves[0].plan.roster.length,8);assert.equal(p.game.wave,2);}
  r.tick(.05);assert.ok(r.players.every(p=>p.game.enemies.length===1));
  assert.throws(()=>r.seal(1));
  // Emulate P1 clearing combat and finishing the next hand.
  const g=r.players[0].game;g.enemies=[];g.activeWaves=[];g.phase="ready";r.seal(0);
  assert.equal(r.chapter,2);
  assert.deepEqual(r.players[1].game.activeWaves.map(w=>w.wave),[1,2]);
  assert.equal(r.players[1].game.enemies[0].wave,1);
  assert.throws(()=>r.command(1,{type:"place",chapter:2,x:3,z:3}));
});
test("active paths cannot be obstructed by building",()=>{
  const r=room();r.players[0].game.phase="ready";r.seal(0);
  const g=r.players[1].game,point=g.activeWaves[0].route.find(p=>p.x>2&&p.x<7&&p.z>2&&p.z<7);
  const candidate=point??g.activeWaves[0].route.find(p=>p.x===1&&p.z===3);
  assert.ok(candidate);assert.match(placeElement(g,candidate.x,candidate.z,0),/Active ink routes/);
});
test("all remaining opponents eliminated ends match immediately",()=>{
  const r=room();for(const p of r.players.slice(1))p.game.lives=0;
  r.tick(.05);assert.equal(r.phase,"finished");assert.equal(r.winner,0);
});
test("endless shared wave generator continues strengthening repeated mobs",()=>{
  assert.ok(normalWaveStats(200).hp>normalWaveStats(100).hp);
  assert.ok(normalWaveStats(1000).hp>normalWaveStats(200).hp);
  assert.ok(planWave(1000).roster.length>0);
});
