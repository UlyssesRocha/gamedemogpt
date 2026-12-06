import {test} from "node:test";
import assert from "node:assert/strict";
import {previewMob,waveRemaining,inspectionStats,mobTraits} from "../src/mob-inspection.js";
import {planWave,summarizeWave} from "../src/logic.js";
test("upcoming mob snapshot uses announced wave values, not live data",()=>{
  const plan=planWave(16,()=>0),row=summarizeWave(plan)[0],mob=previewMob(row,plan.wave);
  assert.equal(mob.preview,true);assert.equal(mob.variant,row.id);assert.equal(mob.count,row.count);
  assert.equal(mob.tier,row.tier);assert.equal(mob.maxHp,row.hp);assert.equal(mob.speed,row.speed);
  const stats=inspectionStats(mob,[]);assert.equal(stats.speed,row.speed);assert.deepEqual(stats.effects,[]);
});
test("boss preview keeps boss-specific traits",()=>{
  const row=summarizeWave(planWave(5,()=>0))[0];
  assert.ok(mobTraits(previewMob(row,5)).some(t=>t.label==="Control resistance"));
});
test("remaining wave includes unspawned and living mobs, excludes defeated and escaped",()=>{
  const game={phase:"combat",spawnTotal:8,spawned:0,enemies:[]};
  assert.deepEqual(waveRemaining(game),{remaining:8,total:8,percent:100});
  game.spawned=5;game.enemies=[{hp:2},{hp:1},{hp:0},{hp:2,escaped:true}];
  assert.deepEqual(waveRemaining(game),{remaining:5,total:8,percent:63});
  game.spawned=8;game.enemies=[];assert.equal(waveRemaining(game).percent,0);
  assert.equal(waveRemaining({...game,spawnTotal:0}).percent,0);
});
