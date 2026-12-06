import test from "node:test";
import assert from "node:assert/strict";
import {wallMask,wallOutline,wallStyle,WALL_DIRECTIONS} from "../src/wall-layout.js";
test("all 16 wall shapes match cardinal neighbours and stay within their tile",()=>{
  for(let mask=0;mask<16;mask++){
    const x=8,z=8,walls=new Set(["8,8","7,7","9,9"]);
    WALL_DIRECTIONS.forEach(([dx,dz],i)=>{if(mask&(1<<i))walls.add((x+dx)+","+(z+dz));});
    assert.equal(wallMask(walls,x,z),mask);
    const p=wallOutline(mask);
    assert.equal(Math.min(...p.map(v=>v[1])),mask&1?-.5:-.36);
    assert.equal(Math.max(...p.map(v=>v[0])),mask&2?.5:.36);
    assert.equal(Math.max(...p.map(v=>v[1])),mask&4?.5:.36);
    assert.equal(Math.min(...p.map(v=>v[0])),mask&8?-.5:-.36);
    assert.ok(p.every(([a,b])=>Math.abs(a)<=.5&&Math.abs(b)<=.5));
  }
});
test("wall connections are symmetric and demolition removes a join",()=>{
  const walls=new Set(["4,4","5,4"]);assert.equal(wallMask(walls,4,4),2);assert.equal(wallMask(walls,5,4),8);
  walls.delete("5,4");assert.equal(wallMask(walls,4,4),0);
});
test("paper style is stable across redraws and includes multiple variants",()=>{
  const variants=new Set();
  for(let x=0;x<17;x++)for(let z=0;z<17;z++){const s=wallStyle(x,z);assert.equal(s,wallStyle(x,z));assert.ok(s>=0&&s<12);variants.add(s);}
  assert.equal(variants.size,12);
});
