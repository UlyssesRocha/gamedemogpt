import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {recipeHudSelectionState} from "../src/recipe-tracker.js";
test("manual collapse survives unrelated updates, including phase changes",()=>{
 assert.deepEqual(recipeHudSelectionState(false,1,1),{open:false,changed:false});
 assert.deepEqual(recipeHudSelectionState(false,1,null),{open:false,changed:true});
 assert.deepEqual(recipeHudSelectionState(false,null,null,true),{open:false,changed:false});
});
test("a new or explicitly reselected tower reopens the collapsed tracker",()=>{
 assert.deepEqual(recipeHudSelectionState(false,null,1),{open:true,changed:true});
 assert.deepEqual(recipeHudSelectionState(false,1,2),{open:true,changed:true});
 assert.deepEqual(recipeHudSelectionState(null,null,2,true),{open:true,changed:true});
 assert.deepEqual(recipeHudSelectionState(true,1,null,true),{open:null,changed:true});
});
test("collapsed HUD is entirely hidden, while the independent button remains",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const app=readFileSync(new URL("../src/app.js",import.meta.url),"utf8");
 const css=readFileSync(new URL("../style.css",import.meta.url),"utf8");
 assert.match(html,/<aside id="recipeHud"[^>]* hidden>/);
 assert.match(app,/\$\("recipeHud"\)\.hidden=!expanded/);
 assert.match(app,/if\(reopeningRecipes\)recipeSelectedId=null/);
 assert.match(app,/recipeSelectedOnly=!!selected/);
 assert.match(css,/\[hidden\]\{display:none!important\}/);
 assert.doesNotMatch(html,/<button id="recipeDockToggle"[^>]*\bhidden\b/);
});
