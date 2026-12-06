import test from "node:test";
import assert from "node:assert/strict";
import {HEAT_COLORS,heatColor,heatLabel} from "../src/heat-palette.js";
test("each heat count from one to ten has a unique fixed color",()=>{
  assert.equal(HEAT_COLORS.length,10);
  assert.equal(new Set(HEAT_COLORS).size,10);
  for(let i=1;i<=10;i++){
    assert.equal(heatColor(i),HEAT_COLORS[i-1]);
    assert.match(heatColor(i),/^#[0-9a-f]{6}$/i);
    assert.equal(heatLabel(i-1),i===10?"10+":String(i));
  }
});
test("no heat for zero and all counts beyond ten use the final color",()=>{
  for(const n of [0,-1,NaN,Infinity])assert.equal(heatColor(n),null);
  for(const n of [10,11,15,100])assert.equal(heatColor(n),HEAT_COLORS[9]);
});
