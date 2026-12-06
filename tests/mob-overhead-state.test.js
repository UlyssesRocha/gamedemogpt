import test from "node:test";
import assert from "node:assert/strict";
import { overheadState } from "../src/mob-overhead-state.js";
const mob=(hp,extra={})=>({hp,maxHp:100,...extra});
test("full-health ordinary mobs hide HP unless selected; bosses retain it",()=>{
  assert.equal(overheadState(mob(100)).showHealth,false);
  assert.equal(overheadState(mob(100),true).showHealth,true);
  assert.equal(overheadState(mob(100,{boss:true})).showHealth,true);
  assert.equal(overheadState(mob(99)).showHealth,true);
  assert.equal(overheadState(mob(0,{boss:true})).showHealth,false);
});
test("HP colour thresholds and clamping",()=>{
  assert.equal(overheadState(mob(51)).color,0x68bd83);
  assert.equal(overheadState(mob(50)).color,0xe5b34f);
  assert.equal(overheadState(mob(20)).color,0xe5b34f);
  assert.equal(overheadState(mob(19)).color,0xe45d65);
  assert.equal(overheadState(mob(-1)).hp,0);
  assert.equal(overheadState(mob(110)).hp,1);
});
test("active effects are independent of HP and expired effects disappear",()=>{
  const state=overheadState(mob(100,{statuses:{slow:.1,freeze:.2,burn:0,corrosion:.7}}));
  assert.equal(state.showHealth,false);
  assert.deepEqual(state.statuses,["freeze","slow","corrosion"]);
  assert.deepEqual(overheadState(mob(90,{statuses:{stun:.1,burn:.4}})).statuses,["stun","burn"]);
  assert.deepEqual(overheadState(mob(90,{statuses:{stun:0,burn:0}})).statuses,[]);
});
