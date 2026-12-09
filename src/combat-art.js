import * as THREE from "three";
import { attackProfile, projectilePoint, towerPose, angleStep, impactStyle, clamp01, smooth } from "./combat-motion.js?v=tower-motion2";
const up=new THREE.Vector3(0,1,0);
const point=(p,y)=>({x:p.x-8,y,z:p.z-8});
const vector=p=>new THREE.Vector3(p.x,p.y,p.z);
function shape(group,geo,color,alpha=1){
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false,side:THREE.DoubleSide}));
  mesh.userData.alpha=alpha;group.add(mesh);return mesh;
}
function dispose(g){g.removeFromParent();g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
function beam(g,c,alpha){return shape(g,new THREE.CylinderGeometry(1,1,1,6),c,alpha);}
function stretch(m,a,b,width){
  const v=vector(a),delta=vector(b).sub(v);
  m.position.copy(v).addScaledVector(delta,.5);m.scale.set(width,Math.max(.001,delta.length()),width);
  if(delta.lengthSq()>.000001)m.quaternion.setFromUnitVectors(up,delta.normalize());
}
function projectile(p){
  const g=new THREE.Group(),c=p.color;
  let m;
  switch(p.kind){
    case "paper":shape(g,new THREE.ConeGeometry(.13,.38,3),c);break;
    case "poison":
    case "ink":
      m=shape(g,new THREE.IcosahedronGeometry(.15,0),c);m.scale.y=1.5;
      shape(g,new THREE.IcosahedronGeometry(.065,0),p.kind==="poison"?0xd8f6a2:0xd9ceff).position.y=.11;break;
    case "water":
      m=shape(g,new THREE.SphereGeometry(.10,9,6),c,.88);m.scale.set(.7,2.2,.7);shape(g,new THREE.SphereGeometry(.045,6,4),0xe1f7ff,.8).position.y=.12;break;
    case "sand":
      for(let i=0;i<4;i++){m=shape(g,new THREE.IcosahedronGeometry(.045+i*.008,0),i%2?0xe4c789:c,.8);m.position.set(Math.sin(i*2.4)*.07,i*.07-.1,Math.cos(i*2.4)*.07);}break;
    case "fire":
      m=shape(g,new THREE.OctahedronGeometry(.19),c);m.scale.set(.8,1.3,.8);
      shape(g,new THREE.OctahedronGeometry(.09),0xfff0b0).position.y=.12;break;
    case "seal":
      shape(g,new THREE.TorusGeometry(.13,.035,5,12),c).rotation.x=Math.PI/2;
      shape(g,new THREE.OctahedronGeometry(.07),0xffdbbd);break;
    case "spark":
      shape(g,new THREE.OctahedronGeometry(.12),c).scale.y=2;
      shape(g,new THREE.OctahedronGeometry(.055),0xfff5cf).scale.y=2.6;break;
    case "thread":
      for(let i=0;i<3;i++){m=shape(g,new THREE.TorusGeometry(.10,.023,4,10),c);m.rotation.x=Math.PI/2;m.position.y=i*.11-.11;}break;
    case "crystal":
      m=shape(g,new THREE.OctahedronGeometry(.15),c);m.scale.set(.7,1.65,.7);break;
    case "feather":
      m=shape(g,new THREE.ConeGeometry(.10,.40,3),c);m.scale.x=.65;
      for(const x of [-.075,.075]){m=shape(g,new THREE.ConeGeometry(.065,.25,3),0xf7e7ff);m.position.set(x,-.09,0);m.rotation.z=x<0?-.34:.34;}break;
  }
  if(p.legendary)shape(g,new THREE.TorusGeometry(.20,.025,5,12),0xffd080).rotation.x=Math.PI/2;
  g.scale.setScalar(p.size);return g;
}
function destination(shot,enemies,secondary=false){
  const p=secondary?shot.secondary:shot.to,id=secondary?shot.secondary?.targetId:shot.targetId;
  const enemy=enemies.get(id);
  return enemy?{x:enemy.position.x,y:.39,z:enemy.position.z}:point(p,.39);
}
export class AttackEffects{
 constructor(parent){this.parent=parent;this.active=[];this.free=[];this.seen=new WeakSet();this.bindings=[];}
 clear(){for(const fx of [...this.active,...this.free])dispose(fx.group);for(const b of this.bindings)dispose(b.group);this.active=[];this.free=[];this.bindings=[];this.seen=new WeakSet();}
 release(fx){fx.group.removeFromParent();if(this.free.length<24)this.free.push(fx);else dispose(fx.group);}
 acquire(p,secondary){
  const key=[p.kind,p.color,p.size,p.legendary,!!secondary].join("|"),idx=this.free.findIndex(x=>x.key===key);
  if(idx>=0){const fx=this.free.splice(idx,1)[0];this.parent.add(fx.group);return fx;}
  const group=new THREE.Group();this.parent.add(group);const isBeam=p.kind==="beam",body=isBeam?null:projectile(p);if(body)group.add(body);
  const trail=isBeam?[beam(group,p.color,.42),beam(group,0xfff7e1,.92)]:Array.from({length:4},(_,i)=>beam(group,p.color,.56-i*.11));
  const impact=shape(group,new THREE.RingGeometry(.10,.17,24),p.color,.85);impact.rotation.x=-Math.PI/2;
  const inner=shape(group,new THREE.RingGeometry(.045,.065,20),p.color,.65);inner.rotation.x=-Math.PI/2;
  const spec=impactStyle(p.kind),stain=shape(group,new THREE.CircleGeometry(.20,17),spec.stain,.19);stain.rotation.x=-Math.PI/2;
  const flash=shape(group,new THREE.IcosahedronGeometry(.18,0),0xffedc1,.55);
  const fragments=Array.from({length:spec.count+(p.legendary?3:0)},(_,i)=>{const geo=["poison","water"].includes(p.kind)?new THREE.SphereGeometry(.035+i%3*.009,6,4):new THREE.OctahedronGeometry(.032+i%3*.012);return shape(group,geo,i%3===0&&p.kind==="fire"?0xffe4a0:p.color,.85);});
  const chain=secondary?beam(group,p.color,.85):null;
  return {key,group,body,trail,impact,inner,stain,flash,fragments,chain,spec};
 }
 ingest(shots,now,enemies,onFire){
  for(const shot of shots){if(this.seen.has(shot))continue;this.seen.add(shot);onFire?.(shot.towerId,now,shot.to);
   const p=attackProfile(shot),fx=this.acquire(p,shot.secondary);
   Object.assign(fx,{shot,p,start:point(shot.from,p.muzzle),target:destination(shot,enemies),started:now,arrived:false});
   fx.group.traverse(o=>{if(o.isMesh){o.visible=false;o.material.opacity=o.userData.alpha??1;}});if(fx.body){fx.body.visible=true;fx.body.traverse(o=>{if(o.isMesh)o.visible=true;});}
   this.active.push(fx);if(this.active.length>72)this.release(this.active.shift());
  }
 }
 bind(pieces,result,now,color=0xe7c47b){
  if(!pieces?.length||!result)return;
  const group=new THREE.Group();this.parent.add(group);
  const target=point(result,.55),streams=pieces.slice(1).map(p=>({from:point(p,.65),tail:beam(group,color,.60),spark:shape(group,new THREE.OctahedronGeometry(.085),color,.90)}));
  const ring=shape(group,new THREE.RingGeometry(.22,.26,28),color,.85);ring.rotation.x=-Math.PI/2;ring.position.set(target.x,.17,target.z);
  const sparks=Array.from({length:9},()=>shape(group,new THREE.OctahedronGeometry(.055),color,.8));
  this.bindings.push({group,target,streams,ring,sparks,started:now});if(this.bindings.length>5)dispose(this.bindings.shift().group);
 }
 animate(now,enemies,reduced=false,detail=true){
  for(let i=this.active.length-1;i>=0;i--){
   const fx=this.active[i],{shot,p,start,body,trail,impact,inner,stain,flash,fragments,chain,spec}=fx;
   const travel=reduced?.045:p.travel,age=Math.max(0,(now-fx.started)/1000),life=reduced?.14:spec.life,duration=travel+life;
   if(age>=duration){this.release(fx);this.active.splice(i,1);continue;}
   const progress=clamp01(age/travel),after=Math.max(0,age-travel),ip=clamp01(after/life),fade=1-ip;
   if(!fx.arrived){fx.target=destination(shot,enemies);if(progress===1)fx.arrived=true;}
   const target=fx.target,hit=progress===1;
   if(body){
    const pos=projectilePoint(start,target,progress,p.arc),prev=projectilePoint(start,target,Math.max(0,progress-.045),p.arc);
    body.position.set(pos.x,pos.y,pos.z);const dir=vector(pos).sub(vector(prev));if(dir.lengthSq()>.000001)body.quaternion.setFromUnitVectors(up,dir.normalize());body.visible=!hit;
    body.scale.setScalar(p.size*(.84+.16*smooth(progress)));
    trail.forEach((m,j)=>{const a=progress-j*.10,b=progress-(j+1)*.10;m.visible=!hit&&!reduced&&progress>j*.10&&(detail||j<2);if(m.visible){stretch(m,projectilePoint(start,target,Math.max(0,a),p.arc),projectilePoint(start,target,Math.max(0,b),p.arc),(.036-j*.006)*p.size);m.material.opacity=(m.userData.alpha??1)*Math.min(1,progress*5);}});
   }else{
    const beamFade=clamp01(1-age/(travel+.07));trail.forEach((m,j)=>{m.visible=beamFade>0;stretch(m,start,target,(j===0?.057:.018)*p.size*(.65+.35*beamFade));m.material.opacity=(m.userData.alpha??1)*beamFade;});
   }
   impact.visible=hit;impact.position.set(target.x,.135,target.z);impact.scale.setScalar((1+smooth(ip)*2.0)*p.size);impact.material.opacity=.68*fade;
   inner.visible=hit&&!reduced&&detail;inner.position.set(target.x,.14,target.z);inner.scale.setScalar((1+smooth(ip)*3.2)*p.size);inner.material.opacity=.55*fade;
   stain.visible=hit&&!reduced&&detail;stain.position.set(target.x,.119,target.z);stain.scale.setScalar((.6+smooth(ip)*1.4)*p.size);stain.material.opacity=.20*fade*fade;
   flash.visible=hit&&ip<.25&&!reduced;flash.position.set(target.x,.39,target.z);flash.scale.setScalar(p.size*(.65+ip*2.4));flash.material.opacity=.65*clamp01(1-ip*4);
   fragments.forEach((m,j)=>{m.visible=hit&&!reduced&&(detail||j<3);if(!m.visible)return;const a=j*2.399963,rad=spec.spread*(.45+(j%4)*.13)*smooth(ip)*p.size;const y=Math.max(.14,.39+Math.sin(Math.PI*ip)*spec.gravity*.38-(ip*.22));m.position.set(target.x+Math.cos(a)*rad,y,target.z+Math.sin(a)*rad);m.rotation.set(ip*4+j,ip*3,j*.5);m.scale.setScalar(.5+.5*fade);m.material.opacity=.85*fade;});
   if(chain){chain.visible=hit&&ip<.55;stretch(chain,target,destination(shot,enemies,true),.030*p.size);chain.material.opacity=.8*clamp01(1-ip/.55);}
  }
  for(let i=this.bindings.length-1;i>=0;i--){const b=this.bindings[i],p=clamp01((now-b.started)/(reduced?120:620));if(p>=1){dispose(b.group);this.bindings.splice(i,1);continue;}
   const q=smooth(clamp01(p*1.8));for(const s of b.streams){const pos=projectilePoint(s.from,b.target,q,.38);s.spark.position.set(pos.x,pos.y,pos.z);s.spark.visible=!reduced&&q<1;s.tail.visible=!reduced&&q<1;stretch(s.tail,projectilePoint(s.from,b.target,Math.max(0,q-.17),.38),pos,.025);s.tail.material.opacity=.65*(1-q);}
   const burst=clamp01((p-.35)/.65);b.ring.scale.setScalar(.65+burst*1.8);b.ring.material.opacity=(1-burst)*.75;b.sparks.forEach((m,j)=>{const a=j*2.4;m.visible=!reduced&&p>.35;m.position.set(b.target.x+Math.cos(a)*burst*.46,.35+Math.sin(Math.PI*burst)*.65,b.target.z+Math.sin(a)*burst*.46);m.material.opacity=(1-burst)*.8;});
  }
 }
}

export function prepareTowerMotion(root){
 const parts=[];root.traverse(o=>{const kind=o.userData.atlasMotion;if(!kind)return;const mat=o.material;
 parts.push({o,kind,x:o.position.x,y:o.position.y,z:o.position.z,rx:o.rotation.x,ry:o.rotation.y,rz:o.rotation.z,sx:o.scale.x,sy:o.scale.y,sz:o.scale.z,emissive:mat?.emissiveIntensity??0,opacity:mat?.opacity??1,phase:o.userData.phase??parts.length*.37,side:o.userData.side??1});});
 const core=root.userData.motionCore;root.userData.motionParts=parts;root.userData.firedAt=-Infinity;root.userData.motionYaw=core?.rotation.y??0;
 if(core)root.userData.coreRest={x:core.position.x,y:core.position.y,z:core.position.z,sx:core.scale.x,sy:core.scale.y,sz:core.scale.z,rx:core.rotation.x,ry:core.rotation.y,rz:core.rotation.z};
}
export function animateTower(root,now,reduced=false,context={}){
 const u=root.userData,core=u.motionCore,rest=u.coreRest,family=u.motionFamily??"paper",grade=u.motionGrade??1,stage=u.motionStage??0;
 const t=now*.001+(u.id??0)*.631,age=(now-u.firedAt)/1000,interval=context.interval??u.motionInterval??.9;
 const pose=towerPose(family,grade,stage,interval,t,age,context.cooldown,!!context.target,reduced),{idle,charge,kick,settle,heat,phase}=pose;
 const power=pose.power??1,aim=context.target??(age<.28?u.lastTarget:null),dt=context.dt??.016;
 if(core&&rest){
  if(aim&&!reduced&&!["area","pulse","boost","vision","curse"].includes(u.motionPower)){const angle=Math.atan2(aim.x-(u.tile?.x??0),aim.z-(u.tile?.z??0));u.motionYaw=angleStep(u.motionYaw,angle+(["bird","kite","phoenix"].includes(family)?Math.PI:0),dt);}
  else if(!reduced)u.motionYaw=angleStep(u.motionYaw,rest.ry,dt,2);
  else u.motionYaw=rest.ry;
  core.position.set(rest.x,rest.y,rest.z);core.rotation.set(rest.rx,u.motionYaw,rest.rz);core.scale.set(rest.sx,rest.sy,rest.sz);
  const sway=idle*.38;
  if(["coal","furnace","lantern"].includes(family)){core.position.y+=idle*.35-.035*charge+.065*kick-.024*settle;core.scale.set(rest.sx*(1+.055*charge-.055*kick),rest.sy*(1-.085*charge+.10*kick),rest.sz*(1+.055*charge-.055*kick));}
  else if(["water","font","tide"].includes(family)){core.position.y+=idle*.45;core.rotation.x+=-.12*charge+.18*kick;}
  else if(["feather","quill","bird","kite","phoenix","frost"].includes(family)){core.rotation.x+=sway-.10*charge+.14*kick;core.position.y+=idle*.30;}
  else if(["paper","book"].includes(family)){core.rotation.x+=-.06*charge+.09*kick;core.position.y+=idle*.18;}
  else if(family==="guardian"){core.rotation.x+=-.10*charge+.16*kick;}
 }
 for(const m of u.motionParts??[]){
  const {o,kind}=m,s=reduced?0:Math.sin(phase*2+m.phase),w=reduced?0:Math.sin(phase*3+m.phase);
  o.position.set(m.x,m.y,m.z);o.rotation.set(m.rx,m.ry,m.rz);o.scale.set(m.sx,m.sy,m.sz);
  if(o.material?.emissive)o.material.emissiveIntensity=m.emissive;
  if(o.material?.transparent)o.material.opacity=m.opacity;
  if(reduced)continue;
  switch(kind){
   case "recoil":o.position.y-=.08*kick;o.position.z-=.08*kick;break;
   case "page":o.rotation.z+=.18*s+.48*charge-1.02*kick+.16*settle;o.rotation.x+=.04*w;break;
   case "rune":o.position.y+=idle*.7+.16*charge+.22*kick;o.rotation.y+=phase;o.scale.multiplyScalar(.75+.45*heat);break;
   case "quill":o.rotation.z+=s*.12-.35*charge+.52*kick-.10*settle;o.rotation.x+=.12*charge-.18*kick;break;
   case "vane":o.rotation.x+=m.side*(.15*s+.27*charge-.46*kick);o.rotation.y+=m.side*.09*w;break;
   case "float":o.position.y+=s*.045*power+.07*charge+.09*kick;o.rotation.y+=phase*.55;break;
   case "vessel":o.rotation.x+=-.16*charge+.24*kick;o.scale.y*=1-.055*charge+.055*kick;break;
   case "liquid":o.scale.y*=1+.10*s+.19*charge-.23*kick;o.scale.x*=1-.05*s-.09*charge+.11*kick;o.scale.z*=1-.05*s-.09*charge+.11*kick;o.material.emissiveIntensity=m.emissive+heat*.45;break;
   case "bubble":{const p=(t*.65+m.phase)%1;o.position.y=m.y+(p-.5)*.18;o.position.x=m.x+.025*Math.sin(p*7+m.phase);o.scale.multiplyScalar((.65+.4*Math.sin(p*Math.PI))*(1+.4*charge));break;}
   case "vapor":{const p=(t*.40+m.phase)%1;o.position.y=m.y+p*.23;o.position.x=m.x+.08*Math.sin(p*4+m.phase);o.scale.multiplyScalar(.55+p*.9);o.material.opacity=m.opacity*(1-p)*(.5+heat);break;}
   case "flame":o.scale.y*=1+s*.18+.4*charge+.55*kick;o.scale.x*=1-s*.09-.14*charge+.2*kick;if(o.material?.emissive)o.material.emissiveIntensity=m.emissive+heat*.65;break;
   case "coalChunk":o.position.y+=idle*.45+.025*s+.06*kick;o.rotation.z+=.045*s+.09*kick;break;
   case "emberVein":o.material.emissiveIntensity=.22+heat*1.65;break;
   case "emberParticle":{const p=(t*(.55+heat*.22)+m.phase)%1;o.position.y=m.y+p*(.22+.23*kick);o.position.x=m.x+.09*Math.sin(p*5+m.phase);o.position.z=m.z+.08*Math.cos(p*4+m.phase);o.scale.multiplyScalar((1-p)*(.6+heat*.9));o.material.opacity=m.opacity*(1-p);break;}
   case "stamp":o.position.y+=.055*s+.16*charge-.135*kick+.035*settle;break;
   case "sealGlow":o.scale.multiplyScalar(1+.1*charge+.19*kick);o.material.emissiveIntensity=.12+heat*.85;break;
   case "needle":o.rotation.y+=phase*.6+kick*.5;break;
   case "spool":o.rotation.y+=phase*1.5+charge*.6+kick*1.0;break;
   case "lens":o.rotation.y+=s*.12+.12*charge;o.scale.multiplyScalar(1+charge*.07+kick*.13);if(o.material?.emissive)o.material.emissiveIntensity=m.emissive+heat*.72;break;
   case "crystal":o.rotation.y+=phase*.55;o.position.y+=s*.05+.05*charge;o.scale.multiplyScalar(1+kick*.1);break;
   case "birdBody":o.position.y+=idle*.55+.05*kick;break;
   case "wing":o.rotation.z+=m.side*(.12*s+.48*charge-.58*kick+.18*settle);break;
   case "orbit":o.rotation.z+=s*.16;o.rotation.y+=phase*.42;break;
   case "waterBody":o.position.y+=idle*.55;o.scale.y*=1+.11*s-.21*charge+.35*kick;o.scale.x*=1-.05*s+.13*charge-.14*kick;o.scale.z*=1-.05*s+.13*charge-.14*kick;break;
   case "waterHighlight":o.position.y+=idle*.55;o.position.x+=.02*s;break;
   case "waterOrbit":o.rotation.z+=phase*.68+m.phase;o.rotation.y+=s*.35;o.scale.multiplyScalar(1+.08*charge+.17*kick);break;
   case "waterBead":o.position.x=Math.cos(phase*2+m.phase)*.30;o.position.z=Math.sin(phase*2+m.phase)*.30;o.position.y+=.06*w;break;
   case "hourglass":o.rotation.z+=.065*s-.13*charge+.23*kick;break;
   case "sandGrain":{const p=(t*.7+m.phase)%1;o.position.y=m.y-.22*p;o.position.x=.018*Math.sin(p*15+m.phase);o.scale.multiplyScalar(.8+.3*charge);break;}
   case "arm":o.rotation.x+=-.10*charge+.32*kick;o.rotation.z+=m.side*.06*s;break;
  }
 }
 // A binding is a visual-only arrival, applied to the core, never the collision footprint.
 if(core&&rest&&Number.isFinite(u.boundAt)&&!reduced){const p=clamp01((now-u.boundAt)/460);if(p<1){const b=smooth(p),overshoot=1+.10*Math.sin(p*Math.PI*2)*(1-p);core.scale.multiplyScalar((.4+.6*b)*overshoot);core.position.y+=.28*Math.sin(p*Math.PI);core.rotation.y+=Math.PI*2*(1-b);}}
}
