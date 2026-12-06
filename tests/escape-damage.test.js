import {test} from "node:test";
import assert from "node:assert/strict";
import {MAX_PURITY,escapeDamage,corruptionFraction,stainSlot} from "../src/corruption-rules.js";
import {createGame,startCombat,stepCombat} from "../src/logic.js";
import {inspectionStats,previewMob} from "../src/mob-inspection.js";
const mob=(hp,category="Standard")=>({hp,maxHp:100,category,boss:category==="Boss",speed:2,age:3,statuses:{}});
test("escape damage scales with health and has bounded category caps",()=>{
 for(const [category,expected] of Object.entries({Easy:[1,2,3,4,5],Standard:[1,2,3,4,5],Swift:[1,2,3,4,5],Heavy:[1,2,4,5,6],Elite:[1,3,4,6,7],Boss:[2,5,7,10,12]})){
  assert.deepEqual([.01,25,50,75,100].map(hp=>escapeDamage(mob(hp,category))),expected);
  assert.equal(escapeDamage(mob(0,category)),0);
  assert.equal(escapeDamage(mob(200,category)),expected.at(-1));
  for(let hp=1;hp<=100;hp++)assert.ok(escapeDamage(mob(hp,category))>=escapeDamage(mob(hp-1,category)));
 }
});
function gameWithArrivals(lives,arrivals){
 const g=createGame(()=>0);g.phase="ready";startCombat(g,()=>0);
 g.lives=lives;g.spawned=g.spawnTotal;
 const end=g.route.at(-1);
 g.enemies=arrivals.map((m,i)=>({...m,...end,id:900+i,progress:g.route.length-1-.01}));
 return g;
}
test("multiple arrivals spend actual purity and report cumulative corruption",()=>{
 const g=gameWithArrivals(MAX_PURITY,[mob(1),mob(50),mob(100,"Boss")]);
 stepCombat(g,.1,()=>0);
 assert.equal(g.lives,84);
 assert.deepEqual(g.mobEscapes.map(e=>[e.damage,e.loss]),[[1,1],[3,4],[12,16]]);
 assert.ok(Math.abs(corruptionFraction(g.lives)-.16)<1e-9);
 assert.equal(stainSlot(1),1);assert.equal(stainSlot(100),20);
});
test("lethal leaks clamp at zero and emit only actual damage",()=>{
 const g=gameWithArrivals(3,[mob(100,"Boss"),mob(100)]);
 stepCombat(g,.1,()=>0);
 assert.equal(g.phase,"gameover");assert.equal(g.lives,0);
 assert.deepEqual(g.mobEscapes.map(e=>e.damage),[3]);
});
test("a killed mob at the end causes no purity loss",()=>{
 const g=gameWithArrivals(100,[{...mob(0),escaped:true}]);
 stepCombat(g,.1,()=>0);
 assert.equal(g.lives,100);assert.equal(g.kills,1);assert.equal(g.mobEscapes.length,0);
});
test("inspection shows current damage and preview shows maximum",()=>{
 assert.equal(inspectionStats(mob(50,"Boss"),[]).purityDamage,7);
 const preview=previewMob({id:"boss",name:"Boss",category:"Boss",hp:100,speed:2,count:1},5);
 assert.equal(inspectionStats(preview,[]).purityDamage,12);
});
