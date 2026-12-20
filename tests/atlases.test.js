import test from 'node:test';
import assert from 'node:assert/strict';
import {SCROLL_ROOTS} from '../src/logic.js';
import {plans} from '../src/planner.js';
import {atlasFor,crestSVG} from '../src/atlases.js';

test('all five-scroll sets reveal a distinct, order-independent, playable Atlas',()=>{
 const names=new Set(),crests=new Set();
 for(let mask=0;mask<(1<<SCROLL_ROOTS.length);mask++){
  const roots=SCROLL_ROOTS.filter((_,i)=>mask&(1<<i));
  const a=atlasFor(roots,plans);
  if(roots.length!==5){assert.equal(a,null);continue;}
  assert.equal(atlasFor([...roots].reverse(),plans).name,a.name);
  names.add(a.name);crests.add(crestSVG(a));
  assert.ok(a.strategy&&a.strength&&a.weakness);
  assert.ok(a.direct&&a.air&&a.group);
  assert.equal(a.signature.tier,a.signature.r.stage-1);
  assert.ok([1,2,3].includes(a.signature.tier));
  assert.ok(a.signature.roots.every(root=>roots.includes(root)));
  assert.ok(a.counts.every(n=>n>0));
  assert.equal(a.counts.reduce((x,y)=>x+y),plans.filter(p=>p.roots.every(k=>roots.includes(k))).length);
 }
 assert.equal(names.size,252);assert.equal(crests.size,252);
});
test('the Obsidian Loom fits its real scroll lineup',()=>{
 const a=atlasFor(['sand','water','wax','coal','thread'],plans);
 assert.equal(a.name,'The Obsidian Loom');
 assert.deepEqual(a.counts,[20,20,12,6,6]);
 assert.equal(a.signature.r.design,'incandescent-loom');
});
