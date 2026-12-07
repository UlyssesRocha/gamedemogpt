import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("recipes live inside the central inspector and use its single surface",()=>{
 const html=read("index.html"),css=read("style.css"),app=read("src/app.js");
 assert.match(html,/<section id="inspector"[\s\S]*?<aside id="recipeHud"[^>]*hidden>[\s\S]*?<\/aside>\s*<\/section>/);
 assert.doesNotMatch(css,/\.recipe-hud\{position:absolute/);
 assert.match(css,/\.inspector\[data-view="recipes"\]>:not\(#recipeHud\)\{display:none!important\}/);
 assert.match(app,/\$\("inspector"\)\.dataset\.view=expanded\?"recipes":"details"/);
 assert.match(app,/recipeOpen=false;recipePhase=game.phase|recipeOpen=false,recipePhase=game.phase/);
});
test("central recipes close on board clears and creature inspection",()=>{
 const app=read("src/app.js");
 assert.match(app,/function clearSelection\(\)\{[\s\S]*?recipeOpen=false/);
 assert.match(app,/if\(!tower\)recipeOpen=false/);
 assert.match(app,/if\(upcomingInspection\)recipeOpen=false/);
 assert.match(app,/\$\("inspectGuide"\)\.onclick=e=>\{e\.stopPropagation\(\);showSelectedRecipes\(\);\}/);
});
