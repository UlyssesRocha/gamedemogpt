import test from "node:test";
import assert from "node:assert/strict";
import {SCROLL_ROOTS,availableBindings} from "../src/logic.js";
import {recipeEntries,selectedRecipeContext,recipesUsingTower} from "../src/recipe-tracker.js";
const retained={id:1,type:"coal",x:1,z:1},placed={id:2,type:"water",x:2,z:2};
test("tower context follows inspection, not the current binding pool",()=>{
 for(const phase of ["place","choose","ready","combat"]){
  const game={phase,towers:[retained],placements:[placed],inspectedTile:{x:1,z:1}};
  const context=selectedRecipeContext(game);assert.equal(context.tower,retained);assert.deepEqual(context.pool,[retained]);assert.equal(context.canBind,["place","ready"].includes(phase));
  game.inspectedTile={x:2,z:2};const fresh=selectedRecipeContext(game);assert.equal(fresh.tower,placed);assert.deepEqual(fresh.pool,[placed]);assert.equal(fresh.canBind,phase==="choose");
  game.inspectedTile=null;assert.equal(selectedRecipeContext(game),null);
 }
});
const combos=(a,n)=>n===0?[[]]:a.flatMap((v,i)=>combos(a.slice(i+1),n-1).map(r=>[v,...r]));
test("exact tower grade filter includes every compatible combination and no refinements",()=>{
 for(const roots of combos(SCROLL_ROOTS,5)){
  const recipes=availableBindings({scrollRoots:roots}),entries=recipeEntries(recipes,[]);
  for(const type of new Set(recipes.flatMap(r=>[r.id,...r.ingredients]))){
   assert.deepEqual(recipesUsingTower(entries,type).map(e=>e.recipe.id),recipes.filter(r=>!r.refinement&&r.ingredients.includes(type)).map(r=>r.id));
  }
 }
});
