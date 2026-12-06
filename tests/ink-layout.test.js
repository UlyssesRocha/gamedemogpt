import test from "node:test";
import assert from "node:assert/strict";
import {inkCells,edgeInkWidth,INK_DIRECTIONS} from "../src/ink-layout.js";
test("ink follows actual edges and counts repeated cells",()=>{
  const cells=inkCells([{x:1,z:1},{x:2,z:1},{x:2,z:2},{x:1,z:2},{x:1,z:1},{x:1,z:0}]);
  assert.deepEqual(cells.get("1,1"),{x:1,z:1,count:2,mask:7,visits:[2,5]});
  assert.equal(cells.get("2,1").mask,12);assert.equal(cells.get("2,2").mask,9);
  assert.equal(cells.get("1,2").mask,3);assert.equal(cells.get("1,0").mask,4);
  assert.equal([...cells.values()].reduce((n,c)=>n+c.count,0),6);
});
test("adjacent but untraversed edges do not connect",()=>{
  const cells=inkCells([{x:0,z:0},{x:1,z:0},{x:2,z:0},{x:2,z:1},{x:1,z:1}]);
  assert.equal(cells.get("1,0").mask,10);assert.equal(cells.get("1,1").mask,2);assert.equal(inkCells(null).size,0);
});
test("edge widths match both sides for all board cells",()=>{
  for(let x=0;x<17;x++)for(let z=0;z<17;z++)INK_DIRECTIONS.forEach(([dx,dz],d)=>{
    const width=edgeInkWidth(x,z,d);assert.equal(width,edgeInkWidth(x+dx,z+dz,(d+2)%4));assert.ok(width>=.43&&width<.56);
  });
});

test("a repeated edge shares ink while a branch receives only its own visit",()=>{
  const cells=inkCells([{x:0,z:1},{x:1,z:1},{x:2,z:1},{x:1,z:1},{x:1,z:0}]);
  const center=cells.get("1,1");
  assert.deepEqual(center.visits,[10,3]);
  assert.equal(center.visits.filter(mask=>mask&2).length,2);
  assert.equal(center.visits.filter(mask=>mask&1).length,1);
  assert.deepEqual(cells.get("2,1").visits,[8]);
});
