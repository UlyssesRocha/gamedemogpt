import test from "node:test";
import assert from "node:assert/strict";
import { RECIPES, elementInfo, boostsFor, rangeCells } from "../src/logic.js";
import { towerProfile } from "../src/tower-inspector.js";
test("crafted evolution preserves parent power and direct damage capability",()=>{
 for(const r of RECIPES.filter(r=>r.stage>1)){
  for(const id of r.ingredients){const parent=elementInfo(id);if(!parent.crafted)continue;
   assert.equal(r.power,parent.power,r.name);
   assert.equal(r.damage>0,parent.damage>0,r.name);
   if(r.power==="boost")assert.equal(r.special,parent.special,r.name);
  }
 }
 assert.ok(elementInfo("beacon-lantern").damage>0);
 assert.equal(elementInfo("beacon-lantern").power,"beam");
});
test("boosts apply board-wide; strongest per kind wins, no self or utility boosting",()=>{
 const target={...elementInfo("paper"),id:1,x:0,z:0};
 const booster=(type,id)=>({...elementInfo(type),id,x:16,z:16});
 const low=booster("solar-codex",2),high=booster("solar-codex-ascendant",3),speed=booster("steam-geyser",4),reach=booster("far-reaching-quill-masterwork",5);
 assert.deepEqual(boostsFor(target,[target,low,high,speed,reach],5),{power:high.utility,speed:speed.utility,range:reach.utility,critical:0});
 assert.deepEqual(boostsFor(low,[low,high,speed,reach],5),{power:0,speed:0,range:0,critical:0});
 assert.ok(reach.detection>0);
 for(const r of RECIPES.filter(r=>r.power==="boost")){
  assert.equal(r.range,0,r.name);assert.equal(r.globalBoost,true,r.name);
  assert.deepEqual(rangeCells({...r,x:8,z:8}),[]);
  const hud=towerProfile(r);assert.ok(hud.stats.some(x=>x.label==="Scope"&&x.value==="Global"));assert.ok(!hud.stats.some(x=>x.label==="Radius"));
 }
});
