import test from "node:test";
import assert from "node:assert/strict";
import {RECIPES,ALL_BINDINGS,SCROLL_ROOTS,availableBindings,recipeRoots} from "../src/logic.js";
import {recipeEntries,craftingSuggestions,upgradePath,nextUpgrades} from "../src/recipe-tracker.js";
const combos=(a,n)=>n===0?[[]]:a.flatMap((v,i)=>combos(a.slice(i+1),n-1).map(r=>[v,...r]));
test("suggestions include only available crafted towers, even if a refinement is ready",()=>{
 for(const roots of combos(SCROLL_ROOTS,5)){
  const available=availableBindings({scrollRoots:roots}),pool=[{id:1,type:roots[0]},{id:2,type:roots[0]}];
  const shown=craftingSuggestions(recipeEntries(available,pool),new Set(),null);
  assert.equal(shown.length,Math.min(3,available.filter(r=>!r.refinement).length));
  assert.ok(shown.every(e=>!e.recipe.refinement&&recipeRoots(e.recipe.id).every(r=>roots.includes(r))));
 }
});
test("paths include every crafted prerequisite before its consumer and exclude basic refinements",()=>{
 for(const recipe of RECIPES){
  const path=upgradePath(ALL_BINDINGS,recipe.id),ids=path.map(r=>r.id);
  assert.equal(ids.at(-1),recipe.id);assert.equal(new Set(ids).size,ids.length);
  for(const [i,r] of path.entries())for(const ingredient of r.ingredients)if(RECIPES.some(x=>x.id===ingredient))assert.ok(ids.indexOf(ingredient)>=0&&ids.indexOf(ingredient)<i);
  assert.ok(path.every(r=>!r.refinement));
  assert.deepEqual(nextUpgrades(ALL_BINDINGS,recipe.id),RECIPES.filter(r=>r.ingredients.includes(recipe.id)));
 }
});
