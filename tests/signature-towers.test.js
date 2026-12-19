import test from "node:test";
import assert from "node:assert/strict";
import {atlasFor,atlasSets} from "../src/atlases.js";
import {plans} from "../src/planner.js";
import {towerProfile} from "../src/tower-inspector.js";
import {availableBindings,createGame,elementInfo,combine,undoBinding,recipeRoots,RECIPES,findRecipe,boostsFor,stepCombat,startCombat} from "../src/logic.js";

test("each loadout owns one distinct signature with a valid original path",()=>{
 const names=new Set(),ids=new Set(),tiers=new Set();
 for(const roots of atlasSets){
  const game=createGame(()=>0,roots);
  const eligible=availableBindings(game);
  const sigs=eligible.filter(r=>r.sig);
  assert.equal(sigs.length,1);
  const [r]=sigs,atlas=atlasFor([...roots].reverse(),plans);
  assert.equal(atlas.signature.r.id,r.id);
  assert.equal(atlas.featured[0].availability,1);
  assert.equal(atlas.design,r.design);
  assert.deepEqual(new Set(recipeRoots(r.id)),new Set(roots));
  assert.ok(towerProfile(r).description.includes(r.sig.text));
  assert.equal(r.power,elementInfo(r.ingredients[0]).power);
  assert.equal(findRecipe(...r.ingredients.slice().reverse()),r);
  names.add(r.name);ids.add(r.id);tiers.add(r.entry);
 }
 assert.equal(names.size,56);assert.equal(ids.size,56);assert.equal(tiers.size,3);
 for(const r of RECIPES)assert.equal(findRecipe(...r.ingredients)?.id,r.id);
});

test("signatures bind, undo, and enter combat in both modes",()=>{
 for(const roots of atlasSets)for(const mode of ["classic","turbo"]){
  const g=createGame(()=>0,roots,mode),r=availableBindings(g).find(r=>r.sig);
  g.towers=r.ingredients.map((type,i)=>({...elementInfo(type),type,id:++g.nextId,x:2+i,z:1,cooldown:0}));
  const ids=g.towers.map(t=>t.id);
  assert.equal(combine(g,...ids),null);
  assert.equal(undoBinding(g,g.towers[0].id),null);
  assert.equal(combine(g,...ids),null);
  const t=g.towers[0];
  assert.equal(t.type,r.id);
  if(t.power==="boost")assert.equal(boostsFor({id:200,power:"single"},g.towers,1)[r.sig.trigger],.08);
  g.phase="ready";assert.equal(startCombat(g,()=>0),null);
  for(let i=0;i<120&&g.phase==="combat";i++)stepCombat(g,.08,()=>0);
  assert.ok(g.enemies.every(e=>Number.isFinite(e.hp)));
  assert.ok(Number.isFinite(t.damage)&&Number.isFinite(t.budgetDps));
 }
});

test("signature bonus applies only when the target meets the condition",()=>{
 function hit(slowed){
  const r=RECIPES.find(t=>t.sig?.key==="XTCWS");
  const g=createGame(()=>0,recipeRoots(r.id));
  g.phase="ready";
  const t={...r,id:++g.nextId,type:r.id,x:1,z:1,cooldown:0};
  g.towers=[t];
  startCombat(g,()=>0);
  g.spawned=g.spawnTotal;
  const e={id:++g.nextId,x:0,z:0,wave:1,variant:"blot",progress:0,age:0,speed:0,hp:10000,maxHp:10000,statuses:slowed?{slow:1}:{}};
  g.enemies=[e];
  stepCombat(g,.01,()=>0);
  return 10000-e.hp;
 }
 const normal=hit(false);
 assert.ok(normal>0);
 assert.ok(Math.abs(hit(true)/normal-1.25)<1e-6);
});
