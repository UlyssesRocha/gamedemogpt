import test from "node:test";
import assert from "node:assert/strict";
import {plans} from "../src/planner.js";
import {SCROLL_ROOTS,RECIPES,availableBindings} from "../src/logic.js";
import {towerProfile} from "../src/tower-inspector.js";

test("every five-scroll draft matches the game's binding rules",()=>{
  let drafts=0;
  for(let mask=0;mask<(1<<SCROLL_ROOTS.length);mask++){
    const scrollRoots=SCROLL_ROOTS.filter((_,i)=>mask&(1<<i));
    if(scrollRoots.length!==5)continue;
    drafts++;
    const expected=availableBindings({scrollRoots}).filter(r=>!r.refinement);
    const visible=plans.filter(p=>p.roots.every(id=>scrollRoots.includes(id)));
    assert.deepEqual(visible.map(p=>p.r.id).sort(),expected.map(r=>r.id).sort());
  }
  assert.equal(drafts,252);
});
test("progression accounts for repeated refinements and exclusive family skills",()=>{
  assert.equal(plans.length,RECIPES.length);
  for(const p of plans){
    assert.ok(towerProfile(p.r).description);
    assert.ok(p.pieces>=3 && p.depth>=1);
    for(const skill of p.exclusive)
      assert.ok(RECIPES.every(r=>r.design===p.r.design||!r.special.split(",").includes(skill)));
  }
  const prism=plans.find(p=>p.r.id==="glass-prism");
  assert.equal(prism.pieces,3);
  assert.equal(prism.tier,0);
  assert.equal(plans.find(p=>p.r.id==="sevenfold-prism").pieces,9);
  assert.equal(plans.find(p=>p.r.id==="dawn-archive").tier,2);
});
