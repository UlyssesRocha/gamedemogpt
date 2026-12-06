import test from "node:test";
import assert from "node:assert/strict";
import {
  SIZE, STOPS, MATERIALS, createGame, calculateRoute, placeElement,
  keepElement, combine, startCombat, stepCombat, keyOf, waveStats, normalWaveStats, isBossWave, BOSS_TYPE, beginNextWave, canDemolish, demolishTile, recipeGuide, bindableTowerIds, bindingPool, bindingMarkerIds, bindingOptions, RECIPES, elementInfo, routePassCounts, findRecipe, MOB_TYPES, mobTypeFor, rangeCells, inAttackRange, confirmKeeper, bindingMarkerGroups, portalArea, portalCells, protectedTile, checkpointIndices, checkpointStates, MATERIAL_TIERS, materialOdds, materialTier, drawMaterial, mobOdds, mobStats, upcomingWave, summarizeWave, planWave,
} from "../src/logic.js";

test("map is 17x17 with five ordered seals", () => {
  assert.equal(SIZE,17);
  assert.equal(STOPS.length,7);
  const g=createGame(()=>0);
  const path=calculateRoute(g);
  assert.ok(path.length>35);
  let last=-1;
  for(const p of STOPS.slice(1,-1)) {
    const i=path.findIndex((pt,k)=>k>last && pt.x===p.x && pt.z===p.z);
    assert.ok(i>last,"missing waypoint "+p.name);
    last=i;
  }
  assert.equal(portalArea(path[0].x,path[0].z),"Start");
  assert.equal(portalArea(path.at(-1).x,path.at(-1).z),"Exit");
});
test("unreachable placement is rejected without mutation", () => {
  const g=createGame(()=>0);
  for(const [x,z] of [[1,8],[2,7],[3,8]])g.walls.add(keyOf(x,z));
  assert.ok(calculateRoute(g),"route should still have one entrance");
  const before=g.placements.length;
  assert.match(placeElement(g,2,9,0),/blocks/);
  assert.equal(g.placements.length,before);
});
test("protected seals and occupied tiles cannot receive elements",()=>{
  const g=createGame(()=>0);
  assert.match(placeElement(g,0,0,0),/protected/);
  assert.match(placeElement(g,16,16,0),/protected/);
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

test("normal wave baseline scales health and count while keeping speed bounded",()=>{
  const first=waveStats(1);
  assert.equal(first.count,8);
  assert.equal(first.hp,16);
  assert.equal(first.speed,5);
  assert.ok(first.hp>MATERIALS.paper.damage);
  assert.equal(normalWaveStats(5).count,12);
  assert.equal(normalWaveStats(5).hp,48);
  assert.equal(normalWaveStats(10).hp,125);
  assert.equal(normalWaveStats(9).count,16);
  assert.equal(normalWaveStats(10).count,16);
  assert.deepEqual(Array.from({length:10},(_,i)=>normalWaveStats(i+1).count),[8,9,10,11,12,13,14,15,16,16]);
  assert.equal(waveStats(5).count,1);
  assert.equal(waveStats(10).count,2);
  assert.equal(waveStats(11).count,16);
  assert.equal(normalWaveStats(16).count,16);
  assert.equal(normalWaveStats(20).hp,424);
  assert.equal(normalWaveStats(100).count,16);
  assert.equal(normalWaveStats(100).speed,6.8);
  assert.equal(normalWaveStats(100).spawnInterval,.42);
  for(let w=2;w<=100;w++){
    assert.ok(normalWaveStats(w).hp>normalWaveStats(w-1).hp);
    assert.ok(normalWaveStats(w).count>=normalWaveStats(w-1).count);
    assert.ok(normalWaveStats(w).spawnInterval<=normalWaveStats(w-1).spawnInterval);
  }
  const g=createGame(()=>0);
  g.phase="ready";
  startCombat(g);
  assert.equal(g.spawnTotal,first.count);
  stepCombat(g,.05,()=>0);
  assert.equal(g.enemies[0].hp,first.hp);
  assert.equal(g.enemies[0].speed,mobStats(1,MOB_TYPES[0]).speed);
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
  assert.ok(!canDemolish(g,0,0));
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
  const entries=recipeGuide(g,"glass").filter(e=>e.recipe.name==="Light Lens");
  assert.equal(entries.length,1);
  assert.equal(entries[0].recipe.name,"Light Lens");
  assert.equal(entries[0].ingredients.find(i=>i.type==="glass").status,"owned");
  assert.equal(entries[0].ingredients.find(i=>i.type==="ember").status,"missing");
  assert.equal(entries[0].canBind,false);
});
test("unrevealed draws stay secret and placed ingredients become candidates",()=>{
  const g=createGame(()=>0);
  g.hand=["glass","ember","paper","paper","paper"];
  const entry=recipeGuide(g,"glass").find(e=>e.recipe.name==="Light Lens");
  assert.equal(entry.owned,0);
  assert.ok(entry.ingredients.every(i=>i.status==="missing"&&i.drawn===0));
  assert.equal(placeElement(g,6,1,0),null);
  const revealed=recipeGuide(g,"glass").find(e=>e.recipe.name==="Light Lens");
  assert.equal(revealed.ingredients.find(i=>i.type==="glass").status,"candidate");
  assert.equal(revealed.ingredients.find(i=>i.type==="ember").status,"missing");
  assert.equal(entry.available,false);
  g.towers=[{id:1,type:"glass",x:1,z:1},{id:2,type:"ember",x:2,z:1}];
  assert.equal(recipeGuide(g,"glass").find(e=>e.recipe.name==="Light Lens").available,true);
  assert.equal(recipeGuide(g,"glass").find(e=>e.recipe.name==="Light Lens").canBind,true);
  g.phase="ready";
  assert.equal(recipeGuide(g,"glass").find(e=>e.recipe.name==="Light Lens").canBind,true);
});

test("bindable markers identify every eligible retained defender only in ready phase",()=>{
  const g=createGame(()=>0);
  g.towers=[{id:100,type:"glass",x:1,z:1},{id:101,type:"ember",x:2,z:1},{id:102,type:"glass",x:3,z:1},{id:103,type:"wax",x:4,z:1}];
  g.placements=[{id:104,type:"feather",x:5,z:1}];
  assert.equal(bindableTowerIds(g).size,3);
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
  assert.equal(recipeGuide(g,"glass").find(e=>e.recipe.name==="Light Lens").canBind,true);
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
  assert.ok(bindableTowerIds(g).has(upgraded.id)); // Light Lens + Paper now upgrades further.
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
  assert.equal(recipeGuide(g,"glass").find(e=>e.recipe.name==="Light Lens").canBind,false);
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
  assert.deepEqual(sorted(),ids(glass,ember,ink));
  g.selectedTowers=[ember.id];
  assert.deepEqual(sorted(),ids(glass,ember,ink,glass2));
  g.selectedTowers=[ember.id,glass2.id];
  assert.deepEqual(sorted(),ids(ember,glass2));
  g.selectedTowers=[ember.id,wax.id];
  assert.equal(bindingMarkerIds(g).size,0);
  g.selectedTowers=[];
  assert.equal(bindingMarkerIds(g).size,5);
});
test("isolated temporary pieces and older partners cannot generate markers",()=>{
  const g=createGame(()=>0);
  g.towers=[{id:900,type:"paper",x:1,z:1}];
  g.hand=["glass","ember","wax","wax","wax"];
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
  g.hand=["glass","ember","ember","wax","wax"];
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

test("route heat counts actual repeated cells without duplicating waypoint joins",()=>{
  const g=createGame(()=>0),counts=routePassCounts(g.route);
  assert.equal([...counts.values()].reduce((n,v)=>n+v,0),g.route.length);
  assert.ok([...counts.values()].some(n=>n>1));
  for(const p of STOPS.slice(1,-1))assert.equal(counts.get(keyOf(p.x,p.z)),1);
  for(const p of [g.route[0],g.route.at(-1)])assert.equal(counts.get(keyOf(p.x,p.z)),1);
  const synthetic=routePassCounts([{x:1,z:1},{x:2,z:1},{x:1,z:1},{x:1,z:2},{x:1,z:1}]);
  assert.equal(synthetic.get("1,1"),3);
  assert.equal(synthetic.get("2,1"),1);
  assert.equal(routePassCounts(null).size,0);
});
test("all 47 recipes form an acyclic reachable graph with unique unordered pairs",()=>{
  assert.equal(RECIPES.length,47);
  assert.deepEqual([1,2,3,4].map(n=>RECIPES.filter(r=>r.stage===n).length),[13,13,13,8]);
  const known=new Set(Object.keys(MATERIALS)), pairs=new Set();
  for(const stage of [1,2,3,4]){
    const recipes=RECIPES.filter(r=>r.stage===stage);
    for(const r of recipes){
      assert.ok(known.has(r.a)&&known.has(r.b),r.name+" ingredients reachable");
      const pair=[r.a,r.b].sort().join("+");
      assert.ok(!pairs.has(pair));pairs.add(pair);
      assert.equal(findRecipe(r.b,r.a).id,r.id);
      assert.equal(elementInfo(r.id).name,r.name);
    }
    recipes.forEach(r=>known.add(r.id));
  }
});
test("three sequential temporary upgrades can yield a third-stage tower from five draws",()=>{
  const g=createGame(()=>0);
  g.hand=["paper","feather","compass","feather","wax"];
  for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,1,i),null);
  const [paper,feather,compass,feather2]=g.placements;
  const route=JSON.stringify(g.route);
  assert.equal(combine(g,paper.id,feather.id),null);
  const crane=g.placements.find(t=>t.type==="crane-fold");
  assert.equal(crane.stage,1);
  assert.ok(bindingOptions(g,crane.id).some(o=>o.partner.id===compass.id&&o.recipe.name==="Whisper Crane"));
  assert.equal(combine(g,crane.id,compass.id),null);
  const whisper=g.placements.find(t=>t.type==="whisper-crane");
  assert.equal(whisper.stage,2);
  assert.equal(combine(g,whisper.id,feather2.id),null);
  const guardian=g.placements.find(t=>t.type==="thousand-wing-guardian");
  assert.equal(guardian.stage,3);
  assert.equal(keepElement(g,guardian.id),null);
  assert.equal(g.towers.length,1);
  assert.equal(g.towers[0].stage,3);
  assert.equal(g.walls.size,4);
  assert.equal(JSON.stringify(g.route),route);
});
test("retained stage-three towers can bind into a legendary construct",()=>{
  const g=createGame(()=>0);
  g.phase="ready";
  g.towers=[{id:101,type:"calligraphy-cannon",x:6,z:1},{id:102,type:"dawn-archive",x:7,z:1}];
  g.route=calculateRoute(g);
  const route=JSON.stringify(g.route);
  assert.equal(bindingOptions(g,101)[0].recipe.name,"Eternal Codex");
  assert.equal(combine(g,101,102),null);
  assert.equal(g.towers[0].stage,4);
  assert.equal(g.towers[0].name,"Eternal Codex");
  assert.ok(g.walls.has("7,1"));
  assert.equal(JSON.stringify(g.route),route);
});

test("mob categories use weighted odds and real stat modifiers",()=>{
  assert.equal(MOB_TYPES.length,12);
  assert.deepEqual(mobOdds(1).map(t=>t.chance),[100,0,0,0,0,0,0,0,0,0,0,0]);
  assert.deepEqual(mobOdds(20).map(t=>t.chance),[100]);
  assert.deepEqual(mobOdds(21).map(t=>t.id),MOB_TYPES.map(t=>t.id));
  assert.equal(mobTypeFor(1,()=>0).id,"blot");
  assert.equal(mobTypeFor(1,()=>.99).id,"blot");
  assert.equal(mobTypeFor(2,()=>.99).id,"crawler");
  assert.equal(mobTypeFor(21,()=>.99).id,"bloom");
  assert.equal(mobTypeFor(21,()=>.99).tier,2);
  assert.equal(mobTypeFor(36,()=>.99).tier,3);
  assert.equal(mobTypeFor(51,()=>.99).tier,4);
  for(const wave of [1,5,10,20,30,80]){
    assert.ok(Math.abs(mobOdds(wave).reduce((s,t)=>s+t.chance,0)-100)<1e-8);
    const g=createGame(()=>.99);g.wave=wave;g.phase="ready";startCombat(g,()=>.99);
    stepCombat(g,.05,()=>0);
    const type=g.wavePlans[0].roster[0],stats=mobStats(wave,type);
    assert.equal(g.enemies[0].variant,type.id);
    assert.equal(g.enemies[0].maxHp,stats.hp);
    assert.equal(g.enemies[0].speed,stats.speed);
    assert.equal(g.enemies[0].category,type.category);
  }
  assert.ok(mobStats(10,MOB_TYPES[4]).hp>mobStats(10,MOB_TYPES[0]).hp);
  assert.ok(mobStats(10,MOB_TYPES[2]).speed>mobStats(10,MOB_TYPES[0]).speed);
});

test("shot events expose tower identity and exact targets without changing damage",()=>{
  const g=createGame(()=>0);g.phase="ready";startCombat(g);
  const [first,second]=g.route;
  g.towers=[{...MATERIALS.compass,id:900,type:"compass",x:second.x+1,z:second.z,cooldown:0}];
  g.spawned=g.spawnTotal;
  g.enemies=[{id:901,...first,progress:0,hp:100,maxHp:100,speed:0,slow:0,dot:0},{id:902,...second,progress:1,hp:100,maxHp:100,speed:0,slow:0,dot:0}];
  stepCombat(g,.05);
  const shot=g.shots[0];
  assert.equal(shot.towerId,900);assert.equal(shot.towerType,"compass");assert.equal(shot.effect,"chain");
  assert.equal(shot.targetId,902);assert.equal(shot.secondary.targetId,901);
  assert.equal(g.enemies.find(e=>e.id===902).hp,100-MATERIALS.compass.damage);
  assert.equal(g.enemies.find(e=>e.id===901).hp,100-Math.round(MATERIALS.compass.damage*.58));
});

test("range coverage shares combat distance and is clipped to board",()=>{
  const tower={x:0,z:0,range:3.1};
  const cells=rangeCells(tower),keys=new Set(cells.map(p=>keyOf(p.x,p.z)));
  for(let x=0;x<SIZE;x++)for(let z=0;z<SIZE;z++)assert.equal(keys.has(keyOf(x,z)),(x!==0||z!==0)&&inAttackRange(tower,x,z));
  assert.ok(keys.has("3,0"));assert.ok(!keys.has("3,1"));
});
test("keeper confirmation immediately starts the wave",()=>{
  const g=createGame(()=>0);
  for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,1,i),null);
  assert.equal(confirmKeeper(g,g.placements[0].id),null);
  assert.equal(g.phase,"combat");assert.equal(g.towers.length,1);assert.equal(g.walls.size,4);
  assert.equal(bindingMarkerGroups(g).size,0);
});
test("retained binding is possible before fifth placement, never mixed with new pieces",()=>{
  const g=createGame(()=>0);g.towers=[{id:900,type:"glass",x:1,z:1},{id:901,type:"ember",x:2,z:1}];
  assert.equal(g.phase,"place");
  assert.equal(bindingOptions(g,900).length,1);
  assert.equal(combine(g,900,901),null);assert.equal(g.phase,"place");assert.equal(g.towers[0].type,"light-lens");
  assert.equal(g.used.length,0);
});
test("binding groups identify compatible pairs, multi-partner pieces and selected pair",()=>{
  const g=createGame(()=>0);g.hand=["glass","ember","thread","thread","wax"];
  for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,1,i),null);
  const [glass,ember,thread,thread2,wax]=g.placements;
  let hints=bindingMarkerGroups(g);
  assert.ok(hints.get(glass.id).multi);
  assert.ok(hints.get(glass.id).codes.some(c=>hints.get(ember.id).codes.includes(c)));
  assert.ok(hints.get(wax.id).multi);
  g.selectedTowers=[glass.id,ember.id];hints=bindingMarkerGroups(g);
  assert.equal(hints.size,2);assert.equal(hints.get(glass.id).multi,false);
  assert.equal(hints.get(glass.id).color,hints.get(ember.id).color);
  assert.deepEqual(hints.get(glass.id).codes,hints.get(ember.id).codes);
});

test("chapter seals activate in route order and the next unreached seal pulses",()=>{
  const g=createGame(()=>0),indices=checkpointIndices(g.route);
  assert.equal(indices.length,7);
  assert.equal(indices[0],0);
  assert.equal(indices.at(-1),g.route.length-1);
  assert.ok(indices.every((v,i)=>i===0||v>indices[i-1]));
  assert.ok(checkpointStates(g).every(s=>s==="dormant"));
  g.phase="ready";startCombat(g);
  assert.deepEqual(checkpointStates(g),["dormant","focus","dormant","dormant","dormant","dormant","dormant"]);
  g.waveFrontier=indices[1];
  assert.deepEqual(checkpointStates(g),["reached","reached","focus","dormant","dormant","dormant","dormant"]);
  g.waveFrontier=indices[5];
  assert.equal(checkpointStates(g)[6],"focus");
  g.waveFrontier=indices[6];
  assert.ok(checkpointStates(g).every(s=>s==="reached"));
  beginNextWave(g,()=>0);
  assert.equal(g.waveFrontier,-1);
  assert.ok(checkpointStates(g).every(s=>s==="dormant"));
});
test("checkpoint progress survives death of leading mob without changing combat",()=>{
  const g=createGame(()=>0);g.phase="ready";startCombat(g);
  const indices=checkpointIndices(g.route),p=g.route[indices[1]];
  g.spawned=1;g.spawnTotal=3;g.spawnClock=0;
  g.enemies=[{id:900,x:p.x,z:p.z,progress:indices[1],hp:1,maxHp:1,speed:0,slow:0,dot:0}];
  g.towers=[{id:901,type:"paper",x:p.x+1,z:p.z,range:3,damage:12,interval:1,effect:"dart",cooldown:0}];
  stepCombat(g,.05,()=>0);
  assert.equal(g.enemies.length,0);
  assert.equal(checkpointStates(g)[1],"reached");
  assert.equal(checkpointStates(g)[2],"focus");
  assert.equal(g.kills,1);
});

test("wave one rewards a crafted tower over a basic tower at the same position",()=>{
  function defend(type){
    const g=createGame(()=>0);g.phase="ready";
    const t=elementInfo(type);
    // Offset from the central crossing so neither tower trivially saturates kills.
    g.towers=[{...t,id:900,type,x:6,z:7,cooldown:0,color:1}];
    g.route=calculateRoute(g);
    startCombat(g);
    for(let i=0;i<1500&&g.phase==="combat";i++)stepCombat(g,.05,()=>0);
    return g.kills;
  }
  assert.ok(defend("crane-fold")>defend("paper"));
});

test("material odds shift from common materials toward advanced finds",()=>{
  assert.deepEqual(materialOdds(1).map(t=>t.chance),[60,30,10,0,0]);
  assert.deepEqual(materialOdds(20).map(t=>t.chance),[25,27,28,15,5]);
  assert.equal(materialOdds(5)[3].chance,0);assert.equal(materialOdds(14)[4].chance,0);
  for(let w=1;w<=100;w++){
    const odds=materialOdds(w);
    assert.ok(Math.abs(odds.reduce((s,t)=>s+t.chance,0)-100)<1e-8);
    assert.ok(odds.slice(0,3).every(t=>t.chance>0));
    for(let i=0;i<100;i++){const type=drawMaterial(w,()=>i/100);assert.ok(elementInfo(type));assert.ok((elementInfo(type).stage??0)<=2);}
  }
  assert.equal(materialTier(drawMaterial(1,()=>.999)).id,"rare");
  assert.equal(materialTier(drawMaterial(10,()=>.999)).id,"relic");
  assert.equal(materialTier(drawMaterial(20,()=>.999)).id,"exalted");
});
test("late chapter hands can contain pre-crafted finds that bind and retain normally",()=>{
  const g=createGame(()=>0);g.wave=19;beginNextWave(g,()=>.999);
  assert.ok(g.hand.every(t=>elementInfo(t).stage===2));
  g.hand=["prism-lantern","compass","glass","paper","ink"];
  for(let i=0;i<5;i++)assert.equal(placeElement(g,6+i,1,i),null);
  const [prism,compass]=g.placements;
  assert.equal(prism.stage,2);assert.equal(typeof prism.id,"number");
  assert.equal(new Set(g.placements.map(p=>p.id)).size,5);
  assert.equal(combine(g,prism.id,compass.id),null);
  const upgraded=g.placements.find(t=>t.type==="sevenfold-prism");
  assert.equal(upgraded.stage,3);assert.equal(keepElement(g,upgraded.id),null);
  assert.equal(g.towers[0].stage,3);
  const h=createGame(()=>0);h.hand=["light-lens","wax","wax","wax","wax"];
  for(let i=0;i<5;i++)assert.equal(placeElement(h,6+i,1,i),null);
  assert.equal(keepElement(h,h.placements[0].id),null);assert.equal(h.towers[0].damage,32);
});

test("crossing layout matches the ordered reference waypoints",()=>{
  const g=createGame(()=>0);
  assert.deepEqual(STOPS.map(({x,z})=>[x,z]),[[0,0],[2,8],[14,8],[14,2],[8,2],[8,14],[16,16]]);
  assert.deepEqual(checkpointIndices(g.route),[0,8,20,26,32,44,52]);
  assert.equal(g.route.length,53);
  assert.equal(routePassCounts(g.route).get("8,8"),2);
  assert.equal(g.walls.size,0);
  for(let i=1;i<g.route.length;i++){
    const a=g.route[i-1],b=g.route[i];
    assert.equal(Math.abs(a.x-b.x)+Math.abs(a.z-b.z),1);
  }
});
test("every relocated checkpoint is protected and the crossing is buildable",()=>{
  for(const {x,z} of STOPS)assert.match(placeElement(createGame(()=>0),x,z,0),/protected/);
  const g=createGame(()=>0);
  assert.equal(placeElement(g,8,8,0),null);
  assert.ok(g.route.length>=53);
  assert.ok(!g.route.some(p=>p.x===8&&p.z===8));
  assert.ok(checkpointIndices(g.route).every((n,i,a)=>n>=0&&(i===0||n>a[i-1])));
});

test("each corner portal reserves exactly four cells",()=>{
  const g=createGame(()=>0);
  let reserved=0;
  for(let x=0;x<SIZE;x++)for(let z=0;z<SIZE;z++){
    if(protectedTile(x,z))reserved++;
    if(portalArea(x,z)){
      assert.match(placeElement(g,x,z,0),/protected/);
      assert.ok(!canDemolish(g,x,z));
    }
  }
  assert.equal(reserved,13);
  assert.equal(portalArea(1,1),"Start");
  assert.equal(portalArea(15,15),"Exit");
  assert.equal(portalArea(2,0),null);
  assert.equal(portalArea(-1,0),null);
});
test("corner entry cannot be sealed off by occupying all four plaza access cells",()=>{
  const g=createGame(()=>0);
  for(const [i,[x,z]] of [[2,0],[2,1],[0,2]].entries())assert.equal(placeElement(g,x,z,i),null);
  assert.match(placeElement(g,1,2,3),/blocks/);
  assert.equal(g.placements.length,3);
});
test("corner exit cannot be sealed off by occupying all four plaza access cells",()=>{
  const g=createGame(()=>0);
  for(const [i,[x,z]] of [[14,15],[14,16],[15,14]].entries())assert.equal(placeElement(g,x,z,i),null);
  assert.match(placeElement(g,16,14,3),/blocks/);
  assert.equal(g.placements.length,3);
});
test("only first and last route legs can enter their portal plazas",()=>{
  const g=createGame(()=>0),indices=checkpointIndices(g.route);
  g.route.forEach(({x,z},i)=>{
    if(portalArea(x,z)==="Start")assert.ok(i<indices[1]);
    if(portalArea(x,z)==="Exit")assert.ok(i>indices[5]);
  });
});

test("each single free entry and exit access works, with the matching portal cell",()=>{
  const starts=[[2,0,1,0],[2,1,1,1],[0,2,0,1],[1,2,1,1]];
  const exits=[[14,15,15,15],[14,16,15,16],[15,14,15,15],[16,14,16,15]];
  for(const start of starts)for(const exit of exits){
    const g=createGame(()=>0);
    for(const a of starts)if(a!==start)g.walls.add(keyOf(a[0],a[1]));
    for(const a of exits)if(a!==exit)g.walls.add(keyOf(a[0],a[1]));
    const route=calculateRoute(g);
    assert.ok(route);
    assert.deepEqual(route[0],{x:start[2],z:start[3]});
    assert.deepEqual(route[1],{x:start[0],z:start[1]});
    assert.deepEqual(route.at(-2),{x:exit[0],z:exit[1]});
    assert.deepEqual(route.at(-1),{x:exit[2],z:exit[3]});
    assert.equal(checkpointIndices(route).at(-1),route.length-1);
    assert.ok(checkpointIndices(route).every((n,i,a)=>n>=0&&(i===0||n>a[i-1])));
    assert.ok(!route.some(p=>g.walls.has(keyOf(p.x,p.z))));
  }
});
test("all portal cells reject construction and route endpoints update after demolition",()=>{
  const g=createGame(()=>0);
  for(const name of ["Start","Exit"])for(const {x,z} of portalCells(name)){
    assert.match(placeElement(g,x,z,0),/protected/);
  }
  assert.equal(g.placements.length,0);
  for(const [x,z] of [[2,1],[0,2],[1,2]])g.walls.add(keyOf(x,z));
  g.route=calculateRoute(g);
  assert.deepEqual(g.route[0],{x:1,z:0});
  beginNextWave(g,()=>0);
  assert.equal(demolishTile(g,1,2),null);
  assert.deepEqual(g.route[0],{x:1,z:1});
});
test("mobs really spawn at the selected cell and escape via the selected exit",()=>{
  const g=createGame(()=>0);
  for(const [x,z] of [[2,1],[0,2],[1,2],[14,15],[14,16],[15,14]])g.walls.add(keyOf(x,z));
  g.route=calculateRoute(g);
  assert.deepEqual(g.route[0],{x:1,z:0});
  assert.deepEqual(g.route.at(-1),{x:16,z:15});
  g.phase="ready";assert.equal(startCombat(g),null);
  for(let i=0;i<20&&!g.enemies.length;i++)stepCombat(g,.05,()=>0);
  assert.ok(g.enemies.length>0);
  assert.equal(g.enemies[0].z,0);
  assert.ok(g.enemies[0].x>=1&&g.enemies[0].x<2);
  const lives=g.lives,enemy=g.enemies[0];
  enemy.progress=g.route.length-1-.05;
  stepCombat(g,.05,()=>0);
  assert.equal(g.lives,lives-5);
  assert.ok(!g.enemies.includes(enemy));
});

test("numbered seals are walkable before their turn but permanently protected for construction",()=>{
  const g=createGame(()=>0);
  for(let z=3;z<=8;z++){g.walls.add(keyOf(13,z));g.walls.add(keyOf(15,z));}
  g.walls.add("14,9");g.walls.delete("13,8");
  assert.equal(placeElement(g,13,8,0),null);
  const indices=checkpointIndices(g.route);
  const early=g.route.findIndex(p=>p.x===14&&p.z===2);
  assert.ok(early<indices[2]);assert.ok(indices[3]>indices[2]);
  assert.equal(routePassCounts(g.route).get("14,2"),2);
  g.phase="combat";g.waveFrontier=early;
  assert.equal(checkpointStates(g)[2],"focus");assert.equal(checkpointStates(g)[3],"dormant");
  g.waveFrontier=indices[3];assert.equal(checkpointStates(g)[3],"reached");
  const fresh=createGame(()=>0);
  for(const p of STOPS.slice(1,-1))assert.match(placeElement(fresh,p.x,p.z,0),/protected/);
});

test("every fifth wave contains one to three bosses and other waves keep normal stats",()=>{
  for(let w=1;w<=100;w++){
    const s=waveStats(w),normal=normalWaveStats(w);
    assert.equal(isBossWave(w),w%5===0);
    assert.equal(s.boss,w%5===0);
    if(s.boss){
      assert.equal(s.count,Math.min(3,w/5));
      assert.ok(s.hp>normal.hp*2.1);
      assert.ok(s.speed<normal.speed);
      assert.ok(s.count*s.hp>=normal.count*normal.hp*1.15);
      assert.equal(mobTypeFor(w,()=>.01).id,["boss","scribe","unwritten"][(w/5-1)%3]);
      assert.equal(mobOdds(w)[0].chance,100);
    }else{
      assert.equal(s.count,normal.count);assert.equal(s.hp,normal.hp);
      assert.equal(s.speed,normal.speed);assert.equal(s.spawnInterval,normal.spawnInterval);
    }
  }
});
test("boss waves spawn only the configured number of bosses and resume normal waves",()=>{
  for(const wave of [5,10,15,20,50]){
    const g=createGame(()=>0);g.wave=wave;g.phase="ready";
    assert.equal(startCombat(g),null);const s=waveStats(wave);
    assert.equal(g.spawnTotal,s.count);
    for(let i=0;i<100&&g.spawned<s.count;i++)stepCombat(g,.05,()=>.99);
    assert.equal(g.spawned,s.count);assert.equal(g.enemies.length,s.count);
    assert.ok(g.enemies.every(e=>e.boss&&e.variant===mobTypeFor(wave,()=>0).id&&e.maxHp===s.hp&&e.speed===s.speed));
    for(let i=0;i<3000&&g.phase==="combat";i++)stepCombat(g,.05,()=>0);
    assert.equal(g.wave,wave+1);assert.equal(g.phase,"place");
    assert.equal(g.lives,100-12*s.count);
    assert.ok(!waveStats(g.wave).boss);
  }
});

test("next wave preview is exact, grouped, and stable through combat",()=>{
  let rolls=0;
  const g=createGame(()=>{const i=rolls++;return i<10?0:[0,.75,.99,0,.75][(i-10)%5];});
  const first=upcomingWave(g),second=g.wavePlans[1];
  assert.equal(first.wave,1);
  assert.deepEqual(summarizeWave(first).map(m=>[m.id,m.count]),[["blot",8]]);
  assert.equal(summarizeWave(first).reduce((n,m)=>n+m.count,0),waveStats(1).count);
  g.phase="ready";assert.equal(startCombat(g),null);
  assert.equal(upcomingWave(g),second);
  for(let i=0;i<100&&g.spawned<g.spawnTotal;i++)stepCombat(g,.05,()=>.99);
  assert.deepEqual(g.enemies.map(e=>e.variant),first.roster.map(t=>t.id));
  assert.equal(upcomingWave(g),second);
  g.enemies.forEach(e=>e.hp=0);
  stepCombat(g,.05,()=>0);
  assert.equal(g.wave,2);
  assert.equal(upcomingWave(g),second);
  assert.equal(g.wavePlans[1].wave,3);
});
test("boss preview shows the actual boss count and per-mob stats",()=>{
  const g=createGame(()=>0);
  for(let i=0;i<4;i++)beginNextWave(g,()=>0);
  const plan=upcomingWave(g),rows=summarizeWave(plan);
  assert.equal(plan.wave,5);assert.equal(rows.length,1);
  assert.equal(rows[0].id,"boss");assert.equal(rows[0].count,1);
  assert.equal(rows[0].hp,waveStats(5).hp);
  g.phase="ready";startCombat(g);
  assert.equal(upcomingWave(g).wave,6);
  stepCombat(g,.05,()=>.99);
  assert.equal(g.enemies[0].variant,"boss");
  assert.equal(g.enemies[0].maxHp,rows[0].hp);
});

test("opening rosters teach a single family with at most three scouts",()=>{
  for(const w of [1,2,3,4,6,7,8,9,11,12,13,14]){
    const p=planWave(w,()=>.99),rows=summarizeWave(p);
    assert.equal(p.roster.length,normalWaveStats(w).count);
    assert.ok(rows.length<=2);
    assert.ok(rows[0].count>p.roster.length/2);
    assert.ok(p.roster.length-rows[0].count<=3);
    assert.ok(p.roster.every(m=>!m.unlock||m.unlock<=w));
    assert.deepEqual(p.roster,planWave(w,()=>0).roster);
    for(const row of rows)assert.ok(Math.abs(mobOdds(w).find(m=>m.id===row.id).chance-row.count*100/p.roster.length)<1e-8);
  }
  assert.deepEqual(summarizeWave(planWave(2)).map(m=>[m.id,m.count]),[["blot",8],["crawler",1]]);
});
test("midgame rosters retain a majority before fully mixed later chapters",()=>{
  for(const w of [16,17,18,19,21,22,23,24]){
    let i=0;
    const p=planWave(w,()=>((i++*37)%100)/100);
    assert.equal(p.roster.length,16);
    assert.ok(summarizeWave(p)[0].count>8);
  }
  let i=0;
  const p=planWave(26,()=>((i++*37)%100)/100);
  assert.ok(summarizeWave(p).length>2);
});
test("next wave summary sorts by descending volume with deterministic ties",()=>{
  const [blot,crawler,wisp]=MOB_TYPES;
  const p={wave:26,roster:[wisp,crawler,blot,wisp,crawler,wisp]};
  assert.deepEqual(summarizeWave(p).map(m=>[m.id,m.count]),[["wisp",3],["crawler",2],["blot",1]]);
  assert.deepEqual(summarizeWave({wave:26,roster:[wisp,blot]}).map(m=>m.id),["blot","wisp"]);
  assert.equal(p.roster[0],wisp);
});
