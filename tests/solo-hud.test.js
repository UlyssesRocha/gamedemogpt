import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("solo HUD has no opponent slots and retains its menu; multiplayer is separate",()=>{
 const html=read("index.html");
 assert.doesNotMatch(html,/class="rivals"|class="player(?: |")|Future multiplayer slots|Three opponent slots/);
 assert.match(html,/id="menuOpen"/);
 assert.match(html,/href="\.\/race\.html"/);
 assert.match(read("race.html"),/id="views"/);
});
