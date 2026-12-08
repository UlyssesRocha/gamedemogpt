import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("nonessential statistics and view toggles are in the menu, not the board HUD",()=>{
 const html=read("index.html"),menu=html.match(/<dialog id="menuDialog"[\s\S]*?<\/dialog>/)[0];
 const hud=html.match(/<header class="hud">[\s\S]*?<\/header>/)[0],dock=html.match(/<footer class="action-dock">[\s\S]*?<\/footer>/)[0];
 for(const id of ["path","mapToggle","kills"]){
  assert.ok(menu.includes('id="'+id+'"'));
  assert.ok(!hud.includes('id="'+id+'"')&&!dock.includes('id="'+id+'"'));
  assert.equal(html.split('id="'+id+'"').length,2);
 }
 assert.match(hud,/id="phase" class="phase"/);
 assert.match(menu,/id="mapToggle"[^>]*aria-pressed="false"/);
 assert.match(dock,/id="recipeDockToggle"/);
});
test("next wave defaults to compact summary and disclosure toggles the detailed rows",()=>{
 const html=read("index.html"),app=read("src/app.js");
 assert.match(html,/id="nextWave"[^>]*data-expanded="false"/);
 assert.match(html,/id="nextWaveToggle"[^>]*aria-expanded="false"/);
 assert.match(html,/id="nextWaveRows"[^>]* hidden/);
 assert.match(html,/<button id="nextWaveToggle"[^>]*>[\s\S]*?id="nextWaveCount"[\s\S]*?<\/button>/);
 assert.match(app,/function setWavePreviewExpanded\(expanded\)\{[\s\S]*?\$\("nextWaveRows"\)\.hidden=!expanded/);
 assert.match(app,/setWavePreviewExpanded\(false\)/);
});
