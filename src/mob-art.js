import { inkModels } from "./ink-models.js?v=inkskills1";
import { animateOpeningMob } from "./opening-motion.js";
import { batchDetails } from "./atelier.js";
import * as THREE from "three";
import { POLISHED_MOBS, buildPolishedMob } from "./mob-models.js?v=opening1";
import { MOB_STATUS, activeMobStatuses, statusTime } from "./mob-status.js?v=40";
import { makeMobOverhead } from "./mob-overhead.js?v=inkskills1";

// Five gameplay categories use distinct silhouettes and tier accents.
const dark=0x292640,edge=0x4c436c,eye=0xf3c7f4;
function mesh(g,geo,c,x,y,z){
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:c,roughness:.78,flatShading:true}));
  m.position.set(x,y,z);g.add(m);return m;
}
function orb(g,r,c,x,y,z,sx=1,sy=1,sz=1){
  const m=mesh(g,new THREE.IcosahedronGeometry(r,0),c,x,y,z);m.scale.set(sx,sy,sz);return m;
}
function eyes(g,y,z,spacing=.11){
  for(const x of [-spacing,spacing])orb(g,.052,eye,x,y,z);
}
function moving(g,geo,c,x,y,z,kind){
  const m=mesh(g,geo,c,x,y,z);m.userData.motion=kind;return m;
}
// Status visuals are separate from the animated creature body and are not
// raycast targets. Their meshes are created only on first use.
function statusMesh(group,geometry,color,x,y,z,opacity=1){
  const m=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1}));
  m.position.set(x,y,z);m.raycast=()=>{};group.add(m);return m;
}
function statusRing(group,r,color,y){
  const m=statusMesh(group,new THREE.TorusGeometry(r,.018,5,24),color,0,y,0,.82);
  m.rotation.x=Math.PI/2;return m;
}
function makeStatusVisual(id,boss){
  const g=new THREE.Group(),c=MOB_STATUS[id].color,h=boss?.76:.48,r=boss?.43:.33;
  if(id==="slow"){
    statusRing(g,r,c,.06);statusRing(g,r*.79,c,.09);
  }else if(id==="freeze"){
    statusRing(g,r+.035,c,.07);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      const crystal=statusMesh(g,new THREE.OctahedronGeometry(.125),c,Math.cos(a)*r,.22+(i%2)*.08,Math.sin(a)*r,.83);
      crystal.scale.set(.65,2.0,.65);crystal.rotation.z=Math.sin(a)*.3;
    }
  }else if(id==="stun"){
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3;
      statusMesh(g,new THREE.OctahedronGeometry(.075),c,Math.cos(a)*r,h+.15,Math.sin(a)*r);
    }
  }else if(id==="burn"){
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3;
      const flame=statusMesh(g,new THREE.ConeGeometry(.085,.30,5),c,Math.cos(a)*r,.29,Math.sin(a)*r,.9);
      flame.rotation.z=Math.cos(a)*.2;
    }
  }else if(id==="corrosion"){
    statusRing(g,r+.05,c,.035);
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3+.5;
      const drip=statusMesh(g,new THREE.IcosahedronGeometry(.065,0),c,Math.cos(a)*r,h*.5,Math.sin(a)*r,.9);
      drip.scale.y=1.6;
    }
  }
  return g;
}
function animateStatuses(root,enemy,time,reduced){
  const visuals=root.userData.statusVisuals,active=activeMobStatuses(enemy);
  for(const id of active){
    if(!visuals[id]){
      visuals[id]=makeStatusVisual(id,root.userData.boss);
      root.add(visuals[id]);
    }
  }
  for(const [id,g] of Object.entries(visuals)){
    g.visible=active.includes(id);
    g.rotation.y=reduced||id==="freeze"||id==="slow"?0:time*.001*(id==="stun"?2.2:.9);
  }
}
export function makeMob(variant="blot",categoryColor=0x66d9a6,tier=1,boss=["boss","scribe","unwritten"].includes(variant)){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  tier=Math.max(1,Math.min(4,tier??1));
  const opening=["blot","crawler","wisp"].includes(variant);
  root.userData.opening=opening;
  if(Object.hasOwn(inkModels,variant))inkModels[variant](body);
  else if(POLISHED_MOBS.includes(variant))buildPolishedMob(body,variant,tier);
  else switch(variant){
    case "serpent":
      for(let i=0;i<4;i++){const seg=orb(body,.19-i*.023,i%2?edge:dark,0,.21-i*.026,-.23+i*.18,1,.9,1.25);seg.userData.motion="snake";}
      eyes(body,.29,-.40,.07);break;
    default:
      orb(body,.31,dark,0,.30,0,1,.98,1);
      orb(body,.12,edge,.10,.53,.04);eyes(body,.35,-.25);
      break;
  }
  // Tier attachment pass reuses the base rig, with independently owned materials.
  const size=1+(tier-1)*.12, hue=[0,0,.075,-.11,.17][tier];
  if(tier>1&&!opening){
    body.traverse(o=>{if(o.isMesh&&o.material?.color){
      o.material.color.offsetHSL(hue,.07,.025*(tier-1));
      if(o.material.emissive?.getHex()){o.material.emissive.offsetHSL(hue,.08,.025);o.material.emissiveIntensity*=1+.25*(tier-1);}
    }});
    const glow=new THREE.Color(categoryColor).offsetHSL(hue,.12,.09);
    for(let i=0;i<(tier-1)*2;i++){
      const angle=i*Math.PI*2/((tier-1)*2);
      const spike=mesh(body,new THREE.OctahedronGeometry(.045+.012*tier),glow,Math.cos(angle)*.23,boss?.63:.34,Math.sin(angle)*.23);
      spike.material.emissive.copy(glow);spike.material.emissiveIntensity=.35+.15*tier;
      spike.scale.set(.55,1.35,.55);spike.rotation.z=Math.sin(angle)*.35;
    }
  }
  batchDetails(body);
  body.scale.setScalar(size);root.userData.visualSize=size;root.userData.boss=boss;root.userData.tier=tier;
  // The lifecycle already gates healthBar visibility during spawn and retirement.
  // Keep that reference as the entire overhead group so statuses follow the same lifecycle.
  root.userData.healthBar=makeMobOverhead(root,boss,size);root.userData.body=body;root.userData.variant=variant;
  root.userData.statusVisuals={};
  root.userData.parts=[];
  body.traverse(o=>{if(o.userData.motion)root.userData.parts.push({o,kind:o.userData.motion,x:o.position.x,y:o.position.y,z:o.position.z,rx:o.rotation.x,ry:o.rotation.y,rz:o.rotation.z});});
  return root;
}
export function animateMob(root,e,route,time,reduced=false,pose=e){
  const body=root.userData.body,kind=root.userData.variant;
  const i=Math.min(Math.max(0,Math.floor(e.progress)),Math.max(0,route.length-2)),a=route[i],b=route[i+1];
  // The authored face points along local -Z.
  // Feed the actual movement vector into the lifecycle's smooth turn.
  const segment=e.crossing??e.walk;
  if(segment)body.rotation.y=Math.atan2(-segment.dx,-segment.dz);
  else if(e.flying&&Number.isFinite(e.heading))body.rotation.y=e.heading;
  else if(a&&b)body.rotation.y=Math.atan2(a.x-b.x,a.z-b.z);
  const immobilised=statusTime(e,"freeze")>0||statusTime(e,"stun")>0;
  const still=reduced||immobilised;
  animateStatuses(root,e,time,reduced);
  if(root.userData.opening){
    body.scale.setScalar(root.userData.visualSize);
    body.position.y=0;
    animateOpeningMob(root.userData,pose,time,reduced,immobilised);
    return;
  }
  const t=time*.001+(e.id??0)*.71, s=still?0:Math.sin(t*10);
  const floating=["moth","scribe","revenant","mirror","unwritten"].includes(kind);
  body.position.y=floating?.09+s*.055:kind==="burrower"?-.04+Math.abs(s)*.035:Math.abs(s)*.025;
  // Every ink creature has a soft, liquid pulse underneath its normal locomotion.
  const squash=kind==="boss"?.027:kind==="serpent"?.045:.032;
  const size=root.userData.visualSize??1;body.scale.set(size*(1-s*squash),size*(1+s*squash*1.3),size*(1-s*squash));
  for(let j=0;j<root.userData.parts.length;j++){
    const p=root.userData.parts[j],v=still?0:Math.sin(t*12+j*1.5);
    p.o.position.set(p.x,p.y,p.z);p.o.rotation.set(p.rx,p.ry,p.rz);
    if(p.kind==="leg")p.o.rotation.y+=v*.35;
    if(p.kind==="shell")p.o.rotation.z+=v*.045;
    if(p.kind==="tail")p.o.rotation.x+=v*.12;
    if(p.kind==="snake")p.o.position.x+=v*.075*(j/3);
    if(p.kind==="serpentSegment"){
      const n=p.o.userData.segment,phase=pose.progress*5.6-n*.78;
      const amp=.035+n*.008;
      if(!reduced){
        // Distance-driven waves keep the creature still when immobilised.
        p.o.position.x+=Math.sin(phase)*amp;
        p.o.position.y+=Math.cos(phase)*.014;
        p.o.rotation.y+=Math.cos(phase)*.30;
        p.o.rotation.z+=Math.sin(phase)*.12;
      }
    }
    if(p.kind==="serpentHead"&&!reduced){
      const phase=pose.progress*5.6+.9;
      p.o.position.x+=Math.sin(phase)*.035;
      p.o.rotation.y+=Math.cos(phase)*.18;
      p.o.position.y+=still?0:Math.sin(phase)*.025;
    }
    if(p.kind==="serpentDrip"){
      p.o.position.y-=still?0:(.5+.5*Math.sin(t*7))*.045;
    }
    if(p.kind==="wing")p.o.rotation.z+=(p.o.userData.side??1)*(still?0:Math.sin(t*19)*.68);
    if(p.kind==="heavyArm")p.o.rotation.x+=(p.o.userData.side??1)*(still?0:Math.sin(t*7)*.23);
    if(p.kind==="orbitShard"){p.o.position.y+=v*.045;p.o.rotation.z+=v*.16;}
    if(p.kind==="petal")p.o.rotation.z+=v*.18;
    if(p.kind==="drill")p.o.rotation.z+=still?0:t*8;
    if(p.kind==="drip")p.o.position.y-=still?0:(.5+.5*Math.sin(t*6+j))*.035;
    if(p.kind==="bossHalo")p.o.rotation.z+=still?0:t*.65;
  }
}

