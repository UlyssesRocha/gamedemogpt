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
 assert.match(html,/<button id="nextWaveToggle"[^>]*aria-controls="nextWaveBody"[^>]*><svg[^>]*>[\s\S]*?<\/svg><\/button>/);
 assert.match(html,/id="nextWaveBody"[^>]* hidden/);
 assert.match(app,/\$\("nextWaveBody"\)\.hidden=!expanded/);
 assert.match(app,/function setWavePreviewExpanded\(expanded\)\{[\s\S]*?\$\("nextWaveRows"\)\.hidden=!expanded/);
 assert.match(app,/setWavePreviewExpanded\(false\)/);
});

test("health and chapter frame cannot resize when the separate wave panel opens",()=>{
 const html=read("index.html"),css=read("style.css");
 const cluster=html.match(/<div class="status-cluster">[\s\S]*?<\/section>/)[0];
 const panel=cluster.match(/<div id="chapterStats"[\s\S]*?class="chapter-line"[\s\S]*?<\/div>\s*<\/div>/)[0];
 for(const id of ["scrollIntegrity","wave","phase"])assert.ok(panel.includes('id="'+id+'"'));
 assert.doesNotMatch(panel,/id="nextWave/);
 assert.match(cluster,/<\/div>\s*<section id="nextWave"/);
 assert.match(css,/--solo-status-width:clamp\(132px,16vw,152px\)/);
 assert.match(css,/#chapterStats\{[^}]*width:var\(--solo-status-width\);flex:0 0 var\(--solo-status-width\)/);
 assert.doesNotMatch(css,/#chapterStats:has\(#nextWave/);
 assert.match(css,/#nextWave\{[^}]*width:var\(--wave-toggle-size\);flex:0 0 var\(--wave-toggle-size\)/);
 assert.match(css,/--wave-toggle-size:44px/);
 assert.match(css,/#nextWaveBody\{[^}]*width:clamp/);
});
