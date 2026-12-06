import test from "node:test";
import assert from "node:assert/strict";
import {ALL_BINDINGS,bindingPool,createGame,elementInfo,combine} from "../src/logic.js";
import {recipeEntries,visibleRecipes} from "../src/recipe-tracker.js";
const piece=(type,id)=>({...elementInfo(type),type,id,x:id%17,z:3,cooldown:0});
const find=(entries,id)=>entries.find(e=>e.recipe.id===id);
test("distinct exact-grade ingredients and result destination",()=>{
 const pool=[piece("paper",1),piece("paper-2",2)];
 assert.equal(find(recipeEntries(ALL_BINDINGS,pool),"paper-2").progress,1);
 const entry=find(recipeEntries(ALL_BINDINGS,[...pool,piece("paper",3)],3),"paper-2");
 assert.equal(entry.complete,true);assert.deepEqual(entry.pieces.map(p=>p.id),[3,1]);
});
test("temporary and retained pieces share the binding pool",()=>{
 const game=createGame(()=>0);game.phase="choose";game.towers=[piece("coal",1)];game.placements=[piece("sand",2),piece("water",3)];
 assert.equal(find(recipeEntries(ALL_BINDINGS,bindingPool(game)),"glass-prism").progress,3);
 game.placements.push(piece("coal",4));
 const entry=find(recipeEntries(ALL_BINDINGS,bindingPool(game),4),"glass-prism");
 assert.equal(entry.complete,true);assert.equal(entry.pieces[0].id,4);assert.equal(combine(game,...entry.pieces.map(p=>p.id)),null);
});
test("pinned zero-progress goals visible without irrelevant recipes",()=>{
 const entries=recipeEntries(ALL_BINDINGS,[]);
 assert.deepEqual(visibleRecipes(entries,new Set(["glass-prism"]),null).map(e=>e.recipe.id),["glass-prism"]);
 assert.equal(visibleRecipes(entries,new Set(),null).length,0);
});
