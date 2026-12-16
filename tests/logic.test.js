import test from "node:test";
import assert from "node:assert/strict";
import {
  SIZE, STOPS, MATERIALS, createGame, calculateRoute, placeElement,
  keepElement, combine, undoBinding, moveBindingResult, startCombat, stepCombat, keyOf, waveStats, normalWaveStats, isBossWave, BOSS_TYPE, beginNextWave, canDemolish, demolishTile, recipeGuide, bindableTowerIds, bindingPool, bindingMarkerIds, bindingOptions, RECIPES, elementInfo, routePassCounts, findRecipe, MOB_TYPES, mobTypeFor, rangeCells, inAttackRange, confirmKeeper, bindingMarkerGroups, portalArea, portalCells, protectedTile, checkpointIndices, checkpointStates, MATERIAL_TIERS, materialOdds, materialTier, drawMaterial, mobOdds, mobStats, upcomingWave, summarizeWave, planWave,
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

function paperBoard(){
  const g=createGame(()=>0);
  for(let z=0;z<SIZE&&g.used.length<5;z++)
    for(let x=0;x<SIZE&&g.used.length<5;x++)placeElement(g,x,z,g.used.length);
  assert.equal(g.phase,"choose");
  return g;
}

test("undo moved mixed binding restores retained and new pieces on their original tiles",()=>{
  const g=paperBoard(),old=g.placements.shift(),fresh=g.placements[0];
  g.towers.push(old);
  g.olderTiles.add(keyOf(old.x,old.z));
  assert.equal(combine(g,old.id,fresh.id),null);
  const id=g.selectedPlaced;
  assert.equal(moveBindingResult(g,id,fresh.x,fresh.z),null);
  assert.equal(undoBinding(g,id),null);
  assert.deepEqual(g.towers,[old]);
  assert.ok(g.placements.includes(fresh));
  assert.ok(canDemolish(g,old.x,old.z));
  assert.equal(g.walls.size,0);
  assert.equal(g.used.length,5);
  assert.ok(undoBinding(g,id));
});

test("chained binds unwind separately and starting combat commits the rest",()=>{
  const g=paperBoard(),[a,b,c,d]=g.placements;
  assert.equal(combine(g,a.id,b.id),null);
  const first=g.selectedPlaced;
  assert.equal(combine(g,c.id,d.id),null);
  const second=g.selectedPlaced;
  assert.equal(combine(g,first,second),null);
  assert.ok(undoBinding(g,first));
  assert.equal(undoBinding(g,g.selectedPlaced),null);
  assert.equal(undoBinding(g,first),null);
  assert.equal(confirmKeeper(g,second),null);
  assert.ok(undoBinding(g,second));
  assert.equal(g.bindingHistory,undefined);
  beginNextWave(g,()=>0);
  assert.ok(undoBinding(g,second));
});
