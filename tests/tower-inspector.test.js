import test from "node:test";
import assert from "node:assert/strict";
import {MATERIALS,RECIPES,elementInfo} from "../src/logic.js";
import {towerProfile,inspectorRecipeState} from "../src/tower-inspector.js";
import {STAT_ICONS} from "../src/stat-icons.js";
test("every tower form has usable combat copy, material identity, lore and labeled statistics",()=>{
 const towers=[...Object.values(MATERIALS),...RECIPES];
 assert.equal(towers.length,260);
 for(const t of towers){
  const p=towerProfile(t);
  assert.ok(p.description&&p.style&&p.rank&&p.lore&&p.elements.length,t.name);
  assert.ok(p.stats.length,t.name);
  for(const s of p.stats){assert.ok(s.label&&s.value&&s.explanation&&Object.hasOwn(STAT_ICONS,s.icon),t.name);assert.doesNotMatch(s.value,/NaN|undefined/);}
 }
 assert.equal(new Set(towers.map(t=>towerProfile(t).lore)).size,64);
});
test("boost and curse inspector stats communicate the actual utility, not direct DPS",()=>{
 for(const t of RECIPES.filter(t=>t.power==="boost"||t.power==="curse")){
  const p=towerProfile(t);
  assert.equal(p.detail,"No direct damage.");
  assert.ok(!p.stats.some(s=>s.label==="Damage"||s.label==="DPS"),t.name);
 }
 const p=towerProfile(elementInfo("far-reaching-quill"));
 assert.match(p.description,/range by 12%/);
 assert.equal(p.stats[0].label,"Range boost");
 assert.match(towerProfile(elementInfo("puppet-master")).description,/attack one another/);
 assert.match(towerProfile(elementInfo("ash-kite")).description,/chosen location/);
 assert.match(towerProfile(elementInfo("paper-lantern")).description,/beam/);
});
test("general recipes remain a manually opened view",()=>{
 assert.deepEqual(inspectorRecipeState(true,3,3),{open:true,changed:false});
 assert.deepEqual(inspectorRecipeState(false,3,4),{open:false,changed:true});
 assert.deepEqual(inspectorRecipeState(true,3,4),{open:false,changed:true});
 assert.deepEqual(inspectorRecipeState(true,3,3,true),{open:false,changed:false});
});
