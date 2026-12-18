import test from 'node:test';
import assert from 'node:assert/strict';
import {tickAbilities,absorb,blockHit,abilityTraits} from '../src/ink-abilities.js';
import {createGame,calculateRoute,MOB_TYPES,planWave,startCombat,stepCombat} from '../src/logic.js';
import {STAT_ICONS} from '../src/stat-icons.js';
const mob=variant=>({variant,hp:50,maxHp:100,x:1,z:1,tier:4,statuses:{}});
const game=(...enemies)=>({enemies,towers:[{x:1,z:2}],nextId:20});
test('Mythic shell fires once and erosion counters armour',()=>{
 const e=mob('scarab'),g=game(e);
 tickAbilities(g,.1);
 assert.equal(absorb(e,20),10);
 tickAbilities(g,.1);
 assert.equal(blockHit(e,{},100),75);
 e.erosion=.3;
 assert.equal(absorb(e,blockHit(e,{},100)),100);
});
test('reflection caps, switches and expires',()=>{
 const e=mob('mirror');
 for(let i=0;i<12;i++)blockHit(e,{root:'paper'},100);
 assert.equal(blockHit(e,{root:'paper'},100),70);
 assert.equal(blockHit(e,{root:'coal'},100),100);
 tickAbilities(game(e),3.1);
 assert.equal(e.adaptRoot,null);
});
test('haze takes strongest value and dash can be interrupted',()=>{
 const e=mob('quill'),g=game(e,mob('serpent'),mob('serpent'));
 tickAbilities(g,3);
 assert.equal(e.speedScale,1.6);
 assert.equal(g.towers[0].haze,.15);
 e.statuses.stun=.5;
 g.towers[0].z=7;
 tickAbilities(g,.1);
 assert.equal(e.speedScale,1);
 assert.equal(g.towers[0].haze,0);
});
test('wax protects four allies and rebloom stops when hit',()=>{
 const allies=Array.from({length:5},()=>mob('bloom')),g=game(mob('wax'),...allies);
 tickAbilities(g,1.5);
 assert.equal(allies.filter(e=>e.shield===15).length,4);
 tickAbilities(g,.5);
 assert.ok(allies[0].hp>50);
 absorb(allies[0],5);
 tickAbilities(g,.1);
 assert.equal(allies[0].healing,false);
 tickAbilities(g,3);
 assert.equal(allies[0].shield,0);
});
for(const variant of ['boss','scribe','unwritten'])test(variant+' processes skipped thresholds once',()=>{
 const e={...mob(variant),boss:true,hp:21,speed:1,progress:1},g=game(e);
 tickAbilities(g,.1);tickAbilities(g,.1);
 assert.equal(e.stage,3);
 if(variant==='boss')assert.equal(g.enemies.length,5);
 if(variant==='scribe')assert.equal(e.phaseCharges,2);
 if(variant==='unwritten')assert.equal(e.speedScale,1.2);
});
test('Chapter 36 introduces Spider and Mythic combat completes with all ability families',()=>{
 assert.ok(planWave(36,()=>.2).roster.some(m=>m.id==='spider'));
 const g=createGame(()=>.2);
 g.wave=46;g.phase='ready';g.walls.add('6,8');g.route=calculateRoute(g);
 const roster=MOB_TYPES.filter(m=>['scarab','serpent','quill','bloom','wax','mirror','spider'].includes(m.id)).map(m=>({...m,tier:4}));
 g.wavePlans=[{wave:46,roster}];
 startCombat(g,()=>.2);
 let climbed=false;
 for(let i=0;i<3000&&g.phase==='combat';i++){
   stepCombat(g,.05,()=>.2);
   for(const e of g.enemies){
     if(e.variant==='spider'&&e.crossing)climbed=true;
     assert.ok(Number.isFinite(e.x+e.z+e.hp));
     for(const trait of abilityTraits(e))assert.ok(STAT_ICONS[trait.icon]);
   }
 }
 assert.equal(climbed,true);
 assert.notEqual(g.phase,'combat');
});
