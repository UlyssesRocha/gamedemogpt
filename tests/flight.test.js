import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,startCombat,stepCombat,calculateRoute,checkpointIndices,MOB_TYPES,MATERIALS,SCROLL_ROOTS,planWave} from '../src/logic.js';
import {advanceFlight} from '../src/ink-crossings.js';

function trial(id){
 const g=createGame(()=>.2);
 g.walls.add('6,8');
 g.route=calculateRoute(g);
 g.wave=22;
 g.wavePlans=[{wave:22,roster:[MOB_TYPES.find(m=>m.id===id)]}];
 g.phase='ready';
 startCombat(g,()=>.2);
 stepCombat(g,.05);
 return g;
}
test('flight visits every seal in order at physical distance, including after rewind',()=>{
 const g=trial('raven'),e={progress:0},route=g.route;
 const stops=checkpointIndices(route);
 for(let k=1;k<stops.length;k++){
   const a=route[stops[k-1]],b=route[stops[k]];
   advanceFlight(e,route,Math.hypot(b.x-a.x,b.z-a.z),checkpointIndices);
   assert.equal(e.progress,stops[k]);
   assert.deepEqual([e.x,e.z],[b.x,b.z]);
 }
 e.progress=stops[1];
 advanceFlight(e,route,4,checkpointIndices);
 assert.ok(Math.hypot(e.x-6,e.z-8)<1e-9);
});
for(const id of ['raven','bat','moth','dragonfly','ray','worm','mantis','wisp','mirror']){
 test(id+' bypasses a barrier and finishes the chapter',()=>{
   const g=trial(id);
   let seen=false;
   for(let n=0;n<2000&&g.phase==='combat';n++){
     const e=g.enemies[0];
     if(e.flying?Math.hypot(e.x-6,e.z-8)<.2:e.crossing)seen=true;
     stepCombat(g,.05);
   }
   assert.ok(seen);
   assert.equal(g.wave,23);
 });
}
test('all 56 scroll combinations deal damage to every flying species',()=>{
 let sets=0;
 for(let mask=0;mask<256;mask++){
   const roots=SCROLL_ROOTS.filter((_,i)=>mask&(1<<i));
   if(roots.length!==5)continue;
   sets++;
   for(const id of ['bat','raven','moth','dragonfly','ray']){
     const g=trial(id),e=g.enemies[0];
     g.towers=roots.map((root,i)=>({...MATERIALS[root],id:i+10,x:e.x+1,z:e.z,type:root}));
     stepCombat(g,.05);
     assert.ok(e.hp<e.maxHp,roots.join(',')+' '+id);
   }
 }
 assert.equal(sets,56);
});
test('ground-only tower cannot damage flyers',()=>{
 const g=trial('moth'),e=g.enemies[0];
 g.towers=[{...MATERIALS.poison,id:15,type:'poison',x:e.x+1,z:e.z}];
 stepCombat(g,.05);
 assert.equal(e.hp,e.maxHp);
});
test('mixed waves cap aerial pressure',()=>{
 for(let w=16;w<=100;w++){
   const {roster}=planWave(w,()=>.999999);
   assert.ok(roster.filter(m=>m.flying).length<=Math.ceil(.30*roster.length));
 }
});
