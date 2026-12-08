import test from "node:test";
import assert from "node:assert/strict";
import {createGame,startCombat,stepCombat} from "../src/logic.js";
import {angleDelta,smoothHeading,crawlerGait,deathStyle,deathDuration,MOB_ANIMATION_PROFILES,smooth} from "../src/mob-motion.js";

test("heading eases along shortest arc across the wrap boundary",()=>{
  const a=Math.PI-.05,b=-Math.PI+.05;
  assert.ok(Math.abs(angleDelta(a,b)-.1)<1e-8);
  assert.ok(smoothHeading(a,b,.016)>a);
  assert.ok(Math.abs(angleDelta(smoothHeading(a,b,1),b))<1e-7);
});
test("crawler tripods alternate; reduced motion and statuses select distinct death styles",()=>{
  assert.ok(Math.abs(crawlerGait(0,0,-1).sweep+crawlerGait(0,0,1).sweep)<1e-8);
  assert.equal(smooth(-1),0);assert.equal(smooth(2),1);
  assert.equal(deathStyle({variant:"blot"}),"liquid");
  assert.equal(deathStyle({variant:"crawler"}),"shatter");
  assert.equal(deathStyle({variant:"wisp"}),"spectral");
  assert.equal(deathStyle({variant:"blot",statuses:{freeze:1}}),"frozen");
  assert.equal(deathStyle({variant:"crawler",statuses:{burn:1}}),"burning");
  assert.ok(deathDuration("crawler","shatter",true)<deathDuration("crawler","shatter"));
  assert.equal(Object.keys(MOB_ANIMATION_PROFILES).length,15);
  assert.equal(deathDuration("blot","liquid"),1700);
  assert.equal(deathDuration("crawler","shatter"),2100);
  assert.equal(deathDuration("wisp","spectral"),1800);
  assert.equal(deathDuration("boss","bossShatter"),5000);
});
test("final kill emits a visual snapshot without delaying chapter progression",()=>{
  const g=createGame(()=>0);g.phase="ready";startCombat(g,()=>0);
  stepCombat(g,.05,()=>0);const e=g.enemies[0];g.spawned=g.spawnTotal;e.hp=0;e.statuses.freeze=.5;
  stepCombat(g,.01,()=>0);
  assert.equal(g.kills,1);assert.equal(g.enemies.length,0);assert.equal(g.wave,2);assert.equal(g.phase,"place");
  assert.equal(g.mobDeaths.length,1);assert.equal(g.mobDeaths[0].id,e.id);assert.equal(g.mobDeaths[0].variant,"blot");
  assert.ok(g.mobDeaths[0].statuses.freeze>0);
});
test("escaped mobs do not generate death effects",()=>{
  const g=createGame(()=>0);g.phase="ready";startCombat(g,()=>0);stepCombat(g,.05,()=>0);
  const e=g.enemies[0];e.progress=g.route.length-1;stepCombat(g,.01,()=>0);
  assert.equal(g.lives,95);assert.equal(g.kills,0);assert.equal(g.mobDeaths.length,0);assert.equal(g.mobEscapes.length,1);assert.equal(g.mobEscapes[0].loss,5);
});
