import test from "node:test";
import assert from "node:assert/strict";
import { orbitOffset, TURN_DURATION_MS } from "../src/camera-motion.js";
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, String(a)+" != "+String(b));
const start={x:23,y:30,z:23};
test("quarter turns reach exact opposite left and right orientations",()=>{
  const left=orbitOffset(start,-1,1),right=orbitOffset(start,1,1);
  close(left.x,23);close(left.z,-23);
  close(right.x,-23);close(right.z,23);
  assert.equal(TURN_DURATION_MS,380);
});
test("orbit preserves elevation and horizontal radius at every point",()=>{
  for(let i=0;i<=10;i++){
    const p=orbitOffset(start,1,i/10);
    close(p.y,start.y);
    close(Math.hypot(p.x,p.z),Math.hypot(start.x,start.z));
  }
});
test("four turns return to start and opposite turns cancel",()=>{
  let p={...start};
  for(let i=0;i<4;i++)p=orbitOffset(p,1,1);
  close(p.x,start.x);close(p.y,start.y);close(p.z,start.z);
  p=orbitOffset(orbitOffset(start,1,1),-1,1);
  close(p.x,start.x);close(p.z,start.z);
});
test("interpolation is clamped and has eased start and finish",()=>{
  const before=orbitOffset(start,1,-1),after=orbitOffset(start,1,2),end=orbitOffset(start,1,1);
  close(before.x,start.x);close(before.z,start.z);close(after.x,end.x);close(after.z,end.z);
  const early=orbitOffset(start,1,.1),mid=orbitOffset(start,1,.5);
  assert.ok(Math.hypot(early.x-start.x,early.z-start.z)<.2*Math.hypot(mid.x-start.x,mid.z-start.z));
});
