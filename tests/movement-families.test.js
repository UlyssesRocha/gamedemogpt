import test from 'node:test';
import assert from 'node:assert/strict';
import {MOB_TYPES,createGame,calculateRoute,planWave,startCombat,stepCombat} from '../src/logic.js';
import {movement,movementTraits} from '../src/movement.js';
import {MOB_LORE} from '../src/mob-inspection.js';
import {MOB_ANIMATION_PROFILES} from '../src/mob-motion.js';
test('five independent regular families per movement style',()=>{
  assert.equal(new Set(MOB_TYPES.map(t=>t.id)).size,MOB_TYPES.length);
  for(const style of ['Pathwalker','Jumper','Burrower','Phasewalker','Skyborne']){
    const families=MOB_TYPES.filter(t=>movement(t.id).style===style);
    assert.ok(families.length>=5,style);
    for(const t of families){
      assert.ok(MOB_LORE[t.id]&&MOB_ANIMATION_PROFILES[t.id],t.id);
      if(style!=='Pathwalker')assert.equal(movementTraits(t.id)[0].label,style);
    }
  }
});
test('each new family debuts on schedule even with extreme rolls',()=>{
  for(const t of MOB_TYPES.filter(m=>m.unlock>=16))for(const roll of [0,.99999]){
    const {roster}=planWave(t.unlock,()=>roll);
    assert.ok(roster.filter(m=>m.id===t.id).length>=2,t.id);
    assert.ok(roster.filter(m=>m.flying).length<=roster.length*.30);
    assert.ok(!roster.some(m=>m.unlock>t.unlock));
  }
});
for(const m of MOB_TYPES)test(m.name+' follows its advertised movement and exits',()=>{
 const g=createGame(()=>.1);
 g.walls.add('6,8');
 g.route=calculateRoute(g);
 g.wave=36;
 g.wavePlans=[{wave:36,roster:[m]}];
 g.phase='ready';
 startCombat(g,()=>.1);
 let bypass=false;
 for(let i=0;i<2000&&g.phase==='combat';i++){
   stepCombat(g,.05);
   const e=g.enemies[0];
   if(!e)continue;
   assert.equal(e.flying,movement(m.id).style==='Skyborne');
   if(Math.hypot(e.x-6,e.z-8)<.23)bypass=true;
   if(e.crossing)assert.ok(e.crossing.len<=movement(m.id).reach);
 }
 assert.equal(bypass,movement(m.id).style!=='Pathwalker');
 assert.equal(g.wave,37);
});
