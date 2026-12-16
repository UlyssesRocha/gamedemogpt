import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {MOB_TYPES} from "../src/logic.js";
import {PORTRAIT_PACK} from "../src/mob-portrait-manifest.js";
import {animateOpeningMob, eyelid, LOOP_SECONDS, tripod} from "../src/opening-motion.js";

test("the three opening creatures have matching still and looping HUD assets",()=>{
  const ids=MOB_TYPES.slice(0,3).map(m=>m.id);
  assert.deepEqual(Object.keys(PORTRAIT_PACK).filter(id=>PORTRAIT_PACK[id]===true),ids);
  for(const id of ids){
    const asset=suffix=>readFileSync(new URL("../assets/mob-portraits-v2/"+id+suffix+".webp",import.meta.url));
    assert.equal(asset("").toString("ascii",8,12),"WEBP");
    const animation=asset("-loop");
    let frames=0,duration=0;
    for(let i=12;i<animation.length;){
      const kind=animation.toString("ascii",i,i+4),length=animation.readUInt32LE(i+4);
      if(kind==="VP8X"){
        assert.equal(animation.readUIntLE(i+12,3)+1,128);
        assert.equal(animation.readUIntLE(i+15,3)+1,128);
      }
      if(kind==="ANIM")assert.equal(animation.readUInt16LE(i+12),0);
      if(kind==="ANMF"){
        const ms=animation.readUIntLE(i+20,3);
        assert.ok(ms>=32&&ms<=35,id);
        frames++;duration+=ms;
      }
      i+=8+length+(length%2);
    }
    assert.equal(frames,30*LOOP_SECONDS);
    assert.ok(Math.abs(duration-1000*LOOP_SECONDS)<=1);
  }
});

test("crawler alternates opposing legs and maintains three contacts",()=>{
  for(let i=0;i<60;i++){
    const phase=i*Math.PI/30;
    let contacts=0;
    for(let leg=0;leg<3;leg++){
      const a=tripod(phase,leg,-1),b=tripod(phase,leg,1);
      assert.ok(Math.abs(a.sweep+b.sweep)<1e-8);
      assert.ok(Math.min(a.lift,b.lift)<1e-8);
      contacts+=[a,b].filter(x=>x.lift<1e-8).length;
    }
    assert.ok(contacts>=3);
  }
});

test("blinks loop, immobilisation holds the pose and motion resumes without catching up",()=>{
  assert.equal(eyelid(LOOP_SECONDS),eyelid(0));
  assert.ok(eyelid(.71*LOOP_SECONDS)<.1);
  const data={variant:"blot",parts:[]},mob={id:2,progress:0};
  animateOpeningMob(data,mob,0,false,false);
  mob.progress=.3;
  animateOpeningMob(data,mob,55,false,false);
  const {seconds,drive,distance}=data.walk;
  assert.ok(drive>0&&distance>0);
  animateOpeningMob(data,mob,9000,false,true);
  assert.equal(data.walk.seconds,seconds);
  assert.equal(data.walk.distance,distance);
  animateOpeningMob(data,mob,9016,false,false);
  assert.ok(Math.abs(data.walk.seconds-seconds-.016)<1e-6);
  animateOpeningMob(data,mob,9032,true,false);
  assert.equal(data.walk.drive,0);
});
