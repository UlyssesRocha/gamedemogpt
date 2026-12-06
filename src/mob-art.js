import * as THREE from "three";
import { MOB_STATUS, activeMobStatuses, statusTime } from "./mob-status.js?v=29";

// Five gameplay categories use distinct silhouettes and health-bar colours.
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
      visuals[id]=makeStatusVisual(id,root.userData.variant==="boss");
      root.add(visuals[id]);
    }
  }
  for(const [id,g] of Object.entries(visuals)){
    g.visible=active.includes(id);
    g.rotation.y=reduced||id==="freeze"||id==="slow"?0:time*.001*(id==="stun"?2.2:.9);
  }
}
export function makeMob(variant="blot",categoryColor=0x66d9a6){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  switch(variant){
    case "boss":{
      // Crowned ink construct: taller than ordinary mobs but narrow enough for a tile.
      orb(body,.35,0x30233e,0,.38,0,1.05,1.02,1.05);
      orb(body,.23,0x704464,0,.61,0,1,.92,1);
      eyes(body,.53,-.30,.12);
      orb(body,.105,0xffc45e,0,.36,-.32);
      mesh(body,new THREE.CylinderGeometry(.26,.23,.10,8),0xc49648,0,.79,0);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        const spike=mesh(body,new THREE.ConeGeometry(.085,.23,4),0xf1c16a,Math.cos(a)*.22,.94,Math.sin(a)*.22);
        spike.rotation.z=-Math.cos(a)*.18;spike.rotation.x=Math.sin(a)*.18;
      }
      for(const side of [-1,1]){
        const plate=moving(body,new THREE.BoxGeometry(.13,.23,.33),0xb78d50,side*.32,.40,0,"shell");plate.rotation.z=side*.19;
      }
      const halo=moving(body,new THREE.TorusGeometry(.36,.018,5,24),0xe9b65a,0,.13,0,"bossHalo");halo.rotation.x=Math.PI/2;
      break;
    }
    case "crawler":
      orb(body,.25,dark,0,.27,0,1.1,.75,1.3);orb(body,.19,edge,0,.27,-.21);
      eyes(body,.31,-.37,.075);
      for(let i=0;i<3;i++)for(const side of [-1,1]){
        const leg=moving(body,new THREE.BoxGeometry(.28,.065,.075),edge,side*.26,.12,i*.17-.17,"leg");
        leg.rotation.z=side*.28;leg.rotation.y=side*(i-1)*.42;
      }break;
    case "wisp":
      orb(body,.25,0x564e87,0,.44,0,.85,1.15,.85);
      const tail=moving(body,new THREE.ConeGeometry(.17,.43,5),dark,0,.24,.10,"tail");tail.rotation.z=Math.PI;
      eyes(body,.46,-.19,.075);
      orb(body,.075,0xc29de9,0,.74,0);break;
    case "scarab":
      orb(body,.28,dark,0,.24,0,1,.66,1.3);
      for(const side of [-1,1]){
        const shell=moving(body,new THREE.BoxGeometry(.24,.11,.44),0xc0a276,side*.13,.39,.06,"shell");
        shell.rotation.z=side*.24; shell.rotation.y=side*.09;
        for(let i=0;i<2;i++){const leg=moving(body,new THREE.BoxGeometry(.19,.055,.07),edge,side*.30,.11,i*.22-.09,"leg");leg.rotation.z=side*.3;}
      }
      orb(body,.16,edge,0,.26,-.28);eyes(body,.3,-.40,.065);break;
    case "serpent":
      for(let i=0;i<4;i++){const seg=orb(body,.19-i*.023,i%2?edge:dark,0,.21-i*.026,-.23+i*.18,1,.9,1.25);seg.userData.motion="snake";}
      eyes(body,.29,-.40,.07);break;
    default:
      orb(body,.31,dark,0,.30,0,1,.98,1);
      orb(body,.12,edge,.10,.53,.04);eyes(body,.35,-.25);
      break;
  }
  const boss=variant==="boss";
  const bar=mesh(root,new THREE.BoxGeometry(boss?.86:.64,boss?.065:.045,.055),categoryColor,0,boss?1.19:.88,0);
  root.userData.healthBar=bar;root.userData.body=body;root.userData.variant=variant;
  root.userData.statusVisuals={};
  root.userData.parts=[];
  body.traverse(o=>{if(o.userData.motion)root.userData.parts.push({o,kind:o.userData.motion,x:o.position.x,y:o.position.y,z:o.position.z,rx:o.rotation.x,ry:o.rotation.y,rz:o.rotation.z});});
  return root;
}
export function animateMob(root,e,route,time,reduced=false){
  const body=root.userData.body,kind=root.userData.variant;
  const i=Math.min(Math.max(0,Math.floor(e.progress)),Math.max(0,route.length-2)),a=route[i],b=route[i+1];
  // The authored face points along local -Z.
  if(a&&b)body.rotation.y=Math.atan2(a.x-b.x,a.z-b.z);
  const immobilised=statusTime(e,"freeze")>0||statusTime(e,"stun")>0;
  const still=reduced||immobilised;
  const t=time*.001+(e.id??0)*.71, s=still?0:Math.sin(t*(kind==="crawler"?14:kind==="wisp"?4:10));
  animateStatuses(root,e,time,reduced);
  body.position.y=kind==="wisp"?.09+s*.07:kind==="blot"?Math.abs(s)*.06:Math.abs(s)*.025;
  body.scale.set(kind==="blot"?1-s*.07:1,kind==="blot"?1+s*.10:1,kind==="blot"?1-s*.07:1);
  for(let j=0;j<root.userData.parts.length;j++){
    const p=root.userData.parts[j],v=still?0:Math.sin(t*12+j*1.5);
    p.o.position.set(p.x,p.y,p.z);p.o.rotation.set(p.rx,p.ry,p.rz);
    if(p.kind==="leg")p.o.rotation.y+=v*.35;
    if(p.kind==="shell")p.o.rotation.z+=v*.045;
    if(p.kind==="tail")p.o.rotation.x+=v*.12;
    if(p.kind==="snake")p.o.position.x+=v*.075*(j/3);
    if(p.kind==="bossHalo")p.o.rotation.z+=still?0:t*.65;
  }
}
