import test from "node:test";
import assert from "node:assert/strict";
import { SCROLL_ROOTS, validScrolls, createGame, drawMaterial, MATERIALS, availableBindings, recipeRoots, materialOdds } from "../src/logic.js";
const combinations=(items,n)=>n===0?[[]]:items.flatMap((r,i)=>combinations(items.slice(i+1),n-1).map(rest=>[r,...rest]));
test("all 252 drafts restrict every grade and recursively filter recipes",()=>{
 const drafts=combinations(SCROLL_ROOTS,5);assert.equal(drafts.length,252);
 for(const roots of drafts){
  assert.ok(validScrolls(roots));
  const game=createGame(()=>.42,roots);
  assert.deepEqual(game.scrollRoots,roots);
  assert.ok(game.hand.every(t=>roots.includes(MATERIALS[t].root)));
  for(const wave of [1,5,10,20,30,40])for(let i=0;i<100;i++){
   let j=0;const rng=()=>j++===0?i/100:((i*37)%100)/100;
   assert.ok(roots.includes(MATERIALS[drawMaterial(wave,rng,roots)].root));
  }
  assert.ok(materialOdds(40,roots).every(t=>t.types.length===5));
  assert.ok(availableBindings(game).every(r=>recipeRoots(r.id).every(root=>roots.includes(root))));
 }
});
test("selection is mandatory in setup and invalid choices are rejected",()=>{
 const game=createGame(()=>.5,null);assert.equal(game.phase,"select");assert.deepEqual(game.hand,[]);
 assert.throws(()=>createGame(()=>.5,SCROLL_ROOTS.slice(0,4)));
 assert.throws(()=>createGame(()=>.5,Array(5).fill("paper")));
 assert.throws(()=>createGame(()=>.5,["paper","poison","wax","thread","unknown"]));
});

// Balance is a gameplay invariant, not just a filter invariant.
test("every five-scroll draft has hybrid choices throughout all four stages",()=>{
 const drafts=combinations(SCROLL_ROOTS,5);assert.equal(drafts.length,252);
 for(const roots of drafts){
  const recipes=availableBindings({scrollRoots:roots}).filter(r=>!r.refinement);
  const label=roots.join(", ");
  for(const [stage,min] of [[1,3],[2,3],[3,2],[4,2]])assert.ok(recipes.filter(r=>r.stage===stage).length>=min,label+" stage "+stage);
  const starters=recipes.filter(r=>r.stage===1&&r.ingredients.every(t=>MATERIALS[t]?.grade===1));
  assert.ok(starters.length>=2,label+" grade-I choices");
  for(const root of roots)assert.ok(starters.some(r=>recipeRoots(r.id).includes(root)),label+" unused "+root);
 }
});
test("each tower fits five scrolls and its damage matches its ingredients",()=>{
 const recipes=availableBindings({scrollRoots:SCROLL_ROOTS}).filter(r=>!r.refinement);
 for(const r of recipes){const roots=recipeRoots(r.id);assert.ok(roots.length>=2&&roots.length<=5,r.name);assert.deepEqual(new Set(roots),new Set(r.damageRoots),r.name);if(["gold","copper"].includes(r.root))assert.ok(roots.includes(r.root),r.name);}
});
