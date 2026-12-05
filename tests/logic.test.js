import test from "node:test";
import assert from "node:assert/strict";
import {
  SIZE, STOPS, MATERIALS, createGame, calculateRoute, placeElement,
  keepElement, combine, startCombat, stepCombat, keyOf, waveStats, beginNextWave, canDemolish, demolishTile, recipeGuide, bindableTowerIds,
} from "../src/logic.js";

test("map is 17x17 with five ordered seals", () => {
  assert.equal(SIZE,17);
  assert.equal(STOPS.length,7);
  const g=createGame(()=>0);
  const path=calculateRoute(g);
  assert.ok(path.length>35);
  let last=-1;
  for(const p of STOPS) {
    const i=path.findIndex((pt,k)=>k>last && pt.x===p.x && pt.z===p.z);
    assert.ok(i>last,"missing waypoint "+p.name);
    last=i;
  }
  assert.deepEqual(path[0],{x:0,z:8});
  assert.deepEqual(path.at(-1),{x:16,z:8});
});
test("unreachable placement is rejected without mutation", () => {
  const g=createGame(()=>0);
  for(const [x,z] of [[1,2],[2,1],[3,2]])g.walls.add(keyOf(x,z));
  assert.ok(calculateRoute(g),"route should still have one entrance");
  const before=g.placements.length;
  assert.match(placeElement(g,2,3,0),/blocks/);
  assert.equal(g.placements.length,before);
});
test("protected seals and occupied tiles cannot receive elements",()=>{
  const g=createGame(()=>0);
  assert.match(placeElement(g,2,2,0),/protected/);
  assert.equal(placeElement(g,6,1,0),null);
  assert.match(placeElement(g,6,1,1),/occupied/);
});
test("five placements become one keeper and four walls",()=>{
  const g=createGame(()=>0);
  for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,1,i),null);
  assert.equal(g.phase,"choose");
  assert.equal(keepElement(g,g.placements[2].id),null);
  assert.equal(g.phase,"ready");
  assert.equal(g.towers.length,1);
  assert.equal(g.walls.size,4);
  assert.ok(calculateRoute(g));
});
test("binding two elements makes a special tower and preserves walls",()=>{
  const g=createGame(()=>0);
  g.phase="ready";
  g.towers=[
    {id:100,type:"paper",x:5,z:5,...MATERIALS.paper},
    {id:101,type:"ink",x:5,z:6,...MATERIALS.ink},
  ];
  assert.equal(combine(g,100,101),null);
  assert.equal(g.towers.length,1);
  assert.equal(g.towers[0].name,"Quill Stand");
  assert.ok(g.walls.has("5,6"));
  assert.ok(calculateRoute(g));
});
test("combat spawns and advances ink creatures",()=>{
  const g=createGame(()=>0);
  g.phase="ready";
  assert.equal(startCombat(g),null);
  for(let i=0;i<35;i++)stepCombat(g,.08,()=>0);
  assert.ok(g.spawned>0);
  assert.ok(g.enemies.some(e=>e.progress>0));
});

test("prototype waves start fast and weak and scale gradually",()=>{
  const first=waveStats(1);
  assert.equal(first.count,3);
  assert.equal(first.hp,6);
  assert.equal(first.speed,5);
  assert.ok(first.hp<=MATERIALS.feather.damage);
  assert.equal(waveStats(5).count,5);
  assert.equal(waveStats(10).hp,24);
  const g=createGame(()=>0);
  g.phase="ready";
  startCombat(g);
  assert.equal(g.spawnTotal,first.count);
  stepCombat(g,.05);
  assert.equal(g.enemies[0].hp,first.hp);
  assert.equal(g.enemies[0].speed,first.speed);
});

test("older barriers and towers can be demolished and their tiles reused",()=>{
  const g=createGame(()=>0);
  for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,1,i),null);
  assert.equal(keepElement(g,g.placements[2].id),null);
  assert.ok(!canDemolish(g,8,1));
  assert.ok(!canDemolish(g,6,1));
  beginNextWave(g,()=>0);
  assert.ok(canDemolish(g,6,1));
  assert.ok(canDemolish(g,8,1));
  const old=g.route.length;
  g.selectedTowers=[g.towers[0].id];
  assert.equal(demolishTile(g,6,1),null);
  assert.equal(demolishTile(g,8,1),null);
  assert.equal(g.walls.size,3);
  assert.equal(g.towers.length,0);
  assert.equal(g.selectedTowers.length,0);
  assert.ok(g.route.length<=old);
  assert.equal(placeElement(g,6,1,0),null);
  assert.ok(!canDemolish(g,6,1));
  assert.ok(!canDemolish(g,2,2));
});
test("demolition is prohibited during combat",()=>{
  const g=createGame(()=>0);g.walls.add("6,1");
  beginNextWave(g,()=>0);
  assert.ok(canDemolish(g,6,1));
  g.phase="combat";
  assert.match(demolishTile(g,6,1),/Only older/);
  assert.ok(g.walls.has("6,1"));
});

test("contextual recipe guide highlights retained glass and missing ember",()=>{
  const g=createGame(()=>.76);
  g.hand=["glass","paper","paper","paper","paper"];
  g.towers=[{id:1,type:"glass",x:1,z:1}];
  const entries=recipeGuide(g,"glass");
  assert.equal(entries.length,1);
  assert.equal(entries[0].recipe.name,"Light Lens");
  assert.equal(entries[0].ingredients.find(i=>i.type==="glass").status,"owned");
  assert.equal(entries[0].ingredients.find(i=>i.type==="ember").status,"missing");
  assert.equal(entries[0].canBind,false);
});
test("unkept ingredients are candidates, not bindable defenders",()=>{
  const g=createGame(()=>0);
  g.hand=["glass","ember","paper","paper","paper"];
  const entry=recipeGuide(g,"glass")[0];
  assert.equal(entry.owned,0);
  assert.ok(entry.ingredients.every(i=>i.status==="candidate"));
  assert.equal(entry.available,false);
  g.towers=[{id:1,type:"glass",x:1,z:1},{id:2,type:"ember",x:2,z:1}];
  assert.equal(recipeGuide(g,"glass")[0].available,true);
  assert.equal(recipeGuide(g,"glass")[0].canBind,false);
  g.phase="ready";
  assert.equal(recipeGuide(g,"glass")[0].canBind,true);
});

test("bindable markers identify every eligible retained defender only in ready phase",()=>{
  const g=createGame(()=>0);
  g.towers=[{id:100,type:"glass",x:1,z:1},{id:101,type:"ember",x:2,z:1},{id:102,type:"glass",x:3,z:1},{id:103,type:"thread",x:4,z:1}];
  g.placements=[{id:104,type:"feather",x:5,z:1}];
  assert.equal(bindableTowerIds(g).size,0);
  g.phase="choose";assert.equal(bindableTowerIds(g).size,0);
  g.phase="ready";assert.deepEqual([...bindableTowerIds(g)].sort((a,b)=>a-b),[100,101,102]);
  g.phase="combat";assert.equal(bindableTowerIds(g).size,0);
});
test("bindable indicators disappear after crafting or demolishing the only partner",()=>{
  const g=createGame(()=>0);
  g.towers=[{id:100,type:"glass",x:1,z:1},{id:101,type:"ember",x:2,z:1}];
  beginNextWave(g,()=>0);g.phase="ready";
  assert.equal(bindableTowerIds(g).size,2);
  assert.equal(combine(g,100,101),null);
  assert.equal(bindableTowerIds(g).size,0);
  const h=createGame(()=>0);
  h.towers=[{id:100,type:"glass",x:1,z:1},{id:101,type:"ember",x:2,z:1}];
  beginNextWave(h,()=>0);h.phase="ready";
  assert.equal(demolishTile(h,2,1),null);
  assert.equal(bindableTowerIds(h).size,0);
});
