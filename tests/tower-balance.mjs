// Run with node tests/tower-balance.mjs
import assert from "node:assert/strict";
import {atlasSets} from "../src/atlases.js";
import {applyTowerStatuses} from "../src/mob-status.js";
import {recipeEntries} from "../src/recipe-tracker.js";
import {
  MATERIALS, RECIPES, REFINEMENTS, availableBindings, recipeRoots, elementInfo,
  isStarterOffence, bindingOptions, combineAt, createGame, findRecipe
} from "../src/logic.js";

const dps = tower => tower.damage / tower.interval;
const minCrafted = Math.min(...RECIPES.filter(t=>t.damage>0).map(dps));
assert(minCrafted>=12);
for (const t of Object.values(MATERIALS)) {
  assert.equal(t.rarity,"Common");
  assert(dps(t)<=9.51);
  const enemy = {hp:100,statuses:{}};
  applyTowerStatuses(enemy,t);
  const dot = Object.values(enemy.dotPower??{}).reduce((a,b)=>a+b,0);
  assert(dps(t)+dot<minCrafted,t.name);
}
for (const r of REFINEMENTS) {
  const base = elementInfo(r.a);
  assert.equal(r.a,r.b);
  assert.equal(r.design,base.design);
  assert.equal(r.power,base.power);
  assert.equal(r.grade,base.grade+1);
  assert(dps(r)>dps(base));
  assert(r.bindValue>base.bindValue);
}
const counts = new Map();
for (const scrollRoots of atlasSets) {
  const recipes = availableBindings({scrollRoots}).filter(r=>!r.refinement);
  const starters = recipes.filter(isStarterOffence);
  assert.equal(starters.length,10);
  assert.equal(new Set(starters.map(r=>[...recipeRoots(r.id)].sort().join())).size,10);
  assert(starters.some(r=>r.air));
  assert.equal(recipes.filter(r=>r.sig).length,1);
  assert.equal(recipes.filter(r=>r.stage<5&&r.rarity==="Super rare").length,2);
  for (const r of recipes) {
    counts.set(r.id,(counts.get(r.id)??0)+1);
    for (const type of r.ingredients) assert(recipeRoots(type).every(k=>scrollRoots.includes(k)));
    if (r.stage>1 && r.damage) assert(dps(r)>dps(elementInfo(r.a)),r.name);
  }
}
for (const r of RECIPES) {
  assert.equal(counts.get(r.id),{Uncommon:20,Rare:10,"Super rare":4,Exclusive:1}[r.rarity],r.name);
  const roots = atlasSets.find(set=>recipeRoots(r.id).every(k=>set.includes(k)));
  const routes = [r.ingredients];
  if (r.alternate) routes.push([r.a,r.b,r.alternate]);
  for (const route of routes) {
    const game = createGame(()=>.5,roots);
    game.placements = route.map((type,i)=>({...elementInfo(type),id:i+1,type,x:4+i,z:5}));
    game.nextId=3;
    assert.equal(findRecipe(...route)?.id,r.id);
    for (const id of [1,2,3]) {
      assert(bindingOptions(game,id).some(o=>o.recipe.id===r.id),r.name);
      assert(recipeEntries([r],game.placements,id)[0].complete,r.name);
    }
    assert.equal(combineAt(game,1,1,2,3),null);
    assert.equal(game.placements[0].type,r.id);
  }
}
console.log("Tower balance passed for all",atlasSets.length,"sets and",RECIPES.length,"crafted towers.");
