import test from "node:test";
import assert from "node:assert/strict";
import {MATERIALS,RECIPES,SCROLL_ROOTS,createGame,enableRace,stepCombat,availableBindings,elementInfo,findRecipe,recipeRoots,setTowerTarget,isStarterOffence,starterBindings} from "../src/logic.js";
const combinations=(a,n)=>n===0?[[]]:a.flatMap((v,i)=>combinations(a.slice(i+1),n-1).map(r=>[v,...r]));
function board(types,enemyCount=2){
 const g=enableRace(createGame(()=>.2));g.phase="combat";const p=g.route[0];
 g.towers=types.map((type,i)=>({...elementInfo(type),type,id:100+i,x:p.x+1,z:p.z,cooldown:0}));
 g.enemies=Array.from({length:enemyCount},(_,i)=>({...p,id:200+i,wave:1,progress:0,hp:5000,maxHp:5000,speed:0,statuses:{}}));
 return g;
}
const tick=(g,n=1)=>{for(let i=0;i<n;i++)stepCombat(g,.05,()=>.5);};
test("all 56 scroll loadouts have 10 entry families and at least three early ground-damage options",()=>{
 const loadouts=combinations(SCROLL_ROOTS,5);
 assert.equal(loadouts.length,56);
 assert.equal(RECIPES.filter(r=>r.stage===1).length,56);
 assert.equal(new Set([...Object.values(MATERIALS),...RECIPES].map(r=>r.power)).size,17);
 for(const roots of loadouts){const rs=availableBindings({scrollRoots:roots}).filter(r=>r.stage===1);
  assert.equal(rs.length,10,roots.join(","));const starters=rs.filter(isStarterOffence);assert.ok(starters.length>=3,roots.join(","));
  for(const root of roots)assert.ok(starters.some(r=>recipeRoots(r.id).includes(root)),root+" in "+roots.join(","));
  assert.ok(starterBindings({scrollRoots:roots}).filter(r=>!r.refinement).every(isStarterOffence));
  assert.ok(rs.every(r=>recipeRoots(r.id).every(root=>roots.includes(root))));
 }
});
test("higher grades satisfy crafted requirements, but refinements remain exact",()=>{
 assert.equal(findRecipe("coal-6","sand-3","water-2").id,"glass-prism");
 assert.equal(findRecipe("paper","paper-2"),null);
});
test("area hits multiple nearby mobs without an explicit target projectile",()=>{
 const g=board(["sand"],3);tick(g);assert.ok(g.enemies.every(e=>e.hp<5000));
});
test("boost has no direct damage and amplifies a distant tower",()=>{
 const a=board(["feather"],1),b=board(["feather","solar-codex"],1),c=board(["solar-codex"],1);
 b.towers[1].x=16;b.towers[1].z=16;
 tick(a);tick(b);tick(c);assert.equal(c.enemies[0].hp,5000);assert.ok(b.enemies[0].hp<a.enemies[0].hp);
});
test("curse does not directly damage enemies and amplifies later attacks",()=>{
 const a=board(["mark-of-ruin"],1);tick(a);assert.equal(a.enemies[0].hp,5000);assert.ok(a.enemies[0].curse>0);
 const p=a.route[0];a.towers.push({...elementInfo("feather"),type:"feather",id:103,x:p.x+1,z:p.z,cooldown:0});
 const b=board(["feather"],1);tick(a);tick(b);assert.ok(a.enemies[0].hp<b.enemies[0].hp);
});
test("mind control causes enemies to attack one another, with a per-tower cap",()=>{
 const g=board(["puppet-master"],3);tick(g);assert.equal(g.enemies.filter(e=>e.possessed>0).length,1);tick(g,15);
 assert.ok(g.enemies.some(e=>e.hp<5000));assert.ok(g.enemies.filter(e=>e.possessed>0).length<=1);
});
test("invisibility requires detection for targeted attacks and immunities block damage",()=>{
 const g=board(["feather"],1);g.enemies[0].invisible=true;tick(g);assert.equal(g.enemies[0].hp,5000);
 const p=g.route[0];g.towers.push({...elementInfo("far-reaching-quill-masterwork"),type:"far-reaching-quill-masterwork",id:101,x:p.x+1,z:p.z,cooldown:0});
 tick(g);assert.ok(g.enemies[0].revealed);assert.ok(g.enemies[0].hp<5000);
 const immune=board(["feather"],1);immune.enemies[0].elementImmunities=["feather"];tick(immune);assert.equal(immune.enemies[0].hp,5000);
});
test("fixed artillery can be aimed only at integer tiles in range during building",()=>{
 const g=board(["ash-kite"],1),t=g.towers[0];g.phase="place";
 assert.equal(setTowerTarget(g,t.id,t.x,t.z),true);assert.equal(setTowerTarget(g,t.id,t.x+.5,t.z),false);assert.equal(setTowerTarget(g,t.id,16,16),false);
 g.phase="combat";assert.equal(setTowerTarget(g,t.id,t.x,t.z),false);
});

test("entry curses require Grade II and III; specialists never bind from three Grade I pieces",()=>{
 const specialist=r=>["curse","control","trap","summoner","executioner","nuker"].includes(r.power)||r.fixed||r.special.includes("contagion")||r.power==="boost"&&/range|critical|overcharge/.test(r.special);
 for(const r of RECIPES.filter(r=>r.stage===1&&specialist(r))){
  const grades=r.ingredients.map(id=>MATERIALS[id].grade);
  assert.ok(Math.max(...grades)>=2,r.name);
  if(r.power==="curse"){assert.ok(grades.includes(3)&&grades.includes(2),r.name);assert.equal(r.damage,0);assert.equal(r.utility,.18);}
  assert.notEqual(findRecipe(...r.ingredients.map(id=>MATERIALS[id].root))?.id,r.id);
  assert.equal(findRecipe(...r.ingredients)?.id,r.id);
 }
});
test("early attacks preserve their primary attack pattern after further binding",()=>{
 for(const [base,advanced,power] of [["living-manuscript","glyph-loom","multi"],["blight-loom","venom-sieve","area"],["silt-snare","silt-snare-ascendant","splash"],["venom-font","blight-font","area"],["venom-stamp","toxic-sigil","multi"]]){
  assert.ok(isStarterOffence(elementInfo(base)),base);
  assert.equal(elementInfo(advanced).power,power);assert.ok(elementInfo(advanced).ingredients.includes(base));
 }
});
