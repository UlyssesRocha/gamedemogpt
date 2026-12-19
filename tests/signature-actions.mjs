import assert from 'node:assert/strict';
import {RECIPES,availableBindings,createGame,elementInfo,recipeRoots,startCombat,stepCombat} from '../src/logic.js';
import {atlasSets} from '../src/atlases.js';
import {plans} from '../src/planner.js';

const signatures=RECIPES.filter(r=>r.sig);
const depthCounts=[0,0,0,0,0];
assert.equal(new Set(signatures.map(r=>r.sig.text)).size,56);
for(const scrollRoots of atlasSets){
 const recipes=availableBindings({scrollRoots}).filter(r=>r.sig);
 assert.equal(recipes.length,1);
 const [r]=recipes;
 assert.equal(r.sig.key,scrollRoots.map(k=>elementInfo(k).code[0]).join(""));
 assert.equal(new Set(r.ingredients.map(k=>elementInfo(k).design)).size,3);
 assert(r.ingredients.every(k=>elementInfo(k).stage>0));
 assert.equal(recipeRoots(r.id).length,5);
 assert.equal(plans.find(p=>p.r.id===r.id).depth,r.stage);
 depthCounts[r.stage]++;
 const rng=()=>.42;
 const game=createGame(rng,scrollRoots);
 game.phase="ready";
 const t={...r,type:r.id,id:1,x:3,z:5,cooldown:0};
 const ally={...elementInfo("feather"),id:2,type:"feather",x:3,z:4,range:5,cooldown:20};
 game.nextId=2;game.towers=[t,ally];
 assert.equal(startCombat(game,rng),null);
 game.spawned=game.spawnTotal;
 for(let i=0;i<8;i++)game.enemies.push({
   id:++game.nextId,hp:1e6,maxHp:1e6,age:3,progress:3+i*.4,speed:.35,x:2,z:4,
   flying:r.ground===false||i===7,statuses:{},variant:"blot",wave:1,controlLock:0
 });
 for(let i=0;i<80;i++)stepCombat(game,.05,rng);
 assert(t.lastCast!=null,r.name);
 assert(game.enemies.every(e=>Number.isFinite(e.hp+e.progress)),r.name);
 assert.equal(t.skillJobs.length,0,r.name);
 if(t.power==="boost")assert(ally.cooldown<15.99,r.name);
 else assert(game.enemies.some(e=>e.hp<1e6||e.progress<3),r.name);
}
assert(depthCounts.slice(2).every(n=>n>0));
console.log("Signature combat passed",depthCounts.slice(2));

// Check the three Phoenix forks independently of the base directional attack.
const {stepSignature}=await import("../src/atlas-skills.js");
for(const [key,depth] of [["PVTCF",2],["PXCWF",3],["PXTCF",4]]){
 const tower={...signatures.find(r=>r.sig.key===key),x:0,z:0};
 assert.equal(tower.stage,depth);
 const enemies=[1,2,3,4].map(id=>({id,progress:id,x:id/4,z:0,hp:100}));
 const game={time:0,towers:[tower],enemies,route:[]};
 const hits=[];
 const tick=dt=>{game.time+=dt;stepSignature(game,tower,dt,(_,e)=>e.hp>0,(_,t,e,j)=>hits.push([e.id,j.fx,j.progress]));};
 tick(.01);
 if(depth===2){
   tick(.6);
   assert.equal(new Set(hits.map(h=>h[0])).size,4);
   assert(hits.every(h=>h[1]==="burn"));
 }else if(depth===3){
   enemies[3].hp=0;
   tick(1.3);
   assert.equal(hits.length,7);
 }else{
   enemies[3].hp=0;
   for(const e of enemies)e.progress+=2;
   tick(2.1);
   assert.deepEqual(hits.slice(3),[[3,"recall",3],[2,"recall",2]]);
 }
}
