import test from "node:test";
import assert from "node:assert/strict";
import {createGame,elementInfo,calculateRoute,occupiedCells,keyOf,combine,combineAt,bindingDestinations,moveBindingResult,keepElement,startCombat,placeElement} from "../src/logic.js";
function setup(types,temporary=false){
 const g=createGame(()=>0,["coal","sand","water","paper","feather"]);
 g.nextId=200;g.phase="choose";
 const items=types.map((type,i)=>({...elementInfo(type),type,id:100+i,x:6+i,z:1,cooldown:0}));
 g.towers=temporary?items.slice(0,-1):items;g.placements=temporary?items.slice(-1):[];
 g.olderTiles=new Set(g.towers.map(t=>keyOf(t.x,t.z)));g.route=calculateRoute(g);return g;
}
for(const types of [["feather","feather"],["coal","sand","water"]]){
 for(let i=0;i<types.length;i++)test("choose any source tile "+types.join("+")+" "+i,()=>{
  const g=setup(types);const ids=g.towers.map(t=>t.id),route=JSON.stringify(g.route),cells=[...occupiedCells(g)].sort();
  assert.equal(combineAt(g,ids[i],...ids),null);const result=g.towers[0];assert.equal(result.x,6+i);
  assert.equal(bindingDestinations(g,result.id).length,types.length-1);
  const stats=[result.id,result.type,result.damage,result.cooldown];
  for(let j=0;j<types.length;j++){if(result.x===6+j)continue;assert.equal(moveBindingResult(g,result.id,6+j,1),null);assert.equal(result.x,6+j);assert.deepEqual([result.id,result.type,result.damage,result.cooldown],stats);assert.deepEqual([...occupiedCells(g)].sort(),cells);assert.equal(JSON.stringify(g.route),route);}
  if(result.x!==6+i)assert.equal(moveBindingResult(g,result.id,6+i,1),null);
  assert.equal(result.x,6+i);assert.ok(moveBindingResult(g,result.id,12,12));assert.equal(g.walls.size,types.length-1);
 });
}
test("mixed result stays a keeper candidate at any source position",()=>{
 const g=setup(["coal","sand","water"],true);assert.equal(combineAt(g,102,100,101,102),null);const result=g.placements[0];
 assert.equal(result.x,8);assert.equal(result.mixedKeeper,true);assert.equal(moveBindingResult(g,result.id,6,1),null);
 assert.equal(g.selectedPlaced,result.id);assert.equal(g.towers.length,0);assert.equal(keepElement(g,result.id),null);assert.equal(g.towers[0].x,6);
 assert.equal(startCombat(g,()=>0),null);assert.ok(moveBindingResult(g,result.id,8,1));assert.equal(bindingDestinations(g,result.id).length,0);
});
test("unrelated destination rejected without consuming pieces or IDs; next chapter locks old sites",()=>{
 const g=setup(["feather","feather"]);const before=g.nextId;
 assert.ok(combineAt(g,999,100,101));assert.equal(g.towers.length,2);assert.equal(g.nextId,before);
 assert.equal(combine(g,100,101),null);const result=g.towers[0];g.wave++;
 assert.ok(moveBindingResult(g,result.id,7,1));assert.equal(result.x,6);
});
test("no mid-combat repositioning in Race",()=>{
 const g=setup(["feather","feather"]);g.race=true;g.activeWaves=[{}];assert.equal(combine(g,100,101),null);
 assert.ok(moveBindingResult(g,g.towers[0].id,7,1));g.activeWaves=[];assert.equal(moveBindingResult(g,g.towers[0].id,7,1),null);
});
