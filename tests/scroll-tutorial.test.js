import test from "node:test";
import assert from "node:assert/strict";
import {SCROLL_ROOTS,starterBindings,availableBindings,recipeRoots,MATERIALS} from "../src/logic.js";
import {recipeEntries,guidedRecipes,craftingLesson} from "../src/recipe-tracker.js";
import {towerIdentity} from "../src/tower-identity.js";
const combos=(a,n)=>n===0?[[]]:a.flatMap((v,i)=>combos(a.slice(i+1),n-1).map(r=>[v,...r]));
test("all 56 loadouts get three compatible grade-one starter examples",()=>{
 for(const roots of combos(SCROLL_ROOTS,5)){
  const game={scrollRoots:roots},starters=starterBindings(game),entries=recipeEntries(availableBindings(game),[]);
  assert.equal(starters.length,3);assert.ok(starters.some(r=>r.refinement));
  for(const r of starters){assert.ok(recipeRoots(r.id).every(x=>roots.includes(x)));assert.ok(r.ingredients.every(t=>MATERIALS[t]?.grade===1));}
  assert.deepEqual(guidedRecipes(entries,new Set(),null,starters).map(e=>e.recipe.id),starters.map(r=>r.id));
  const r=starters[0],pool=r.ingredients.map((type,id)=>({type,id}));
  assert.equal(guidedRecipes(recipeEntries(availableBindings(game),pool),new Set(),null,starters)[0].complete,true);
 }
});
test("scroll selection icons omit grade markers, tower icons retain them",()=>{
 for(const r of SCROLL_ROOTS){
  const normal=towerIdentity(r,MATERIALS[r]).svg,element=towerIdentity(r,MATERIALS[r],{elementOnly:true}).svg;
  assert.ok(normal.includes("<text"));assert.ok(normal.includes('y="36"'));assert.ok(!element.includes("<text"));assert.ok(!element.includes('y="36"'));
 }
});
test("crafting lesson adapts to progress",()=>{
 assert.match(craftingLesson("place",3,false),/2 more/);
 assert.match(craftingLesson("choose",5,true),/Recipe ready/);
 assert.match(craftingLesson("choose",5,false),/Keep one/);
});
