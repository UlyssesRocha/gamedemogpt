import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {statusDescription} from "../src/stat-icons.js";
test("shared status explanations are available",()=>{
  for(const id of ["slow","freeze","stun","burn","corrosion","chain"])assert.ok(statusDescription(id).length>12);
});
test("compact detail uses shared interactive controls and no text cards",()=>{
  const source=readFileSync(new URL("../src/combat-hud.js",import.meta.url),"utf8");
  assert.match(source,/statControl\(trait.icon/);
  assert.match(source,/statControl\(effect.icon/);
  assert.doesNotMatch(source,/combat-trait-description|combat-section-title/);
});
