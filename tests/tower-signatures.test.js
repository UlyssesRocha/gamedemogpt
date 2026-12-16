import test from "node:test";
import assert from "node:assert/strict";
import {MATERIALS, RECIPES, SCROLL_ROOTS, createGame, enableRace, elementInfo, stepCombat} from "../src/logic.js";
import {attackProfile, flightPoint} from "../src/combat-motion.js";
import {signatureFor} from "../src/tower-signatures.js";

test("every tower grade retains the signature of its three ingredients or starter",()=>{
  const families=RECIPES.filter(r=>r.stage===1);
  const ids=new Set([...SCROLL_ROOTS,...families.map(r=>r.id)]);
  assert.equal(ids.size,64);
  for(const type of [...Object.keys(MATERIALS),...RECIPES.map(r=>r.id)]){
    const info=elementInfo(type);
    assert.ok(ids.has(info.design), type);
    const signature=signatureFor(info.design);
    assert.equal(signature.id,info.design);
    assert.ok(signature.tempo>0);
    if(info.stage)assert.deepEqual([...info.damageRoots].sort(),[...elementInfo(info.design).damageRoots].sort(),type);
    const profile=attackProfile({...info,towerType:type});
    assert.equal(profile.design,signature.id);
    assert.equal(profile.ink,signature.ink);
    const start={x:1,y:1,z:2}, end={x:0,y:.5,z:6};
    assert.deepEqual(flightPoint(start,end,0,profile),start);
    assert.deepEqual(flightPoint(start,end,1,profile),end);
    assert.ok(Object.values(flightPoint(start,end,.42,profile)).every(Number.isFinite),type);
  }
});

function volley(type){
  const g=enableRace(createGame(()=>.2)), p=g.route[0];
  g.phase="combat";
  g.towers=[{...elementInfo(type),type,id:100,x:p.x+1,z:p.z,cooldown:0}];
  g.enemies=Array.from({length:4},(_,i)=>({...p,id:200+i,wave:1,progress:0,hp:5000,maxHp:5000,speed:0,statuses:{}}));
  stepCombat(g,.05,()=>.5);
  return g;
}

test("chain hops retain the previous enemy as origin in race snapshots",()=>{
  const {shots}=JSON.parse(JSON.stringify(volley("ember-loom")));
  assert.equal(shots.length,3);
  shots.forEach((shot,i)=>{
    assert.equal(shot.serial,i+1);
    assert.equal(shot.hop,i);
    assert.equal(shot.design,"ember-loom");
    if(i){
      assert.equal(shot.sourceId,shots[i-1].targetId);
      assert.deepEqual(shot.from,shots[i-1].to);
    }
  });
});

test("piercing is one continuous pass and directional attacks fan out",()=>{
  const paper=volley("paper"),phoenix=volley("phoenix-fold");
  assert.equal(paper.shots.length,1);
  assert.equal(paper.shots[0].through.id,paper.enemies[2].id);
  assert.equal(paper.enemies.filter(e=>e.hp<e.maxHp).length,3);
  assert.deepEqual(phoenix.shots.map(s=>s.targetId),phoenix.enemies.map(e=>e.id));
});

test("area and pulse emit one field cue per cast regardless of enemy count",()=>{
  for(const type of ["water","sand","tide-stamp","venom-tide"]){
    const g=volley(type), t=g.towers[0];
    assert.deepEqual(t.fieldCast,{sequence:1,radius:Math.min(t.range,t.effectRadius)});
    stepCombat(g,.01,()=>.5);
    assert.equal(t.fieldCast.sequence,1);
    t.cooldown=0;
    stepCombat(g,.01,()=>.5);
    assert.equal(t.fieldCast.sequence,2);
  }
});
