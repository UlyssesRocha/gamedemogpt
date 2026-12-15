import { reflections, taperedTube } from "./atelier.js";
import * as THREE from "three";

// Authored modular meshes, local -Z is forward. The ink and brass use the same studio reflections as the towers.
const P={ink:0x222132,shadow:0x121320,edge:0x4b435f,jade:0x53b998,blue:0x73b7d5,violet:0x9875c9,paper:0xd8bc83,gold:0xb98a3c,amber:0xffc45e};
function part(g,geo,c,x,y,z,opt={}){
  const metal=opt.metal??(c===P.gold ? .68 : 0);
  const wet=c===P.ink||c===P.shadow||c===P.edge;
  const rough=opt.rough??(wet?.23:metal?.34:.53);
  const gloss=metal||wet||rough<.4;
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    color:c,roughness:rough,metalness:metal,flatShading:opt.flat??false,
    emissive:opt.glow??0,emissiveIntensity:opt.glow ? .65 : 0,
    envMap:gloss?reflections():null,envMapIntensity:metal?.84:.62
  }));
  m.position.set(x,y,z);g.add(m);if(opt.motion)m.userData.motion=opt.motion;return m;
}
function ball(g,c,p,s,opt={}){const detail=opt.detail??(!opt.flat&&Math.max(...s)>.15?2:1);const m=part(g,new THREE.IcosahedronGeometry(1,detail),c,...p,opt);m.scale.set(...s);return m;}
function cone(g,c,p,r,h,opt={}){return part(g,new THREE.ConeGeometry(r,h,opt.sides??6),c,...p,opt);}
function ring(g,c,p,r,t,opt={}){return part(g,new THREE.TorusGeometry(r,t,6,24),c,...p,opt);}
function link(g,c,a,b,r1,r2,opt={}){
  const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const m=part(g,new THREE.CylinderGeometry(r2,r1,v.length(),6),c,...a.map((x,i)=>(x+b[i])/2),opt);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;
}
function eye(g,x,y,z,c,r=.06){
  ball(g,P.shadow,[x,y,z],[r*1.35,r*1.1,r*.48],{rough:.7});
  const iris=ball(g,c,[x,y,z-.022],[r*.83,r*.56,r*.38],{glow:c,rough:.3});
  iris.material.emissiveIntensity=.36;
  iris.rotation.z=-Math.sign(x)*.23;
  // A vertical pupil and glint keep the eyes legible under the overhead camera.
  ball(g,P.shadow,[x,y,z-.022-r*.36],[r*.24,r*.395,r*.115],{rough:.19,detail:0});
  ball(g,0xfff6df,[x-r*.24,y+r*.23,z-.022-r*.39],[r*.22,r*.18,r*.12],{glow:0xffffff,detail:0});
}
function segmentLeg(g,side,z,c,spread=.39){
  const pivot=new THREE.Group();pivot.position.set(side*.15,.24,z);pivot.userData.motion="leg";g.add(pivot);
  const a=[0,0,0],b=[side*(spread-.15),.015,.035],d=[side*(spread-.07),-.19,.065];
  link(pivot,c,a,b,.047,.035);ball(pivot,P.edge,b,[.05,.05,.05],{detail:0});
  link(pivot,P.ink,b,d,.035,.018);ball(pivot,c,d,[.04,.025,.055],{detail:0});
}
function rune(g,c,x,y,z,r){const m=ring(g,c,[x,y,z],r,.012,{glow:c});m.rotation.x=Math.PI/2;return m;}
export const POLISHED_MOBS=Object.freeze(["blot","crawler","wisp","scarab","boss","serpent","quill","moth","wax","scribe","burrower","revenant","mirror","bloom","unwritten"]);
export function buildPolishedMob(g,id){
  switch(id){
  case "blot":{
    ball(g,P.ink,[0,.25,0],[.29,.25,.29],{detail:2,rough:.22});
    for(let i=0;i<7;i++){const a=i*2*Math.PI/7;ball(g,i%2?P.ink:0x35334d,[Math.cos(a)*.19,.115,Math.sin(a)*.19],[.135,.105,.135],{rough:.23});}
    // The rising nib of the droplet curves back over its trailing edge.
    const curl=new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,.40,.025),new THREE.Vector3(-.044,.51,.06),
      new THREE.Vector3(-.065,.60,.13),new THREE.Vector3(-.04,.65,.20)
    ]);
    const skin=taperedTube(curl,10,10,t=>.145*(1-t)**1.6+.004);
    part(g,skin,P.ink,0,0,0,{rough:.2});
    ball(g,P.jade,[-.032,.695,.214],[.025,.032,.024],{glow:P.jade});
    for(const s of [-1,1])eye(g,s*.105,.31,-.249,0x67e8be,.078);
    ball(g,P.shadow,[0,.195,-.278],[.073,.022,.018],{rough:.38});
    for(let i=0;i<3;i++)ball(g,P.jade,[.16-i*.045,.42+i*.022,.1],[.027,.038,.027],{glow:P.jade,detail:0});
    break;
  }
  case "crawler":{
    ball(g,P.ink,[0,.26,.09],[.20,.17,.29],{rough:.42});
    for(let i=0;i<4;i++){
      const z=.24-i*.12;
      ball(g,i%2?0x303558:0x384161,[0,.34,z],[.21-i*.013,.093,.096],{metal:.32,rough:.28});
      ball(g,P.blue,[0,.43,z],[.025,.014,.063],{glow:P.blue,detail:0});
    }
    ball(g,P.shadow,[0,.27,-.18],[.16,.15,.15]);
    for(const s of [-1,1]){
      for(let i=0;i<3;i++)segmentLeg(g,s,.19-i*.17,0x57667f,.34+(i===1?.04:0));
      eye(g,s*.072,.30,-.302,P.blue,.052);
      link(g,0x697c99,[s*.09,.23,-.26],[s*.145,.17,-.36],.04,.01);
      link(g,P.blue,[s*.12,.34,-.15],[s*.18,.43,-.21],.024,.006,{glow:P.blue});
    }break;
  }
  case "wisp":{
    ball(g,0x3e3266,[0,.43,0],[.22,.245,.20],{detail:2,rough:.29});
    ball(g,0x6a508e,[0,.52,.02],[.14,.19,.14],{rough:.35});
    for(const s of [-1,1]){eye(g,s*.07,.46,-.184,0xe2c6ff,.06);
      const horn=cone(g,P.violet,[s*.15,.59,.035],.085,.24,{glow:0x6346a6});horn.rotation.z=-s*.44;}
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5, tail=new THREE.Group();tail.position.set(Math.cos(a)*.11,.29,Math.sin(a)*.11);tail.userData.motion="tail";g.add(tail);
      const m=cone(tail,i%2?0x554077:P.violet,[0,-.10,.035],.075,.25,{glow:i%2?0:0x4d3285});m.rotation.x=Math.PI-.38;m.rotation.z=Math.cos(a)*.30;
    }
    ball(g,0xc6a0ef,[0,.77,0],[.045,.065,.045],{glow:0xc6a0ef,detail:0});
    break;
  }
  case "scarab":{
    ball(g,P.ink,[0,.22,.03],[.26,.16,.31]);
    for(const s of [-1,1]){
      for(let i=0;i<3;i++)segmentLeg(g,s,.20-i*.17,0x897252,.35);
      const plate=new THREE.Group();plate.position.set(s*.12,.30,.045);plate.userData.motion="shell";g.add(plate);
      ball(plate,0x786046,[0,.015,0],[.14,.12,.255],{flat:true});
      ball(plate,P.paper,[0,.055,0],[.13,.11,.244],{flat:true,rough:.81});
      for(let i=0;i<3;i++){const rib=ball(plate,i===1?P.gold:0xb99b67,[0,.125,-.14+i*.13],[.113,.022,.022],{flat:true,metal:.25});rib.rotation.y=s*.14;}
      link(plate,0xf0d49a,[0,.115,-.17],[0,.125,.18],.014,.014);
    }
    ball(g,P.shadow,[0,.24,-.24],[.15,.13,.15]);
    for(const s of [-1,1]){eye(g,s*.075,.28,-.36,P.amber,.05);link(g,P.gold,[s*.08,.20,-.31],[s*.13,.16,-.41],.035,.009,{metal:.45});}
    break;
  }
  case "serpent":{
    const rose=0xed657c, darkScale=0x282035, ridge=0x604052;
    // Overlapping tapered segments remain within a narrow silhouette.
    for(let i=0;i<7;i++){
      const k=1-i*.105,seg=new THREE.Group();
      seg.position.set(0,.14+.06*k,-.035+i*.107);
      seg.userData.motion="serpentSegment";seg.userData.segment=i;g.add(seg);
      ball(seg,darkScale,[0,0,0],[.16*k,.125*k,.115*k],{flat:true,rough:.28});
      ball(seg,0x151321,[0,-.035*k,0],[.137*k,.09*k,.112*k],{rough:.2});
      ball(seg,ridge,[0,.085*k,.012],[.13*k,.045*k,.075*k],{flat:true,rough:.35});
      for(const s of [-1,1]){
        const scale=ball(seg,i%2?0x463044:0x3b314b,[s*.115*k,.012,.014],[.048*k,.076*k,.085*k],{flat:true});
        scale.rotation.z=-s*.35;
        link(seg,rose,[s*.095*k,.052*k,-.065*k],[s*.142*k,.015,.035*k],.009*k,.005*k,{glow:rose});
      }
      const spike=cone(seg,0x30263d,[0,.138*k,.028],.045*k,.102*k,{sides:4,flat:true});spike.rotation.x=.46;
    }
    const head=new THREE.Group();head.position.set(0,.33,-.21);head.userData.motion="serpentHead";g.add(head);
    ball(head,darkScale,[0,0,0],[.185,.17,.205],{flat:true,rough:.3});
    ball(head,0x3e2b40,[0,.077,-.04],[.174,.103,.16],{flat:true});
    ball(head,P.shadow,[0,-.055,-.10],[.14,.055,.125],{rough:.25});
    ball(head,0x211a2b,[0,-.10,-.095],[.13,.042,.12],{flat:true});
    for(const s of [-1,1]){
      eye(head,s*.091,.015,-.167,rose,.067);
      const brow=ball(head,0x423043,[s*.105,.075,-.12],[.09,.051,.10],{flat:true});brow.rotation.z=s*.25;
      const horn=cone(head,0x3c293d,[s*.13,.14,.035],.064,.19,{sides:4,flat:true});horn.rotation.x=.65;horn.rotation.z=-s*.35;
      const fang=cone(head,0xf2ddc7,[s*.102,-.084,-.17],.026,.135,{sides:5});fang.rotation.x=Math.PI-.18;
      link(head,rose,[s*.15,.025,-.07],[s*.17,.07,.05],.01,.006,{glow:rose});
    }
    ball(head,rose,[0,.126,-.035],[.035,.05,.045],{flat:true,glow:rose});
    const drip=ball(head,P.ink,[0,-.15,-.19],[.024,.065,.024],{rough:.17,motion:"serpentDrip"});
    drip.userData.dripPhase=.8;
    break;
  }
  case "quill":{
    const c=0x46d6ce, bone=0xb5b9b6;
    ball(g,P.ink,[0,.29,.06],[.18,.155,.29],{flat:true});
    ball(g,0x302a40,[0,.36,-.20],[.15,.14,.19],{flat:true});
    for(const s of [-1,1]){
      eye(g,s*.081,.37,-.35,c,.055);
      link(g,bone,[s*.095,.29,-.34],[s*.095,.21,-.43],.037,.005);
      for(let j=0;j<2;j++){
        const leg=new THREE.Group();leg.position.set(s*.13,.26,j*.30-.15);leg.userData.motion="leg";g.add(leg);
        link(leg,0x454151,[0,0,0],[s*.12,-.09,.035],.065,.038);
        link(leg,P.ink,[s*.12,-.09,.035],[s*.13,-.21,-.04],.038,.026);
        for(let k=-1;k<=1;k++)link(leg,bone,[s*.13+k*.035,-.21,-.035],[s*.13+k*.035,-.23,-.105],.023,.004);
      }
      for(let j=0;j<5;j++){
        const q=cone(g,j%2?bone:0x287b83,[s*(.08+j*.008),.42-j*.023,-.13+j*.085],.052,.22-j*.012,{flat:true,sides:4,glow:j%2?0:c});
        q.rotation.x=.77;q.rotation.z=-s*.46;
      }
    }break;
  }
  case "moth":{
    const c=0xffcb7d;
    ball(g,P.ink,[0,.42,0],[.105,.12,.21],{rough:.35});
    ball(g,0x382937,[0,.48,-.16],[.10,.10,.105],{flat:true});
    for(const s of [-1,1]){
      eye(g,s*.047,.49,-.25,c,.037);
      link(g,P.edge,[s*.045,.54,-.18],[s*.11,.66,-.23],.012,.004);
      const wing=new THREE.Group();wing.position.set(s*.065,.45,.02);wing.userData.motion="wing";wing.userData.side=s;g.add(wing);
      for(let j=0;j<3;j++){
        const p=ball(wing,j===1?0xf1d4a2:0xc6a87d,[s*(.11+j*.067),.005,.035+j*.045],[.12,.022,.19-j*.018],{flat:true,rough:.76});p.rotation.y=-s*(.30+j*.16);
        link(wing,0xffe0a0,[0,.029,0],[s*(.19+j*.07),.03,.08+j*.045],.008,.003,{glow:0xe1ad58});
      }
      // Paired concentric ink markings are attached to the wing pivot.
      for(const [r,y,tint] of [[.076,.032,P.ink],[.058,.039,P.gold],[.039,.045,0x45315d],[.016,.05,c]]){
        ball(wing,tint,[s*.24,y,.107],[r,.009,r*1.18],{detail:1});
      }
      const tip=cone(wing,0xb6a087,[s*.32,0,.12],.06,.22,{sides:3});tip.rotation.z=-s*Math.PI/2;
    }break;
  }
  case "wax":{
    const c=0xff913e, wax=0xf1b774;
    ball(g,0x392634,[0,.36,0],[.27,.29,.24],{flat:true,rough:.32});
    ball(g,c,[0,.34,-.22],[.12,.14,.06],{glow:c,flat:true});
    ball(g,0x3e2b30,[0,.66,0],[.17,.16,.15],{flat:true});
    ball(g,wax,[0,.74,0],[.18,.085,.16],{rough:.25});
    for(const s of [-1,1]){
      eye(g,s*.074,.65,-.137,c,.052);
      const arm=new THREE.Group();arm.position.set(s*.25,.46,0);arm.userData.motion="heavyArm";arm.userData.side=s;g.add(arm);
      ball(arm,0x402b35,[s*.06,-.08,0],[.13,.20,.13],{flat:true});
      ball(arm,wax,[s*.06,.055,0],[.14,.075,.14],{rough:.24});
      ball(arm,0x523139,[s*.08,-.24,-.02],[.135,.105,.13],{flat:true});
      const leg=new THREE.Group();leg.position.set(s*.13,.18,0);leg.userData.motion="heavyArm";leg.userData.side=-s;g.add(leg);
      ball(leg,0x422e35,[0,-.07,.01],[.12,.14,.14],{flat:true});
      for(let j=0;j<3;j++)ball(g,wax,[s*(.16+j*.025),.49-j*.045,-.10-j*.025],[.036,.105,.033],{rough:.18,motion:"drip"});
    }
    break;
  }
  case "scribe":{
    const c=0x8591ff;
    ball(g,0x342c59,[0,.55,0],[.23,.28,.20],{flat:true});
    const hood=cone(g,0x504576,[0,.76,.025],.23,.32,{sides:5,flat:true});hood.rotation.x=-.15;
    ball(g,P.shadow,[0,.70,-.155],[.14,.15,.06],{flat:true});
    for(const s of [-1,1]){
      eye(g,s*.06,.72,-.215,c,.049);
      const sleeve=new THREE.Group();sleeve.position.set(s*.20,.55,0);sleeve.userData.motion="heavyArm";sleeve.userData.side=s;g.add(sleeve);
      ball(sleeve,0x433966,[s*.06,-.11,.015],[.13,.20,.12],{flat:true});
      for(let j=0;j<3;j++)link(sleeve,P.ink,[s*.06+j*.035-.035,-.23,-.015],[s*.08+j*.035-.035,-.27,-.085],.022,.006);
      const page=part(g,new THREE.BoxGeometry(.21,.025,.29),0xddc9a8,s*.10,.40,-.24,{rough:.9});page.rotation.x=-.40;page.rotation.z=s*.16;
      for(let j=0;j<3;j++)link(g,c,[s*.035,.43+j*.008,-.31+j*.045],[s*.145,.43+j*.008,-.31+j*.045],.007,.007,{glow:c});
      const ribbon=cone(g,0x473967,[s*.17,.29,.06],.12,.35,{sides:4,motion:"tail"});ribbon.rotation.x=Math.PI;
    }
    for(let j=0;j<5;j++){
      const a=j*Math.PI*2/5;
      link(g,P.gold,[.205*Math.cos(a),.655,.025+.205*Math.sin(a)],[0,.915,0],.013,.005);
    }
    const h=rune(g,c,0,.93,0,.22);h.userData.motion="bossHalo";break;
  }
  case "burrower":{
    const c=0xf6ae48;
    for(let i=0;i<6;i++){
      const k=1-i*.095,seg=new THREE.Group();seg.position.set(0,.14+.04*k,-.09+i*.117);seg.userData.motion="serpentSegment";seg.userData.segment=i;g.add(seg);
      ball(seg,0x322935,[0,0,0],[.18*k,.14*k,.125*k],{flat:true});
      const collar=ring(seg,0x9e7042,[0,.015,.04],.14*k,.024*k,{metal:.25});collar.rotation.z=.1;
      ball(seg,c,[0,.105*k,.01],[.07*k,.03*k,.05*k],{glow:c,flat:true});
    }
    const head=new THREE.Group();head.position.set(0,.22,-.22);head.userData.motion="serpentHead";g.add(head);
    ball(head,0x322733,[0,0,0],[.20,.18,.18],{flat:true});
    const drill=ring(head,c,[0,0,-.14],.13,.022,{glow:c});drill.userData.motion="drill";
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;link(head,0xc9a579,[Math.cos(a)*.15,Math.sin(a)*.15,-.10],[Math.cos(a)*.065,Math.sin(a)*.065,-.30],.04,.003);
    }break;
  }
  case "revenant":{
    const c=0xdce9ff;
    ball(g,0x1b2131,[0,.47,0],[.19,.23,.15],{flat:true,metal:.55});
    ball(g,0x333a4b,[0,.70,0],[.15,.14,.13],{flat:true,metal:.6});
    ball(g,c,[0,.70,-.12],[.085,.022,.025],{glow:c,flat:true});
    const shard=cone(g,0x353b4d,[0,.24,0],.15,.30,{flat:true,sides:4});shard.rotation.x=Math.PI;
    for(const s of [-1,1]){
      const shoulder=new THREE.Group();shoulder.position.set(s*.23,.55,0);shoulder.userData.motion="orbitShard";shoulder.userData.side=s;g.add(shoulder);
      ball(shoulder,0x4a5265,[0,0,0],[.14,.095,.18],{metal:.65,flat:true});
      const p=cone(shoulder,0x202736,[0,-.13,0],.09,.22,{sides:4});p.rotation.x=Math.PI;
      link(g,c,[s*.04,.46,-.14],[s*.13,.56,-.10],.009,.004,{glow:c});
    }break;
  }
  case "mirror":{
    const c=0xa6efff;
    const glass=(parent,pos,scale)=>{const m=ball(parent,0x8dcbe7,pos,scale,{flat:true,rough:.16,metal:.42});m.material.transparent=true;m.material.opacity=.70;m.material.depthWrite=false;return m;};
    glass(g,[0,.52,0],[.15,.22,.12]);glass(g,[0,.70,-.025],[.12,.13,.12]);
    for(const s of [-1,1]){
      eye(g,s*.045,.70,-.13,c,.042);
      for(let j=0;j<2;j++){const p=glass(g,[s*(.14+j*.055),.49-j*.12,.015],[.065,.16,.05]);p.rotation.z=-s*.5;p.userData.motion="orbitShard";p.userData.side=s;}
      const tail=glass(g,[s*.075,.25,.07],[.065,.18,.06]);tail.rotation.z=s*.3;tail.userData.motion="tail";
    }
    break;
  }
  case "bloom":{
    const c=0xf65eac;
    ball(g,0x302238,[0,.22,0],[.24,.17,.24],{rough:.25});
    ball(g,c,[0,.40,0],[.13,.15,.13],{glow:c,flat:true});
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7,p=new THREE.Group();p.position.set(Math.cos(a)*.12,.32,Math.sin(a)*.12);p.rotation.y=-a;p.userData.motion="petal";g.add(p);
      const leaf=ball(p,i%2?0x713651:0x4c2745,[.09,.035,0],[.16,.075,.08],{flat:true,rough:.3});leaf.rotation.z=.65;
      link(p,c,[.015,.01,0],[.18,.09,0],.013,.004,{glow:c});
      const tendril=cone(p,P.ink,[.18,-.12,0],.06,.26,{sides:5,motion:"tail"});tendril.rotation.z=-1.05;
      ball(p,0x272032,[.28,-.18,0],[.038,.058,.038],{rough:.18,motion:"drip"});
    }break;
  }
  case "unwritten":{
    const c=0xfff5de;
    ball(g,P.shadow,[0,.48,0],[.27,.35,.24],{flat:true});
    ball(g,0x2d2b38,[0,.77,0],[.20,.19,.18],{flat:true});
    ball(g,c,[0,.77,-.172],[.085,.085,.04],{glow:c,detail:2});
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,p=new THREE.Group();p.position.set(Math.cos(a)*.23,.46+(i%2)*.12,Math.sin(a)*.19);p.rotation.y=-a;p.userData.motion="petal";g.add(p);
      const page=ball(p,i%2?0xe6d7bb:0xb5aeaa,[.10,.05,0],[.18,.035,.105],{flat:true,rough:.82});page.rotation.z=.75;
      for(let j=0;j<3;j++)link(p,0x40394b,[.05+j*.04,.078,-.05],[.07+j*.04,.10,.045],.006,.004);
      const spike=cone(p,P.ink,[.16,-.17,.01],.065,.27,{sides:4,motion:"tail"});spike.rotation.z=-.95;
    }
    const halo=rune(g,c,0,1.04,0,.27);halo.userData.motion="bossHalo";
    for(let i=0;i<4;i++){const a=i*Math.PI/2;ball(g,c,[Math.cos(a)*.26,.99,Math.sin(a)*.26],[.032,.032,.032],{glow:c,detail:0});}break;
  }
  case "boss":{
    ball(g,P.shadow,[0,.30,0],[.31,.30,.30],{detail:2,rough:.36});
    ball(g,0x413047,[0,.63,0],[.22,.19,.20],{flat:true});
    for(const s of [-1,1]){
      const shoulder=new THREE.Group();shoulder.position.set(s*.27,.45,0);shoulder.userData.motion="shell";g.add(shoulder);
      ball(shoulder,P.gold,[0,0,0],[.15,.13,.22],{flat:true,metal:.6});
      ball(shoulder,0x4b354c,[s*.055,.035,0],[.11,.095,.18],{flat:true});
      const trim=ring(shoulder,P.gold,[s*.047,.074,.015],.105,.012);
      trim.rotation.x=Math.PI/2;trim.scale.y=1.46;
      const spike=cone(shoulder,P.gold,[s*.06,.13,.03],.07,.20,{metal:.55});spike.rotation.z=-s*.28;
      ball(g,0x211c31,[s*.23,.18,.02],[.13,.16,.15],{flat:true});
      eye(g,s*.085,.65,-.185,P.amber,.063);
    }
    ball(g,P.gold,[0,.37,-.269],[.139,.15,.07],{flat:true,metal:.65});
    ball(g,P.amber,[0,.37,-.322],[.095,.11,.06],{glow:P.amber,flat:true});
    part(g,new THREE.CylinderGeometry(.23,.205,.07,8),P.gold,0,.81,0,{metal:.65});
    for(let i=0;i<6;i++){const a=i*Math.PI/3;const m=cone(g,i===3?0xffd783:P.gold,[Math.cos(a)*.19,.91,Math.sin(a)*.19],.066,i%2?.19:.25,{metal:.6,sides:4});m.rotation.z=-Math.cos(a)*.15;m.rotation.x=Math.sin(a)*.15;}
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      const jewel=part(g,new THREE.OctahedronGeometry(.034),0xc42952,Math.cos(a)*.22,.815,Math.sin(a)*.22,{rough:.18});
      jewel.scale.y=1.28;
    }
    ball(g,P.amber,[0,.96,0],[.047,.065,.047],{glow:P.amber,detail:0});
    const halo=rune(g,P.amber,0,.07,0,.36);halo.userData.motion="bossHalo";
    break;
  }
  }
}
