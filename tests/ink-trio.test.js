import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, startCombat, stepCombat, MATERIALS, MOB_TYPES, mobOdds, calculateRoute,checkpointIndices,SCROLL_ROOTS} from '../src/logic.js';
import {escapeDamage} from '../src/corruption-rules.js';
import {mobTraits} from '../src/mob-inspection.js';
import {statIconSvg} from '../src/stat-icons.js';
import {advanceCrossing} from '../src/ink-crossings.js';

function trial(id,roots){
 const g=createGame(()=>.5,roots);
 g.wave=16;
 g.wavePlans=[{wave:16,roster:[MOB_TYPES.find(t=>t.id===id)]}];
 g.phase='ready';
 g.walls.add('6,8');
 g.route=calculateRoute(g);
 startCombat(g,()=>.5);
 stepCombat(g,.05);
 for(const t of mobTraits(g.enemies[0]))assert.ok(statIconSvg(t.icon));
 return g;
}
test('opening chapters preserve the roster and Foldhopper unlocks after boss three',()=>{
 for(let w=1;w<16;w++)assert.ok(!mobOdds(w).some(m=>m.id==='hopper'&&m.chance));
 assert.ok(mobOdds(16).some(m=>m.id==='hopper'&&m.chance>0));
});
for(const id of ['hopper','burrower'])test(id+' crosses a barrier and clears all seals',()=>{
 const g=trial(id),indices=checkpointIndices(g.route);
 let seen=false;
 for(let i=0;i<2000&&g.phase==='combat';i++){
   const e=g.enemies[0],c=e.crossing;
   if(c){
    seen=true;
    assert.ok(c.len<=(id==='hopper'?2:3));
    assert.ok(!indices.some(n=>n>c.i&&n<c.j));
   }
   stepCombat(g,.05);
 }
 assert.ok(seen);
 assert.equal(g.wave,17);
 assert.equal(g.lives,95);
});
test('detour containing a seal must be walked',()=>{
 const e={variant:'hopper',progress:0};
 advanceCrossing(e,[{x:0,z:0},{x:0,z:1},{x:1,z:1},{x:2,z:1},{x:2,z:0}],.1,.1,()=>[0,2,4]);
 assert.equal(e.progress,.1);
});
test('shards inherit the wave and position, cap damage, and cannot split again',()=>{
 const g=trial('revenant'),p=g.enemies[0];
 p.hp=0;
 stepCombat(g,.05);
 assert.equal(g.enemies.length,2);
 assert.ok(g.enemies.reduce((n,e)=>n+e.hp,0)<=p.maxHp*.35);
 for(const e of g.enemies){
  assert.equal(e.variant,'shard');
  assert.equal(e.progress,p.progress);
  assert.equal(e.wave,p.wave);
  assert.equal(escapeDamage(e),3);
  e.hp=0;
 }
 stepCombat(g,.05);
 assert.equal(g.wave,17);
});
test('every five-scroll selection can damage all three families with basic towers',()=>{
 let sets=0;
 for(let mask=0;mask<256;mask++){
  const roots=SCROLL_ROOTS.filter((_,i)=>mask&(1<<i));
  if(roots.length!==5)continue;
  sets++;
  for(const id of ['hopper','burrower','revenant']){
    const g=trial(id,roots),p=g.enemies[0];
    if(id==='revenant'){p.hp=0;stepCombat(g,.05);}
    const target=g.enemies[0];
    g.towers=roots.map((root,i)=>({...MATERIALS[root],id:100+i,type:root,x:target.x+1,z:target.z}));
    stepCombat(g,.05);
    assert.ok(target.hp<target.maxHp,roots.join(',')+' '+target.variant);
  }
 }
 assert.equal(sets,56);
});
