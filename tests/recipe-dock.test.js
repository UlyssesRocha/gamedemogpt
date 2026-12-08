import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("Recipes has an always-present independent dock button",()=>{
 const html=read("index.html"),app=read("src/app.js"),css=read("style.css");
 const dock=html.match(/<footer class="action-dock">[\s\S]*?<\/footer>/)[0];
 assert.match(dock,/<footer class="action-dock">\s*<button id="recipeDockToggle"[^>]*aria-controls="recipeHud"/);
 assert.doesNotMatch(dock,/<button id="recipeDockToggle"[^>]*\bhidden\b/);
 assert.match(app,/\$\("recipeDockToggle"\)\.onclick=toggleRecipeHud/);
 assert.match(app,/\$\("recipeDockToggle"\)\.setAttribute\("aria-expanded",String\(expanded\)\)/);
 assert.match(css,/\.recipe-dock-toggle\{grid-column:1;grid-row:1/);
 assert.doesNotMatch(css,/#app\[data-phase="combat"\] #codexOpen\{display:none/);
 assert.match(html,/<div class="recipe-scroll">[\s\S]*?<\/div>\s*<button id="codexOpen"/);
});
