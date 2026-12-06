import test from "node:test";
import assert from "node:assert/strict";
import {inkCells,edgeInkWidth,INK_DIRECTIONS,orderedInkVisits,brushSamples} from "../src/ink-layout.js";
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

test("ordered brush visits retain direction, turns and reversals",()=>{
  const v=orderedInkVisits([{x:0,z:1},{x:1,z:1},{x:2,z:1},{x:1,z:1},{x:1,z:0}]);
  assert.deepEqual(v.map(p=>[p.entry,p.exit]),[[-1,1],[3,1],[3,3],[1,0],[2,-1]]);
  assert.deepEqual(orderedInkVisits(null),[]);
  for(let entry=-1;entry<4;entry++)for(let exit=-1;exit<4;exit++){
    assert.ok(brushSamples({x:4,z:5,entry,exit}).every(p=>Object.values(p).every(Number.isFinite)&&p.half>0));
  }
});
test("continuous brush endpoints and widths match across cell edges",()=>{
  for(let x=0;x<17;x++)for(let z=0;z<17;z++)INK_DIRECTIONS.forEach(([dx,dz],d)=>{
    const op=(d+2)%4;
    const a=brushSamples({x,z,entry:op,exit:d}).at(-1);
    const b=brushSamples({x:x+dx,z:z+dz,entry:op,exit:d})[0];
    assert.ok(Math.abs(a.x-b.x-dx*96)<1e-8);
    assert.ok(Math.abs(a.y-b.y-dz*96)<1e-8);
    assert.ok(Math.abs(a.half-b.half)<1e-8);
  });
});
