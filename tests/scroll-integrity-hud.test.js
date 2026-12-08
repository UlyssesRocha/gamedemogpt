import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("player health is presented as Scroll Integrity with an accessible health bar",()=>{
 const html=read("index.html"),app=read("src/app.js"),css=read("style.css");
 assert.match(html,/Scroll Integrity/);
 assert.match(html,/id="integrityBar"[^>]+role="progressbar"[^>]+aria-valuenow="100"/);
 assert.match(app,/integrity<=0\?"depleted":integrity<20\?"critical":integrity<=60\?"damaged":"healthy"/);
 assert.match(app,/\$\("integrityFill"\)\.style\.width=integrity\+"%"/);
 assert.match(css,/scroll-integrity\[data-health="critical"\]/);
 assert.match(html,/<b id="lives">100<\/b>/);
 assert.match(app,/\$\("lives"\)\.textContent=String\(integrity\)/);
 assert.match(css,/animation:integrity-warning 1\.25s ease-in-out infinite/);
 assert.match(css,/prefers-reduced-motion:reduce[^}]*\}[^}]*animation:none/);
 assert.doesNotMatch(read("src/combat-hud.js"),/purityDamage\+"%"/);
});
test("player-facing corruption descriptions use integrity, not purity",()=>{
 for(const path of ["index.html","src/app.js","src/combat-hud.js","src/mob-inspection.js","src/stat-icons.js"]){
  assert.doesNotMatch(read(path),/\bPurity\b/);
 }
});

test("the first chapter keeps branding and subsequent chapters promote the single live health indicator",()=>{
 const html=read("index.html"),app=read("src/app.js"),css=read("style.css");
 assert.match(html,/<div id="introBrand" class="brand">/);
 assert.match(html,/<div id="integrityHeadline"[^>]* hidden>/);
 assert.equal((html.match(/id="scrollIntegrity"/g)||[]).length,1);
 assert.match(app,/const intro=game\.wave===1/);
 assert.match(app,/stats\.insertBefore\(integrity,\$\("killStat"\)\)/);
 assert.match(app,/headline\.append\(integrity\)/);
 assert.match(app,/brand\.hidden=!intro;\s*headline\.hidden=intro/);
 assert.match(app,/function renderUI\(\)\{\s*updateHudHeadline\(\)/);
 assert.match(app,/function restart\(\)\{[\s\S]*?game=createGame\(Math\.random,null\)[\s\S]*?renderUI\(\)/);
 assert.match(css,/\.integrity-headline \.integrity-track\{height:6px\}/);
});
