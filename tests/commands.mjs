import assert from 'node:assert/strict';
import {createGame,RECIPES,elementInfo,issueCommand,startCombat,stepCombat,recipeRoots} from '../src/logic.js';
import {roster,schools} from '../src/commands.js';
import {atlasSets} from '../src/atlases.js';
const rng=()=>.4;
function fixture(r){
 const g=createGame(rng,atlasSets.find(a=>recipeRoots(r.id).every(k=>a.includes(k))));
 g.phase="ready";g.nextId=2;
 g.towers=[{...r,type:r.id,id:1,x:3,z:5,cooldown:20},{...elementInfo('feather'),type:'feather',id:2,x:3,z:4,range:12,cooldown:0}];
 assert.equal(startCombat(g,rng),null);
 g.spawned=g.spawnTotal;
 for(let i=0;i<10;i++)g.enemies.push({id:++g.nextId,hp:1e6+(i===3?500:i),maxHp:2e6,age:3,progress:3+i*.1,speed:.35,x:3,z:4,flying:r.ground===false,statuses:{corrosion:2},linkTime:2,variant:'blot',wave:1,controlLock:0});
 return g;
}
for(const roots of atlasSets)assert(RECIPES.some(r=>r.stage===5&&recipeRoots(r.id).every(k=>roots.includes(k))));
const seen=new Set();
for(const r of RECIPES.filter(r=>r.stage===5)){
 assert.equal(r.commands.length,3);
 for(const c of r.commands){
  const g=fixture(r);
  seen.add(c.key);
  for(const mode of c.modes??[null]){
   if(c.aim)assert(issueCommand(g,c.key));
   assert.equal(issueCommand(g,c.key,{mode,mobId:3,x:3,z:4}),null,c.key);
   if(c.cd)assert(issueCommand(g,c.key,{mobId:3,x:3,z:4}));
   stepCombat(g,.05,rng);
   assert(g.enemies.every(e=>Number.isFinite(e.hp+e.progress)),r.id);
   if(c.key==="puppet5")assert.equal(g.enemies.filter(e=>e.possessed).length,8);
  }
 }
}
assert.equal(seen.size,3*Object.keys(schools).length);
for(const [mode,id] of Object.entries({First:12,Strongest:6,Weakest:3,Boss:4,Air:5,Cluster:12})){
 const g=fixture(elementInfo("puppet-master-masterwork"));
 g.enemies[1].boss=true;g.enemies[2].flying=true;
 assert.equal(issueCommand(g,"puppet",{mode}),null);
 stepCombat(g,.05,rng);
 assert.equal(g.shots.find(s=>s.towerId===2)?.targetId,id,mode);
}
const g=fixture(elementInfo("puppet-master-sovereign"));
g.towers.push({...g.towers[0],id:88});
assert.equal(roster(g).size,2);
assert.equal(issueCommand(g,"puppet4",{mobId:3}),null);
stepCombat(g,.05,rng);
assert.equal(g.shots.find(s=>s.towerId===2).targetId,3);
g.towers.shift();
assert(issueCommand(g,"puppet4",{mobId:4}));
g.towers.pop();
assert.equal(roster(g).size,0);
console.log("All 30 commands, six targeting modes, shared cooldowns and Atlas coverage passed.");
