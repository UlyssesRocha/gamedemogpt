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
 assert.equal(names.size,252);assert.equal(ids.size,252);assert.equal(tiers.size,3);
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
  if(t.power==="boost"){
   const kind=r.special.split(",")[0],over=kind==="overcharge";
   assert.equal(boostsFor({id:200,power:"single"},g.towers,1)[over?"power":kind],over?t.utility*1.6:t.utility);
  }
  g.phase="ready";assert.equal(startCombat(g,()=>0),null);
  for(let i=0;i<120&&g.phase==="combat";i++)stepCombat(g,.08,()=>0);
  assert.ok(g.enemies.every(e=>Number.isFinite(e.hp)));
  assert.ok(Number.isFinite(t.damage)&&Number.isFinite(t.budgetDps));
 }
});

test("Obsidian Shuttle burns enemies on the line between the leaders and rear",async()=>{
 const {stepSignature}=await import("../src/atlas-skills.js");
 const t={...RECIPES.find(r=>r.sig?.key==="XTCWS"),id:1,x:2,z:1};
 const enemies=[[1,1],[2,1],[2,2],[3,1]].map(([x,z],i)=>({id:i+2,x,z,progress:4-i,hp:100}));
 const hits=[];
 stepSignature({enemies,towers:[t],route:[],time:1},t,.05,()=>true,(_g,_t,e,job)=>hits.push([e.id,job.fx]));
 assert.deepEqual(hits,[[2,"burn"],[3,"burn"],[5,"burn"]]);
});
