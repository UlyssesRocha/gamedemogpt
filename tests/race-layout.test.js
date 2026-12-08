import test from "node:test";
import assert from "node:assert/strict";
import {raceSeatTransform} from "../src/multiplayer/race-layout.js";
import {RaceRoom} from "../server/race-room.js";
test("four start corners point inward for each viewer; own book is unrotated",()=>{
 for(let viewer=0;viewer<4;viewer++){
  const coords=new Set();
  for(let seat=0;seat<4;seat++){
   const {x,z,angle}=raceSeatTransform(seat,viewer);
   const a=-7.5,c=Math.cos(angle),s=Math.sin(angle);
   const px=x+a*c+a*s,pz=z-a*s+a*c;
   assert.ok(Math.abs(px)<=3.001&&Math.abs(pz)<=3.001);
   coords.add(x+","+z);
   if(seat===viewer)assert.equal(angle,0);
  }
  assert.equal(coords.size,4);
 }
});
test("draft timeouts finish weighted ban and fill legal personal loadouts",()=>{
 const r=new RaceRoom({rng:()=>.4,seed:5});
 for(let i=0;i<4;i++)r.join("P"+i);
 r.deadline=0;r.tick(.05);assert.equal(r.phase,"draft");
 r.deadline=0;r.tick(.05);assert.equal(r.phase,"race");
 for(const p of r.players){assert.equal(new Set(p.roots).size,5);assert.ok(!p.roots.includes(r.banned));}
});
