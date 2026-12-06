import test from "node:test";
import assert from "node:assert/strict";
import {INK_COLOR,INK_LAYERS,INK_PASS_ALPHA,inkOpacity} from "../src/heat-palette.js";
test("one charcoal pigment builds opacity by source-over compositing",()=>{
  assert.match(INK_COLOR,/^#[0-9a-f]{6}$/i);
  assert.ok(INK_PASS_ALPHA>.18&&INK_PASS_ALPHA<.25);
  assert.equal(inkOpacity(1),INK_PASS_ALPHA);
  let expected=0;
  for(let n=1;n<=20;n++){
    for(const [,alpha] of INK_LAYERS)expected=alpha+expected*(1-alpha);
    assert.ok(Math.abs(inkOpacity(n)-expected)<1e-12);
    assert.ok(inkOpacity(n)>inkOpacity(n-1));
    assert.ok(inkOpacity(n)<1);
  }
});
test("invalid and unvisited counts have no pigment",()=>{
  for(const n of [0,-1,NaN,Infinity])assert.equal(inkOpacity(n),0);
});
