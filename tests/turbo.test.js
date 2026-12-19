import test from "node:test";
import assert from "node:assert/strict";
import {createGame,placeElement,confirmKeeper,stepCombat,upcomingWave,summarizeWave,beginNextWave,mobStats,combine,undoBinding,toggleFirstKeeper,moveBindingResult} from "../src/logic.js";

function build(){
  const game=createGame(()=>0,undefined,"turbo");
  for(let i=0;i<7;i++)assert.equal(placeElement(game,6+i,1,i),null);
  assert.equal(game.phase,"place");
  assert.equal(placeElement(game,13,1,7),null);
  assert.equal(game.phase,"choose");
  return game;
}

test("Turbo keeps two distinct pieces atomically and leaves six walls",()=>{
  const g=build(),[a,b]=g.placements;
  assert.ok(confirmKeeper(g,a.id));
  assert.ok(confirmKeeper(g,a.id,a.id));
  assert.equal(g.placements.length,8);
  assert.equal(confirmKeeper(g,a.id,b.id),null);
  assert.equal(g.towers.length,2);
  assert.equal(g.walls.size,6);
  assert.equal(createGame().hand.length,5);
});

test("Turbo overlaps the original rosters, then advances to the previewed pair",()=>{
  const g=build(),plan=upcomingWave(g);
  assert.equal(confirmKeeper(g,g.placements[0].id,g.placements[1].id),null);
  const next=upcomingWave(g);
  assert.equal(next.wave,3);
  stepCombat(g,.04);
  assert.equal(g.time,.06);
  const speed=mobStats(1,plan.roster[0]).speed*0.9;
  assert.equal(g.enemies[0].speed,speed);
  assert.equal(summarizeWave(plan).find(m=>m.wave===1&&m.id===plan.roster[0].id).speed,speed);
  const [a,b]=g.groups;
  for(let i=0;i<5000&&!b.spawned;i++)stepCombat(g,.05);
  assert.equal(b.spawned,1);
  assert.equal(a.spawned,Math.ceil(a.plan.roster.length*0.7));
  for(let i=0;i<5000&&g.phase==="combat";i++){
    for(const e of g.enemies)e.hp=0;
    stepCombat(g,.05);
  }
  assert.equal(g.spawned,plan.roster.length);
  assert.equal(g.wave,3);
  assert.equal(g.phase,"place");
  assert.deepEqual(upcomingWave(g),next);
  assert.equal(g.hand.length,8);
});

test("second-wave bosses use their own chapter stats",()=>{
  const g=build();
  for(let i=0;i<4;i++)beginNextWave(g);
  const plan=upcomingWave(g),boss=plan.plans[1].roster[0];
  assert.equal(plan.wave,9);
  assert.equal(summarizeWave(plan).find(m=>m.wave===10).hp,mobStats(10,boss).hp);
});

test("Turbo allows binding and undo until combat begins",()=>{
  const g=build(),[a,b,c]=g.placements;
  assert.equal(combine(g,a.id,b.id),null);
  assert.equal(undoBinding(g,g.selectedPlaced),null);
  assert.equal(combine(g,a.id,b.id),null);
  const result=g.selectedPlaced;
  assert.equal(confirmKeeper(g,result,c.id),null);
  assert.ok(undoBinding(g,result));
});

test("two bound keepers survive selection changes and relocation",()=>{
  const g=build(),[a,b,c,d]=g.placements;
  assert.equal(combine(g,a.id,b.id),null);
  const first=g.selectedPlaced;
  assert.equal(toggleFirstKeeper(g,first),null);
  assert.equal(moveBindingResult(g,first,b.x,b.z),null);
  assert.equal(combine(g,c.id,d.id),null);
  const second=g.selectedPlaced;
  assert.equal(g.firstKeeperId,first);
  assert.equal(confirmKeeper(g,second),null);
  assert.deepEqual(g.towers.map(t=>t.id),[first,second]);
  assert.equal(g.firstKeeperId,undefined);
});

test("mark follows a bind, returns on undo, and can be removed or reassigned",()=>{
  const g=build(),[a,b,c]=g.placements;
  assert.equal(toggleFirstKeeper(g,b.id),null);
  assert.equal(combine(g,a.id,b.id),null);
  assert.equal(g.firstKeeperId,g.selectedPlaced);
  assert.equal(undoBinding(g,g.selectedPlaced),null);
  assert.equal(g.firstKeeperId,b.id);
  assert.equal(toggleFirstKeeper(g,b.id),null);
  assert.equal(g.firstKeeperId,undefined);
  assert.equal(toggleFirstKeeper(g,c.id),null);
  assert.equal(confirmKeeper(g,a.id),null);
  assert.deepEqual(new Set(g.towers.map(t=>t.id)),new Set([a.id,c.id]));
});

test("undoing a marked result leaves both slots open",()=>{
  const g=build(),[a,b]=g.placements;
  assert.equal(combine(g,a.id,b.id),null);
  assert.equal(toggleFirstKeeper(g,g.selectedPlaced),null);
  assert.equal(undoBinding(g,g.selectedPlaced),null);
  assert.equal(g.firstKeeperId,undefined);
  assert.ok(confirmKeeper(g,a.id));
});

test("a solo opening boss gets a head start before the next Turbo group",()=>{
  const g=createGame(()=>0,undefined,"turbo");
  beginNextWave(g,()=>0);
  beginNextWave(g,()=>0);
  for(let i=0;i<8;i++)assert.equal(placeElement(g,6+i,1,i),null);
  assert.equal(confirmKeeper(g,g.placements[0].id,g.placements[1].id),null);
  stepCombat(g,0.05);
  assert.deepEqual(g.enemies.map(e=>e.wave),[5]);
  for(let i=0;i<15;i++)stepCombat(g,0.05);
  assert.ok(g.enemies.some(e=>e.wave===6));
});
