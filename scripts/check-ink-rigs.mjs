// Run with Node and three@0.180.0 installed locally. No WebGL context required.
import {makeMob,animateMob} from '../src/mob-art.js';
import {poseInk} from '../src/ink-models.js';
import {MobLifecycle} from '../src/mob-lifecycle.js';
import assert from 'node:assert/strict';
for(const variant of ['raven','bat','worm','mantis','moth','wisp','mirror','hopper','burrower','shard'])for(let tier=1;tier<=4;tier++){
 const root=makeMob(variant,0xaa8877,tier),e={variant,flying:['raven','bat','moth'].includes(variant),id:1,progress:0,hp:100,maxHp:100,statuses:{}};
 const life=Object.create(MobLifecycle.prototype);
 life.shadowMap=null;life.prepare(root,e,0);
 for(let i=0;i<=30;i++){
   e.progress=i/30;
   e.rest=i>=24?(variant==="mantis"?6:5)-(i-24)*.04:0;
   e.crossing=i>=7&&i<24&&!e.flying&&variant!=='shard'?{dx:2,dz:0,f:(i-7)/17}:null;
   animateMob(root,e,[{x:0,z:0},{x:2,z:0}],1000+i*40,false);
   life.animate(root,e,1000+i*40,false);
   poseInk(root,e,1000+i*40,false);
   root.updateMatrixWorld(true);
   if(i===15&&["mantis","hopper"].includes(variant))assert(root.userData.body.position.y>1);
   root.traverse(m=>assert(m.matrixWorld.elements.every(Number.isFinite)));
 }
 console.log(variant,tier,root.userData.parts.length)
}
