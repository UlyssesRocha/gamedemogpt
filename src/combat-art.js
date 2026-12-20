import {animateMetal} from "./metal-art.js";
import * as THREE from "three";
import { attackProfile, flightPoint, projectilePoint, towerPose, angleStep, impactStyle, clamp01, smooth } from "./combat-motion.js?v=illumination1";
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
    case "paper":{
      for(const side of [-1,1]){
        const geo=new THREE.BufferGeometry();
        geo.setAttribute("position",new THREE.Float32BufferAttribute([
          0,.235,0,side*.192,-.142,.036,0,-.064,-.044,
          0,.235,0,0,-.064,-.044,0,-.22,.016],3));
        const wing=shape(g,geo,side===1?0xfff8de:c);
        wing.userData.flap=side;
      }
      break;
    }
    case "poison":
    case "ink":
      m=shape(g,new THREE.IcosahedronGeometry(.15,0),c);m.scale.y=1.5;
      shape(g,new THREE.IcosahedronGeometry(.065,0),p.kind==="poison"?0xd8f6a2:0xd9ceff).position.y=.11;break;
    case "water":
      m=shape(g,new THREE.SphereGeometry(.10,9,6),c,.88);m.scale.set(.7,2.2,.7);shape(g,new THREE.SphereGeometry(.045,6,4),0xe1f7ff,.8).position.y=.12;break;
    case "sand":
      for(let i=0;i<4;i++){m=shape(g,new THREE.IcosahedronGeometry(.045+i*.008,0),i%2?0xe4c789:c,.8);m.position.set(Math.sin(i*2.4)*.07,i*.07-.1,Math.cos(i*2.4)*.07);}break;
    case "fire":
      if(p.design==="phoenix-fold"){
        for(const side of [-1,1]){
          const wing=shape(g,new THREE.ConeGeometry(.08,.29,3),0xffce69);
          wing.position.set(side*.117,-.032,0);wing.rotation.z=-side*.93;
          wing.userData.flap=side;
        }
      }
      m=shape(g,new THREE.OctahedronGeometry(.19),c);m.scale.set(.8,1.3,.8);
      shape(g,new THREE.OctahedronGeometry(.09),0xfff0b0).position.y=.12;break;
    case "seal":
      shape(g,new THREE.CylinderGeometry(.139,.156,.046,10),c);
      shape(g,new THREE.TorusGeometry(.123,.017,5,14),0xffcd72).rotation.x=Math.PI/2;
      shape(g,new THREE.OctahedronGeometry(.07),0xffdbbd);break;
    case "spark":
      shape(g,new THREE.OctahedronGeometry(.12),c).scale.y=2;
      shape(g,new THREE.OctahedronGeometry(.055),0xfff5cf).scale.y=2.6;break;
    case "thread":
      for(const side of [-1,1]){
        m=shape(g,new THREE.TorusGeometry(.077,.018,4,12),side===1?c:0xd7ffe0);
        m.scale.y=1.6;m.position.x=side*.076;
      }break;
    case "crystal":
      m=shape(g,new THREE.OctahedronGeometry(.144),c);
      m.scale.set(.73,1.57,.73);break;
    case "feather":
      m=shape(g,new THREE.ConeGeometry(.10,.40,3),c);m.scale.x=.65;
      for(const x of [-.075,.075]){m=shape(g,new THREE.ConeGeometry(.065,.25,3),0xf7e7ff);m.position.set(x,-.09,0);m.rotation.z=x<0?-.34:.34;}break;
  }
  if(p.legendary)shape(g,new THREE.TorusGeometry(.20,.025,5,12),0xffd080).rotation.x=Math.PI/2;
  g.scale.setScalar(p.size);return g;
}
function destination(shot,enemies,secondary=false){
  const p=secondary?shot.secondary:shot.through??shot.to,id=secondary?shot.secondary?.targetId:shot.through?.id??shot.targetId;
  const enemy=enemies.get(id);
  return enemy?{x:enemy.position.x,y:enemy.position.y+.29,z:enemy.position.z}:point(p,shot.flying?.89:.39);
}
// Convert from a moving part to the local board. Race boards have their own
// rotated parents, so world coordinates would place remote shots off the page.
function emission(tower){
 const src=tower?.userData.source;
 if(!src)return null;
 const p=new THREE.Vector3();
 if(src.userData.atlasMotion==="quill")p.set(.165,.84,.05);
 else if(src.userData.atlasMotion==="flame")p.y=.25;
 for(let o=src;o&&o!==tower.parent;o=o.parent){
   o.updateMatrix();p.applyMatrix4(o.matrix);
 }
 return p;
}
function glyphGeometry(profile){
 const sides=({seal:4,spire:6,folio:4,lyre:3,plume:5,bastion:6})[profile.shape]??24;
 if(profile.shape!=="sun"&&profile.shape!=="bloom")return new THREE.RingGeometry(.112,.148,sides);
 const outline=new THREE.Shape();
 for(let i=0;i<profile.count*2;i++){
   const a=i*Math.PI/profile.count,r=i%2?.096:.18;
   outline[i?"lineTo":"moveTo"](r*Math.cos(a),r*Math.sin(a));
 }
 outline.closePath();
 const hole=new THREE.Path();hole.absarc(0,0,.071,0,Math.PI*2,true);outline.holes.push(hole);
 return new THREE.ShapeGeometry(outline);
}

// Extra impact props belong to the pooled effect. Their animation follows the
// same impact clock and fades out even if the original target disappears.
function makeControlMark(group,p){
 if(p.design==="puppet-master"){
   const bar=beam(group,0xfdd177,.93);
   const strings=[-1,0,1].map(side=>({side,line:beam(group,side?p.color:0xff7782,.94)}));
   return (target,t,visible)=>{
     bar.visible=visible;
     for(const {line} of strings)line.visible=visible;
     if(!visible)return;
     const {x,y,z}=target,raise=Math.sin(t*Math.PI),top=y+.22+.44*raise;
     const tilt=.105*Math.sin(t*Math.PI*2);
     stretch(bar,{x:x-.29,y:top-tilt,z},{x:x+.29,y:top+tilt,z},.028);
     bar.material.opacity=1-t*t;
     for(const {side,line} of strings){
       stretch(line,{x:x+side*.24,y:top+side*tilt*.83,z},
         {x:x+side*(.31-.22*raise),y:y-.12,z},.012);
       line.material.opacity=1-t*t;
     }
   };
 }
 if(p.design==="chronos-engine"){
   const hand=beam(group,0xffcf70,.98);
   const dial=shape(group,new THREE.TorusGeometry(.32,.018,5,32),p.color,.91);
   return (target,t,visible)=>{
     hand.visible=dial.visible=visible;
     if(!visible)return;
     const {x,y,z}=target,angle=smooth(t)*Math.PI*2;
     dial.position.set(x,y,z);dial.rotation.x=-Math.PI/2;
     stretch(hand,target,{x:x-.29*Math.sin(angle),y,z:z-.29*Math.cos(angle)},.023);
     dial.material.opacity=hand.material.opacity=1-t*t;
   };
 }
}

export class AttackEffects{
 constructor(parent){this.parent=parent;this.active=[];this.free=[];this.seen=new WeakSet();this.lastSerial=0;this.bindings=[];}
 clear(){for(const fx of [...this.active,...this.free])dispose(fx.group);for(const b of this.bindings)dispose(b.group);this.active=[];this.free=[];this.bindings=[];this.seen=new WeakSet();this.lastSerial=0;}
 release(fx){fx.tower=null;fx.group.removeFromParent();if(this.free.length<24)this.free.push(fx);else dispose(fx.group);}
 acquire(p,secondary){
  const key=[p.design,p.kind,p.color,p.size,p.legendary,!!secondary].join("|"),idx=this.free.findIndex(x=>x.key===key);
  if(idx>=0){const fx=this.free.splice(idx,1)[0];this.parent.add(fx.group);return fx;}
  const group=new THREE.Group();this.parent.add(group);const isBeam=p.kind==="beam",body=isBeam?null:projectile(p);if(body)group.add(body);
  const trail=isBeam?[beam(group,p.color,.42),beam(group,0xfff7e1,.92)]:Array.from({length:4},(_,i)=>beam(group,p.color,.56-i*.11));
  if(p.design==="glass-prism")for(const color of [0xffae54,0xab87ff])trail.push(beam(group,color,.72));
  const impact=shape(group,glyphGeometry(p),p.color,.85);impact.rotation.x=-Math.PI/2;
  const inner=shape(group,new THREE.RingGeometry(.045,.065,20),p.color,.65);inner.rotation.x=-Math.PI/2;
  const spec=impactStyle(p.kind),stain=shape(group,new THREE.CircleGeometry(.20,17),spec.stain,.19);stain.rotation.x=-Math.PI/2;
  const flash=shape(group,new THREE.IcosahedronGeometry(.18,0),0xffedc1,.55);
  const fragments=Array.from({length:spec.count+(p.legendary?3:0)},(_,i)=>{const geo=["poison","water"].includes(p.kind)?new THREE.SphereGeometry(.035+i%3*.009,6,4):new THREE.OctahedronGeometry(.032+i%3*.012);return shape(group,geo,i%3===0&&p.kind==="fire"?0xffe4a0:p.color,.85);});
  const chain=secondary?beam(group,p.color,.85):null;
  const controlMark=makeControlMark(group,p);
  if(controlMark)spec.life=.62;
  return {key,group,body,trail,impact,inner,stain,flash,fragments,chain,spec,controlMark};
 }
 ingest(shots,now,enemies,onFire){
  for(const shot of shots){
   // Race snapshots deserialize the same shot into new objects.
   if(this.seen.has(shot)||shot.serial!=null&&shot.serial<=this.lastSerial)continue;
   this.seen.add(shot);if(shot.serial!=null)this.lastSerial=shot.serial;
   if(shot.power==="pulse")continue; // emitted by the board as a radial wave
   const hop=shot.hop??0,summon=shot.power==="summoner";
   const tower=hop||summon?null:onFire?.(shot.towerId,now,shot.to);
   const p=attackProfile(shot),fx=this.acquire(p,shot.secondary);
   // Traps release at their planted location while their tower reacts.
   const trap=shot.power==="trap";
   const start=point(shot.from,trap?.14:summon?.43:hop?.39:p.muzzle);
   Object.assign(fx,{shot,p,start,tower:trap?null:tower,target:destination(shot,enemies),started:now,arrived:false,launched:false});
   fx.group.visible=false;
   fx.group.traverse(o=>{if(o.isMesh){o.visible=false;o.material.opacity=o.userData.alpha??1;}});
   if(fx.body)fx.body.traverse(o=>{if(o.isMesh)o.visible=true;});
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
   const travel=reduced?.045:p.travel,age=(now-fx.started)/1000-(shot.hop??0)*travel,life=reduced?.14:spec.life,duration=travel+life;
   if(age<0)continue;
   fx.group.visible=true;
   if(!fx.launched||!body){
     const previous=enemies.get(shot.sourceId)?.position;
     const origin=previous?{x:previous.x,y:previous.y+.29,z:previous.z}:emission(fx.tower);
     if(origin)Object.assign(start,origin);
     fx.launched=true;
   }
   if(age>=duration){this.release(fx);this.active.splice(i,1);continue;}
   const progress=clamp01(age/travel),after=Math.max(0,age-travel),ip=clamp01(after/life),fade=1-ip;
   if(!fx.arrived){fx.target=destination(shot,enemies);if(progress===1)fx.arrived=true;}
   const target=fx.target,hit=progress===1;
   if(body){
    body.visible=!hit&&!reduced;
    if(body.visible){
      const pos=flightPoint(start,target,progress,p);
      const next=flightPoint(start,target,Math.min(1,progress+.025),p);
      body.position.copy(pos);
      const dir=vector(next).sub(body.position);
      body.quaternion.identity();
      if(dir.lengthSq()>.000001)body.quaternion.setFromUnitVectors(up,dir.normalize());
      if(p.kind==="seal"||p.kind==="crystal")body.rotateY(progress*6);
      if(p.kind==="thread")body.rotateY(progress*9);
      if(p.kind==="paper"||p.design==="phoenix-fold")for(const part of body.children)if(part.userData.flap)
        part.rotation.y=part.userData.flap*.44*Math.sin(progress*9);
      body.scale.setScalar(p.size*(.84+.16*smooth(progress)));
    }
    trail.forEach((m,j)=>{
      const a=progress-j*.10,b=progress-(j+1)*.10;
      m.visible=body.visible&&a>0&&(detail||j<2);
      if(!m.visible)return;
      stretch(m,flightPoint(start,target,a,p),flightPoint(start,target,Math.max(0,b),p),(.036-j*.006)*p.size);
      m.material.opacity=m.userData.alpha*Math.min(1,progress*5);
    });
   }else{
    const beamFade=clamp01(1-age/(travel+.07));
    trail.forEach((m,j)=>{
      m.visible=beamFade>0&&(!reduced||j===1);
      if(!m.visible)return;
      const offset=j<2?0:(j===2?1:-1)*.104*beamFade;
      const end=offset?{...target,y:target.y+offset}:target;
      stretch(m,start,end,(j===0?.061:j===1?.018:.013)*p.size*(.65+.35*beamFade));
      m.material.opacity=m.userData.alpha*beamFade;
    });
   }
   fx.controlMark?.(target,ip,hit&&!reduced);
   impact.visible=hit;impact.rotation.z=reduced?0:ip*(p.kind==="seal"?.35:1.35);impact.position.set(target.x,.135,target.z);impact.scale.setScalar((reduced?1.2:1+smooth(ip)*2.0)*p.size);impact.material.opacity=.68*fade;
   inner.visible=hit&&!reduced&&detail;inner.position.set(target.x,.14,target.z);inner.scale.setScalar((1+smooth(ip)*3.2)*p.size);inner.material.opacity=.55*fade;
   stain.visible=hit&&!reduced&&detail;stain.position.set(target.x,.119,target.z);stain.scale.setScalar((.6+smooth(ip)*1.4)*p.size);stain.material.opacity=.20*fade*fade;
   flash.visible=hit&&ip<.25&&!reduced;flash.position.set(target.x,target.y,target.z);flash.scale.setScalar(p.size*(.65+ip*2.4));flash.material.opacity=.65*clamp01(1-ip*4);
   fragments.forEach((m,j)=>{m.visible=hit&&!reduced&&(detail||j<3);if(!m.visible)return;const a=j*2.399963,rad=spec.spread*(.45+(j%4)*.13)*smooth(ip)*p.size;const y=Math.max(.14,target.y+Math.sin(Math.PI*ip)*spec.gravity*.38-(ip*.22));m.position.set(target.x+Math.cos(a)*rad,y,target.z+Math.sin(a)*rad);m.rotation.set(ip*4+j,ip*3,j*.5);m.scale.setScalar(.5+.5*fade);m.material.opacity=.85*fade;});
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
 const art=u.signature;
 const t=now*.001+(u.id??0)*.631,age=Math.max(0,(now-u.firedAt)/1000),interval=context.interval??u.motionInterval??.9;
 const pose=towerPose(family,grade,stage,interval,t,age,context.cooldown,!!context.target,reduced);
 const {idle,charge,kick,settle,heat}=pose;
 const phase=art?t*art.tempo:pose.phase;
 if(core?.userData.metal)animateMetal(core.userData.metal,reduced?0:phase,kick);
 const follow=Number.isFinite(age)?Math.sin(age*33)*Math.exp(-age*10):0;
 const aim=age<.15&&u.lastTarget?u.lastTarget:context.target,dt=context.dt??.016;
 if(core&&rest){
  if(aim&&!reduced&&!["area","pulse","boost","vision","curse"].includes(u.motionPower)){const angle=Math.atan2(aim.x-(u.tile?.x??0),aim.z-(u.tile?.z??0));u.motionYaw=angleStep(u.motionYaw,angle,dt);}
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
   case "joint":{
    const tracks=o.userData.tracks;
    for(const axis in tracks){
      const track=tracks[axis];
      if(axis==="spinY"){o.rotation.y+=phase*track;continue;}
      if(axis==="spinZ"){o.rotation.z+=phase*track;continue;}
      if(axis==="tick"){o.rotation.z-=Math.floor(phase*track*4)*Math.PI/6;continue;}
      const [idleAmp,load,release]=track;
      const amount=idleAmp*s+load*charge+release*(kick-.29*follow);
      if(axis[0]==="r")o.rotation[axis[1]]+=amount;
      else o.position[axis]+=amount;
    }
    break;
   }
   case "cover":
    o.rotation.z+=m.side*(.038*s+.29*charge-.20*kick+.11*follow);break;
   case "messenger":
    o.position.y+=idle*.46+.086*charge+.115*kick;
    o.rotation.z=.14*s;o.rotation.x=-.14*charge+.26*kick;
    o.scale.multiplyScalar(1-.78*kick);break;
   case "seed":
    o.position.y+=.025*s+.1*charge+.105*kick;
    o.scale.multiplyScalar(1+.35*charge-.72*kick);break;
   case "bud":o.rotation.y+=phase*.44+charge*.6;o.position.y+=.018*w;break;
   case "petal":
    o.rotation.z+=.1*s+.32*charge-.64*kick-.14*follow;break;
   case "ribbon":
    o.rotation.x+=.17*s+.24*charge-.38*kick;
    o.rotation.z+=m.side*(.09*w+.26*kick-.12*follow);break;
   case "string":{
    const delay=Math.max(0,age-.021*m.phase);
    const vibration=Number.isFinite(delay)?Math.sin(delay*83)*Math.exp(-delay*9):0;
    o.rotateY(.11*s+.72*charge+1.55*vibration);break;
   }
   case "pick":
    o.position.x+=.10*s*(1-charge-kick)-.172*charge+.18*kick-.06*follow;
    o.position.z-=.045*charge;o.rotation.z=.17*s-.61*charge+.81*kick;break;
   case "brazier":o.rotation.z+=.064*s+.31*charge-.54*kick+.12*follow;break;
   case "whirlpool":o.rotation.y+=phase*1.43+.24*charge-.25*kick;break;
   case "crestDrop":
    o.position.y+=.04*s-.124*charge+.10*kick;
    o.scale.set(1+.2*charge-.5*kick,1+.1*w-.31*charge+.32*kick,1+.2*charge-.5*kick);
    o.material.emissiveIntensity=.12+.52*charge+.35*kick;break;
   case "meridian":o.rotation.y+=phase*.54;o.rotation.z+=s*.14;break;
   case "sandOrbit":{
    const angle=phase*2.6+m.phase;
    o.position.set(.34*Math.cos(angle),.18*Math.sin(angle*2),.34*Math.sin(angle));
    o.scale.multiplyScalar(.76+.32*s+.53*kick);break;
   }
   case "inkDot":{
    const angle=m.phase+phase;
    o.position.set(.16*Math.cos(angle),.57+.06*s+.13*kick,.16*Math.sin(angle));
    o.scale.multiplyScalar(.77+.31*w+.4*kick);break;
   }
   case "page":o.rotation.z+=.18*s+.59*charge+.99*kick+.31*follow;o.rotation.x+=.04*w;break;
   case "rune":o.position.y+=idle*.7+.16*charge+.22*kick;o.rotation.y+=phase;o.scale.multiplyScalar(.75+.45*heat);break;
   case "quill":o.rotation.z+=s*.16-.38*charge+.63*kick-.26*follow;o.rotation.x+=-.25*charge+.48*kick;o.position.y+=.024*w-.071*charge+.069*kick;break;
   case "vane":o.rotation.x+=m.side*(.15*s+.27*charge-.46*kick);o.rotation.y+=m.side*.09*w;break;
   case "vessel":o.rotation.x+=-.16*charge+.24*kick;o.scale.y*=1-.055*charge+.055*kick;break;
   case "liquid":o.scale.y*=1+.10*s+.19*charge-.23*kick;o.scale.x*=1-.05*s-.09*charge+.11*kick;o.scale.z*=1-.05*s-.09*charge+.11*kick;o.material.emissiveIntensity=m.emissive+heat*.45;break;
   case "bubble":{const p=(t*.65+m.phase)%1;o.position.y=m.y+(p-.5)*.18;o.position.x=m.x+.025*Math.sin(p*7+m.phase);o.scale.multiplyScalar((.65+.4*Math.sin(p*Math.PI))*(1+.4*charge));break;}
   case "flame":
    o.scale.y*=1+s*.186+.37*charge+.45*kick;
    o.scale.x*=1-s*.09-.14*charge+.19*kick;
    o.material.emissiveIntensity=m.emissive+heat*.65;break;
   case "coalChunk":o.position.y+=idle*.45+.025*s+.06*kick;o.rotation.z+=.045*s+.09*kick;break;
   case "emberVein":o.material.emissiveIntensity=.22+heat*1.65;break;
   case "emberParticle":{const p=(t*(.55+heat*.22)+m.phase)%1;o.position.y=m.y+p*(.22+.23*kick);o.position.x=m.x+.09*Math.sin(p*5+m.phase);o.position.z=m.z+.08*Math.cos(p*4+m.phase);o.scale.multiplyScalar((1-p)*(.6+heat*.9));o.material.opacity=m.opacity*(1-p);break;}
   case "stamp":o.position.y+=.032*s+.145*charge-.131*kick+.046*follow;o.position.z+=.09*kick;o.rotation.x+=.19*charge-.29*kick;break;
   case "spool":if(o.userData.axis==="z")o.rotation.z+=phase*1.5+charge*.6+kick;else o.rotation.y+=phase*1.5+charge*.6+kick;break;
   case "wing":o.rotation.z+=m.side*(.12*s+.48*charge-.58*kick+.18*settle);break;
   case "waterBody":o.position.y+=idle*.55;o.scale.y*=1+.11*s-.21*charge+.35*kick;o.scale.x*=1-.05*s+.13*charge-.14*kick;o.scale.z*=1-.05*s+.13*charge-.14*kick;break;
   case "waterBead":o.position.x=Math.cos(phase*2+m.phase)*.30;o.position.z=Math.sin(phase*2+m.phase)*.30;o.position.y+=.06*w;break;
   case "hourglass":{
    // A complete turn keeps the visible fall of the grains upright at rest.
    const cycle=(t%5.6)/5.6;
    o.rotation.z+=Math.PI*2*smooth((cycle-.8)/.2)+.042*s+.061*kick;
    o.rotation.y+=.22*Math.sin(phase);break;
   }
   case "sandGrain":{const p=(t*1.33+m.phase)%1;o.position.y=m.y-.22*p;o.position.x=.018*Math.sin(p*15+m.phase);o.scale.multiplyScalar(.8+.3*charge);break;}
  }
 }
 // A binding is a visual-only arrival, applied to the core, never the collision footprint.
 if(core&&rest&&Number.isFinite(u.boundAt)&&!reduced){const p=clamp01((now-u.boundAt)/460);if(p<1){const b=smooth(p),overshoot=1+.10*Math.sin(p*Math.PI*2)*(1-p);core.scale.multiplyScalar((.4+.6*b)*overshoot);core.position.y+=.28*Math.sin(p*Math.PI);core.rotation.y+=Math.PI*2*(1-b);}}
}
