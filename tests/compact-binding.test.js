import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {elementInfo,findRecipe,bindingResultPreview,createGame,combine} from "../src/logic.js";
test("binding preview matches actual refinement and higher-grade crafting",()=>{
 for(const types of [["feather","feather"],["coal-6","sand-3","water-2"]]){
  const pieces=types.map((type,i)=>({...elementInfo(type),type,id:100+i,x:4+i,z:4}));
  const recipe=findRecipe(...types);assert.ok(recipe);
  const old=JSON.stringify(pieces),preview=bindingResultPreview(recipe,pieces);assert.equal(JSON.stringify(pieces),old);
  const g=createGame(()=>.2,["feather","coal","sand","water","paper"]);g.phase="ready";g.towers=pieces;g.nextId=200;
  assert.equal(combine(g,...pieces.map(p=>p.id)),null);
  const result=g.towers[0];assert.equal(result.type,preview.type);assert.equal(result.damage,preview.damage);assert.equal(result.budgetDps,preview.budgetDps);
 }
});
test("tower inspector defaults to compact and binding uses a separate explicit confirmation",()=>{
 const app=readFileSync(new URL("../src/app.js",import.meta.url),"utf8"),html=readFileSync(new URL("../index.html",import.meta.url),"utf8"),css=readFileSync(new URL("../style.css",import.meta.url),"utf8");
 assert.match(app,/if\(cardTowerId!==identity\)\{cardTowerId=identity;cardUpgradeId=null;cardExpanded=false;\}/);
 assert.match(app,/disclosure\.setAttribute\("aria-expanded",String\(cardExpanded\)\)/);
 assert.match(app,/const result=bindingResultPreview\(recipe,pieces\)/);
 assert.match(app,/confirm\.onclick=\(\)=>\{/);
 assert.match(html,/id="bindDialog" class="overlay-panel compact-bind-panel"/);
 assert.match(css,/data-codex-expanded="false"/);
 assert.match(css,/\.bind-result-actions \.bind-confirm/);
});
