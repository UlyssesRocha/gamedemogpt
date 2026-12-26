import test from "node:test";
import assert from "node:assert/strict";
import {RaceRoom,weightedBan} from "../server/race-room.js";
import {SCROLL_ROOTS,normalWaveStats,planWave,placeElement,protectedTile,demolishTile,checkpointIndices} from "../src/logic.js";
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
function finish(r,seat){
  const g=r.players[seat].game;
  assert.equal(g.hand.length,7);
  for(let z=0;z<17&&g.phase==="place";z++)for(let x=0;x<17&&g.phase==="place";x++){
    if(!g.walls.has(x+","+z))placeElement(g,x,z,g.selectedHand);
  }
  assert.equal(g.phase,"choose");
  return {type:"select",chapter:g.wave,id:g.placements[0].id};
}
test("two global launches preserve partial hands and concurrent selections",()=>{
  const r=room(),slow=r.players[2].game;
  const first=finish(r,0),second=finish(r,1);
  assert.equal(placeElement(slow,6,6,0),null);
  r.command(0,first);
  r.tick(.05);
  assert.throws(()=>r.command(0,first));
  r.command(1,second);
  assert.equal(r.chapter,1);
  r.command(0,finish(r,0));
  r.tick(.05);
  assert.equal(r.chapter,2);
  assert.deepEqual(slow.enemies.map(e=>e.wave),[1,2]);
  assert.equal(slow.used.length,1);
  assert.equal(slow.towers.length,0);
  assert.equal(r.snapshot(2).players[2].board.pending,2);
  r.command(2,finish(r,2));
  r.command(2,finish(r,2));
  assert.equal(r.chapter,2);
  assert.equal(slow.wave,3);
  for(let i=0;i<400;i++)r.tick(.05);
  assert.ok(slow.kills+slow.enemies.length>0);
});
test("placing a tower across two active waves detours mobs and later spawns immediately",()=>{
  const r=room(),host=r.players[0].game,g=r.players[1].game;
  host.phase="ready";r.seal(0);r.tick(.05);
  host.phase="ready";r.seal(0);r.tick(.05);
  const [first,second]=g.enemies;
  const before=[first.x,first.z];
  assert.equal(placeElement(g,2,1,0),null);
  assert.deepEqual([first.x,first.z],before);
  for(const w of g.activeWaves){
    assert.ok(w.blocks.has("2,1"));
    assert.ok(!w.route.some(p=>p.x===2&&p.z===1));
  }
  for(const e of [first,second]){
    assert.ok(checkpointIndices(e.liveRoute).every(i=>i>=0));
    assert.ok(!e.liveRoute.slice(Math.ceil(e.progress)).some(p=>p.x===2&&p.z===1));
  }
  r.tick(.05);
  assert.ok(Math.hypot(first.x-before[0],first.z-before[1])<.3);
  for(let i=0;i<90;i++){
    r.tick(.05);
    assert.ok(!g.enemies.some(e=>Math.round(e.x)===2&&Math.round(e.z)===1));
  }
});
test("rerouting preserves the next seal and removal restores a shortcut",()=>{
  const r=room(),g=r.players[1].game;
  r.players[0].game.phase="ready";r.seal(0);r.tick(.05);
  const e=g.enemies[0];e.progress=10.25;e.x=4.25;e.z=8;
  assert.match(placeElement(g,4,8,0),/Occupied/);
  assert.equal(placeElement(g,6,8,0),null);
  assert.equal(checkpointIndices(e.liveRoute).findIndex(i=>i>e.progress),2);
  const length=e.liveRoute.length;
  g.placements=[];g.walls.add("6,8");g.olderTiles.add("6,8");
  assert.equal(demolishTile(g,6,8),null);
  assert.ok(e.liveRoute.length<length);
  assert.deepEqual([e.x,e.z],[4.25,8]);
});
test("an isolated mob prevents placement even if the main maze remains open",()=>{
  const r=room(),g=r.players[1].game;
  r.players[0].game.phase="ready";r.seal(0);r.tick(.05);
  const e=g.enemies[0];e.x=2;e.z=4;e.progress=4;
  g.walls=new Set(["1,4","3,4","2,3"]);
  assert.match(placeElement(g,2,5,0),/trap/);
  assert.equal(g.used.length,0);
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
