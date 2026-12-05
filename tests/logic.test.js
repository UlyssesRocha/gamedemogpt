import test from "node:test";
import assert from "node:assert/strict";
import {
  SIZE, STOPS, MATERIALS, createGame, calculateRoute, placeElement,
  keepElement, combine, startCombat, stepCombat, keyOf, waveStats, beginNextWave, canDemolish, demolishTile, recipeGuide, bindableTowerIds, bindingPool, bindingMarkerIds, bindingOptions,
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

test("all five temporary placements can bind before choosing a keeper",()=>{
  const g=createGame(()=>0);
  g.hand=["glass","ember","paper","wax","thread"];
  for(let i=0;i<5;i++){
    assert.equal(placeElement(g,6+i,1,i),null);
    if(i<4)assert.equal(bindableTowerIds(g).size,0);
  }
  assert.equal(g.phase,"choose");
  const [glass,ember,paper,wax,thread]=g.placements;
  assert.equal(bindableTowerIds(g).size,5);
  assert.equal(recipeGuide(g,"glass")[0].canBind,true);
  const route=JSON.stringify(g.route);
  assert.equal(combine(g,glass.id,ember.id),null);
  const upgraded=g.placements.find(t=>t.type==="light-lens");
  assert.ok(upgraded.crafted);
  assert.equal(upgraded.damage,32);
  assert.equal(g.placements.length,4);
  assert.equal(g.towers.length,0);
  assert.equal(g.used.length,5);
  assert.equal(g.phase,"choose");
  assert.ok(g.walls.has(keyOf(ember.x,ember.z)));
  assert.equal(JSON.stringify(g.route),route);
  assert.ok(!bindableTowerIds(g).has(upgraded.id));
  assert.equal(g.selectedPlaced,upgraded.id);
  assert.equal(combine(g,paper.id,wax.id),null);
  assert.equal(g.placements.length,3);
  assert.equal(keepElement(g,upgraded.id),null);
  assert.equal(g.phase,"ready");
  assert.equal(g.towers.length,1);
  assert.equal(g.towers[0].name,"Light Lens");
  assert.equal(g.towers[0].damage,32);
  assert.equal(g.walls.size,4);
  assert.equal(JSON.stringify(g.route),route);
  assert.equal(startCombat(g),null);
});
test("temporary and retained binding pools cannot mix",()=>{
  const g=createGame(()=>0);
  g.towers=[{id:900,type:"ember",x:1,z:1},{id:901,type:"glass",x:2,z:1}];
  g.hand=["glass","glass","glass","glass","glass"];
  for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,1,i),null);
  const id=g.placements[0].id;
  assert.equal(bindingPool(g),g.placements);
  assert.equal(bindableTowerIds(g).size,0);
  assert.equal(recipeGuide(g,"glass")[0].canBind,false);
  assert.match(combine(g,id,900),/temporary/);
  assert.match(combine(g,900,901),/temporary/);
  assert.equal(g.towers.length,2);
  assert.equal(g.placements.length,5);
  assert.equal(keepElement(g,id),null);
  assert.equal(bindingPool(g),g.towers);
  assert.equal(bindableTowerIds(g).size,3);
});

test("only compatible pieces animate; selecting a piece narrows the markers to its partners",()=>{
  const g=createGame(()=>0);
  g.hand=["glass","ember","ink","wax","glass"];
  for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,1,i),null);
  const [glass,ember,ink,wax,glass2]=g.placements;
  const sorted=()=>[...bindingMarkerIds(g)].sort((a,b)=>a-b);
  const ids=(...pieces)=>pieces.map(t=>t.id).sort((a,b)=>a-b);
  assert.deepEqual(sorted(),ids(glass,ember,ink,wax,glass2));
  g.selectedTowers=[glass.id];
  assert.deepEqual(sorted(),ids(glass,ember));
  g.selectedTowers=[ember.id];
  assert.deepEqual(sorted(),ids(glass,ember,glass2));
  g.selectedTowers=[ember.id,glass2.id];
  assert.deepEqual(sorted(),ids(ember,glass2));
  g.selectedTowers=[ember.id,ink.id];
  assert.equal(bindingMarkerIds(g).size,0);
  g.selectedTowers=[];
  assert.equal(bindingMarkerIds(g).size,5);
});
test("isolated temporary pieces and older partners cannot generate markers",()=>{
  const g=createGame(()=>0);
  g.towers=[{id:900,type:"feather",x:1,z:1}];
  g.hand=["glass","ember","thread","thread","thread"];
  for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,1,i),null);
  const [glass,ember,thread]=g.placements;
  assert.deepEqual([...bindingMarkerIds(g)].sort((a,b)=>a-b),[glass.id,ember.id]);
  g.selectedTowers=[thread.id];
  assert.equal(bindingMarkerIds(g).size,0);
  g.selectedTowers=[glass.id,ember.id];
  assert.equal(combine(g,glass.id,ember.id),null);
  assert.equal(bindingMarkerIds(g).size,0);
  g.selectedTowers=[];
  assert.equal(bindingMarkerIds(g).size,0);
});

test("single selected piece exposes exact legal binding choices",()=>{
  const g=createGame(()=>0);
  g.towers=[{id:900,type:"ember",x:1,z:1}];
  g.hand=["glass","ember","ember","thread","thread"];
  for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,1,i),null);
  const [glass,ember,ember2,thread]=g.placements;
  const options=bindingOptions(g,glass.id);
  assert.deepEqual(options.map(o=>o.partner.id),[ember.id,ember2.id]);
  assert.ok(options.every(o=>o.recipe.name==="Light Lens"));
  assert.equal(bindingOptions(g,thread.id).length,0);
  assert.equal(bindingOptions(g,900).length,0);
  assert.equal(combine(g,glass.id,ember.id),null);
  assert.equal(bindingOptions(g,glass.id).length,0);
  assert.equal(bindingOptions(g,g.selectedPlaced).length,0);
});
