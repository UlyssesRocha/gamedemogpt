import test from "node:test";
import assert from "node:assert/strict";
import {createGame,elementInfo,calculateRoute,placeElement,combine,bindingPool,bindingOptions,bindableTowerIds,recipeGuide,keepElement,keyOf} from "../src/logic.js";
function setup(types,hand){
 const g=createGame(()=>0,["coal","sand","water","paper","feather"]);
 g.towers=types.map((type,i)=>({...elementInfo(type),type,id:100+i,x:6+i,z:1,cooldown:0}));
 g.olderTiles=new Set(g.towers.map(t=>keyOf(t.x,t.z)));g.route=calculateRoute(g);g.hand=hand;return g;
}
test("first draw immediately completes mixed recipe; five draws still required",()=>{
 const g=setup(["coal","sand"],["water","paper","paper","feather","sand"]);
 assert.equal(placeElement(g,6,3,0),null);
 const id=g.placements[0].id,route=JSON.stringify(g.route);
 assert.ok(bindingOptions(g,id).some(o=>o.recipe.id==="glass-prism"));
 assert.equal(recipeGuide(g,"water").find(e=>e.recipe.id==="glass-prism").canBind,true);
 assert.ok(bindableTowerIds(g).has(100));assert.equal(combine(g,100,101,id),null);
 assert.equal(g.phase,"place");assert.equal(g.used.length,1);assert.equal(g.towers.length,0);
 assert.equal(g.placements[0].type,"glass-prism");assert.equal(g.placements[0].x,6);assert.equal(g.placements[0].z,1);assert.equal(g.placements[0].mixedKeeper,true);
 assert.equal(JSON.stringify(g.route),route);assert.equal(g.walls.size,2);
 const keeper=g.placements[0].id;assert.ok(keepElement(g,keeper));
 for(let i=1;i<5;i++)assert.equal(placeElement(g,6+i,3,i),null);
 assert.equal(g.phase,"choose");assert.equal(keepElement(g,keeper),null);assert.equal(g.towers[0].type,"glass-prism");assert.equal(g.towers[0].mixedKeeper,undefined);
 assert.equal(g.walls.size,6);assert.equal(g.placements.length,0);
});
test("early same-element refinement never reduces required placement count",()=>{
 const g=setup([],["paper","paper","paper","feather","sand"]);
 assert.equal(placeElement(g,6,3,0),null);assert.equal(placeElement(g,7,3,1),null);
 assert.equal(combine(g,...g.placements.map(t=>t.id)),null);
 for(let i=2;i<5;i++)assert.equal(placeElement(g,6+i,3,i),null);
 assert.equal(g.used.length,5);assert.equal(g.phase,"choose");assert.equal(g.placements.length,4);
});
test("all-retained binding during keeper selection stays permanent",()=>{
 const g=setup(["coal","sand","water"],["paper","paper","paper","feather","sand"]);
 for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,3,i),null);
 assert.equal(combine(g,100,101,102),null);assert.equal(g.towers[0].type,"glass-prism");assert.equal(g.placements.length,5);
 assert.equal(keepElement(g,g.placements[0].id),null);assert.equal(g.towers.length,2);
});
test("no binding during combat or with an unavailable scroll",()=>{
 const g=setup(["coal","sand"],["water","paper","paper","feather","sand"]);
 assert.equal(placeElement(g,6,3,0),null);const id=g.placements[0].id;
 g.phase="combat";assert.equal(bindingPool(g).length,0);assert.ok(combine(g,100,101,id));
 g.phase="place";g.scrollRoots=["coal","water","paper","feather","wax"];
 assert.equal(bindingOptions(g,id).length,0);assert.ok(combine(g,100,101,id));
});
