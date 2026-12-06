import * as THREE from "three";

// Authored modular meshes, local -Z is forward. No network assets or textures.
const P={ink:0x222132,shadow:0x121320,edge:0x4b435f,jade:0x53b998,blue:0x73b7d5,violet:0x9875c9,paper:0xd8bc83,gold:0xb98a3c,amber:0xffc45e};
function part(g,geo,c,x,y,z,opt={}){
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:c,roughness:opt.rough??.53,metalness:opt.metal??0,emissive:opt.glow??0,emissiveIntensity:opt.glow? .75:0,flatShading:opt.flat??false}));
  m.position.set(x,y,z);g.add(m);if(opt.motion)m.userData.motion=opt.motion;return m;
}
function ball(g,c,p,s,opt={}){const m=part(g,new THREE.IcosahedronGeometry(1,opt.detail??1),c,...p,opt);m.scale.set(...s);return m;}
function cone(g,c,p,r,h,opt={}){return part(g,new THREE.ConeGeometry(r,h,opt.sides??6),c,...p,opt);}
function ring(g,c,p,r,t,opt={}){return part(g,new THREE.TorusGeometry(r,t,6,24),c,...p,opt);}
function link(g,c,a,b,r1,r2,opt={}){
  const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const m=part(g,new THREE.CylinderGeometry(r2,r1,v.length(),6),c,...a.map((x,i)=>(x+b[i])/2),opt);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;
}
function eye(g,x,y,z,c,r=.06){
  ball(g,P.shadow,[x,y,z],[r*1.35,r*1.1,r*.48],{rough:.7});
  ball(g,c,[x,y,z-.022],[r*.84,r*.64,r*.38],{glow:c,rough:.3});
  ball(g,0xfff6df,[x-r*.19,y+r*.18,z-.043],[r*.22,r*.18,r*.12],{glow:0xffffff,detail:0});
}
function segmentLeg(g,side,z,c,spread=.39){
  const pivot=new THREE.Group();pivot.position.set(side*.15,.24,z);pivot.userData.motion="leg";g.add(pivot);
  const a=[0,0,0],b=[side*(spread-.15),.015,.035],d=[side*(spread-.07),-.19,.065];
  link(pivot,c,a,b,.047,.035);ball(pivot,P.edge,b,[.05,.05,.05],{detail:0});
  link(pivot,P.ink,b,d,.035,.018);ball(pivot,c,d,[.04,.025,.055],{detail:0});
}
function rune(g,c,x,y,z,r){const m=ring(g,c,[x,y,z],r,.012,{glow:c});m.rotation.x=Math.PI/2;return m;}
export const POLISHED_MOBS=Object.freeze(["blot","crawler","wisp","scarab","boss","serpent"]);
export function buildPolishedMob(g,id){
  switch(id){
  case "blot":{
    ball(g,P.ink,[0,.25,0],[.29,.25,.29],{detail:2,rough:.22});
    for(let i=0;i<7;i++){const a=i*2*Math.PI/7;ball(g,i%2?P.ink:0x35334d,[Math.cos(a)*.19,.115,Math.sin(a)*.19],[.135,.105,.135],{rough:.23});}
    ball(g,0x4a5b58,[-.09,.43,.03],[.13,.105,.15],{rough:.24});
    for(const s of [-1,1])eye(g,s*.105,.31,-.249,0xbdf7d5,.078);
    ball(g,P.shadow,[0,.195,-.278],[.073,.022,.018],{rough:.38});
    for(let i=0;i<3;i++)ball(g,P.jade,[.16-i*.045,.42+i*.022,.1],[.027,.038,.027],{glow:P.jade,detail:0});
    break;
  }
  case "crawler":{
    ball(g,P.ink,[0,.26,.09],[.20,.17,.29],{rough:.42});
    for(let i=0;i<4;i++)ball(g,i%2?0x34384e:0x46536c,[0,.34,.24-i*.12],[.21-i*.013,.09,.092],{flat:true});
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
  case "boss":{
    ball(g,P.shadow,[0,.30,0],[.31,.30,.30],{detail:2,rough:.36});
    ball(g,0x413047,[0,.63,0],[.22,.19,.20],{flat:true});
    for(const s of [-1,1]){
      const shoulder=new THREE.Group();shoulder.position.set(s*.27,.45,0);shoulder.userData.motion="shell";g.add(shoulder);
      ball(shoulder,P.gold,[0,0,0],[.15,.13,.22],{flat:true,metal:.6});
      ball(shoulder,0x4b354c,[s*.055,.035,0],[.11,.095,.18],{flat:true});
      const spike=cone(shoulder,P.gold,[s*.06,.13,.03],.07,.20,{metal:.55});spike.rotation.z=-s*.28;
      ball(g,0x211c31,[s*.23,.18,.02],[.13,.16,.15],{flat:true});
      eye(g,s*.085,.65,-.185,P.amber,.063);
    }
    ball(g,P.gold,[0,.37,-.269],[.139,.15,.07],{flat:true,metal:.65});
    ball(g,P.amber,[0,.37,-.322],[.095,.11,.06],{glow:P.amber,flat:true});
    part(g,new THREE.CylinderGeometry(.23,.205,.07,8),P.gold,0,.81,0,{metal:.65});
    for(let i=0;i<6;i++){const a=i*Math.PI/3;const m=cone(g,i===3?0xffd783:P.gold,[Math.cos(a)*.19,.91,Math.sin(a)*.19],.066,i%2?.19:.25,{metal:.6,sides:4});m.rotation.z=-Math.cos(a)*.15;m.rotation.x=Math.sin(a)*.15;}
    ball(g,P.amber,[0,.96,0],[.047,.065,.047],{glow:P.amber,detail:0});
    const halo=rune(g,P.amber,0,.07,0,.36);halo.userData.motion="bossHalo";
    break;
  }
  }
}
