import { test } from "node:test";
import assert from "node:assert/strict";
import { BASE_MOB_ROSTER } from "../src/logic.js";
import { MOB_LORE, liveMobs, selectedMob, healthFraction, routeFraction, mobTraits, inspectionStats } from "../src/mob-inspection.js";
const mob={id:1,variant:"blot",hp:50,maxHp:100,speed:2,progress:3,age:3,statuses:{},category:"Easy"};
test("every base roster member has distinct lore",()=>{
  assert.equal(Object.keys(MOB_LORE).length,BASE_MOB_ROSTER.length);
  assert.equal(new Set(Object.values(MOB_LORE)).size,BASE_MOB_ROSTER.length);
  for(const type of BASE_MOB_ROSTER)assert.ok(MOB_LORE[type.id]);
});
test("overview and selection only include living, unescaped combat mobs",()=>{
  const game={phase:"combat",enemies:[mob,{...mob,id:2,hp:0},{...mob,id:3,escaped:true}],inspectedMob:null};
  assert.deepEqual(liveMobs(game),[mob]);assert.equal(selectedMob(game),null);
  game.inspectedMob=1;assert.equal(selectedMob(game),mob);
  game.inspectedMob=2;assert.equal(selectedMob(game),null);
  game.inspectedMob=3;assert.equal(selectedMob(game),null);
  game.phase="place";assert.deepEqual(liveMobs(game),[]);
});
test("health and route fractions clamp and live stats use actual movement effects",()=>{
  assert.equal(healthFraction(mob),.5);
  assert.equal(healthFraction({...mob,hp:-3}),0);
  assert.equal(healthFraction({...mob,hp:150}),1);
  assert.equal(routeFraction(mob,Array(7)),.5);
  assert.equal(routeFraction(mob,[]),0);
  const s=inspectionStats({...mob,statuses:{freeze:.5}},Array(7));
  assert.equal(s.speed,0);assert.equal(s.baseSpeed,2);assert.equal(s.effects[0].label,"Frozen");
  assert.ok(mobTraits({...mob,boss:true}).some(t=>t.label==="Control resistance"));
  assert.ok(!mobTraits(mob).some(t=>t.label==="Control resistance"));
});
