import test from 'node:test';
import assert from 'node:assert/strict';
import {plans,plannerStats} from '../src/planner.js';
import {STAT_ICONS} from '../src/stat-icons.js';

test('all planner towers have usable stats and icons',()=>{
 for(const {r} of plans){
   const stats=plannerStats(r);
   assert.ok(stats.length>=2,r.name);
   for(const stat of stats){
     assert.ok(STAT_ICONS[stat.icon],r.name);
     assert.ok(stat.value&&!/NaN|undefined/.test(stat.value),r.name);
   }
   if(r.power==='boost')assert.equal(stats[1].value,'Global');
   if(r.power==='curse')assert.equal(stats[0].label,'Vulnerability');
 }
});
test('area fields show actual combat radius and damage cadence',()=>{
 const r=plans.find(p=>p.r.id==='blot-garden').r;
 const stats=Object.fromEntries(plannerStats(r).map(s=>[s.label,s.value]));
 assert.equal(+stats.Radius,Math.min(r.range,r.effectRadius));
 assert.equal(+stats['Damage / tick'],r.damage);
 assert.equal(stats.Interval,r.interval+'s');
 assert.equal(+stats['Max targets'],Math.max(5,r.targetLimit));
});
test('planner names the control effect and gives the push distance',()=>{
 const r=plans.find(p=>p.r.id==='chronos-engine').r;
 const stats=plannerStats(r);
 assert.equal(stats.find(s=>s.label==='Pushback').value,'1.2');
 assert.ok(!stats.some(s=>s.label==='Rewind'));
});
