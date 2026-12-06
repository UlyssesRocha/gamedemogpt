import * as THREE from "three";

// Small, readable, original magical objects. Local coordinates are in board tiles.
// All models share a brass-bound atlas pedestal and use flat-shaded facets.
const palette={parchment:0xf4e6c7,paper:0xfff2d7,edge:0xbca47b,brass:0xc49a55,gold:0xf3cb83,ink:0x39354f,base:0x5c5147,shadow:0x78634e};
const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.76,flatShading:true,...opts});
function mesh(g,geo,color,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(geo,mat(color,opts));m.position.set(x,y,z);g.add(m);return m;
}
const cube=(g,w,h,d,c,x,y,z,o)=>mesh(g,new THREE.BoxGeometry(w,h,d),c,x,y,z,o);
const cyl=(g,r1,r2,h,c,x,y,z,n=8,o)=>mesh(g,new THREE.CylinderGeometry(r1,r2,h,n),c,x,y,z,o);
const cone=(g,r,h,c,x,y,z,n=5,o)=>mesh(g,new THREE.ConeGeometry(r,h,n),c,x,y,z,o);
const gem=(g,r,c,x,y,z,o)=>mesh(g,new THREE.OctahedronGeometry(r),c,x,y,z,o);
const orb=(g,r,c,x,y,z,o)=>mesh(g,new THREE.IcosahedronGeometry(r,0),c,x,y,z,o);
function ring(g,r,t,c,x,y,z,vertical=false){
  const m=mesh(g,new THREE.TorusGeometry(r,t,5,16),c,x,y,z,{metalness:.25,roughness:.48});
  if(!vertical)m.rotation.x=Math.PI/2;
  return m;
}
function beam(g,a,b,r,c,n=5){
  const v=new THREE.Vector3(...a),w=new THREE.Vector3(...b),delta=w.clone().sub(v),mid=v.clone().add(w).multiplyScalar(.5);
  const m=cyl(g,r,r,delta.length(),c,mid.x,mid.y,mid.z,n);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;
}
function folded(g,vertices,triangles,c){
  const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices.flat(),3));geo.setIndex(triangles.flat());geo.computeVertexNormals();
  return mesh(g,geo,c,0,0,0,{side:THREE.DoubleSide});
}
// Store rest transforms once; the scene animates only these small moving parts.
function moving(obj,kind){
  obj.userData.atlasMotion=kind;
  return obj;
}
function plaque(g,crafted,grade=1,stage=0){
 const sides=crafted?6:32;
  cyl(g,.38,.45,.13,palette.base,0,.10,0,sides);
  cyl(g,.40,.42,.06,palette.brass,0,.195,0,sides,{metalness:.2});
  cyl(g,.345,.39,.075,palette.parchment,0,.26,0,sides);
  if(!crafted){for(let i=0;i<6;i++){const a=-.85+i*.34;const pip=cube(g,.046,.055,.025,i<grade?0xffe4a0:0x40382f,.413*Math.sin(a),.12,.413*Math.cos(a),{emissive:i<grade?0xdca84a:0,emissiveIntensity:i<grade?.45:0});pip.rotation.y=a;}}
 if(crafted){for(let i=1;i<stage;i++)ring(g,.38,.013,palette.gold,0,.17+i*.032,0);ring(g,.34,.018,palette.gold,0,.31,0);for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2])gem(g,.045,palette.gold,.35*Math.cos(a),.29,.35*Math.sin(a));}
}
function book(g,c=palette.paper){
 cube(g,.66,.10,.48,palette.ink,0,.39,0);
 const left=cube(g,.30,.07,.43,c,-.165,.49,0);left.rotation.z=.19;
 const right=cube(g,.30,.07,.43,palette.parchment,.165,.49,0);right.rotation.z=-.19;
 cube(g,.035,.10,.44,palette.brass,0,.49,0);
 for(const x of [-.18,.18]){const line=cube(g,.17,.012,.018,0x9d8c73,x,.555,-.08);line.rotation.z=x<0?.19:-.19;}
 for(let i=0;i<3;i++){const pivot=new THREE.Group();pivot.position.set(0,.55+i*.018,0);g.add(pivot);pivot.rotation.z=-.24+i*.13;const page=folded(pivot,[[0,0,-.19],[.30,.07,-.19],[.30,.09,.19],[0,0,.19],[.15,.035,0]],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]],i===1?palette.parchment:c);moving(pivot,"page");pivot.userData.phase=i*1.9;}
 const glyph=moving(gem(g,.055,palette.gold,0,.94,0,{emissive:palette.gold,emissiveIntensity:.3}),"rune");return glyph;
}
function quill(g,c=0xc5a5dc,x=0,y=.55,z=0,tilt=0){
 const q=new THREE.Group();g.add(q);q.position.set(x,y,z);q.rotation.z=tilt;moving(q,"quill");
 beam(q,[0,-.12,0],[.13,.85,0],.016,palette.brass,6);
 for(let i=0;i<5;i++){const h=.10+i*.135,w=.14*Math.sin((i+1)*Math.PI/6),cx=.13*h/.85;for(const side of [-1,1]){
 const vane=new THREE.Group();q.add(vane);vane.position.set(cx,h,0);vane.userData.side=side;vane.userData.phase=i*.65;moving(vane,"vane");
 folded(vane,[[0,0,0],[side*w,.07,0],[side*w*.56,.20,.018],[.035,.16,0],[side*w*.45,.085,.036]],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]],c);
 }}
 return q;
}
function bottle(g,c=0x7771b4,withQuill=false){
 cyl(g,.28,.31,.12,palette.brass,0,.38,0,12);
 const vessel=new THREE.Group();g.add(vessel);vessel.position.y=.43;moving(vessel,"vessel");
 const liquid=orb(vessel,.245,c,0,.22,0,{roughness:.28,emissive:c,emissiveIntensity:.22});liquid.scale.set(.98,.83,.98);moving(liquid,"liquid");
 const glass=mesh(vessel,new THREE.SphereGeometry(.27,12,8),0xc8e5d7,0,.25,0,{transparent:true,opacity:.26,roughness:.16,metalness:.12,depthWrite:false,flatShading:false});glass.scale.y=1.06;
 cyl(vessel,.115,.16,.17,0xc8d4b0,0,.53,0,10,{transparent:true,opacity:.65,depthWrite:false});
 cyl(vessel,.15,.15,.055,palette.brass,0,.61,0,12);
 cyl(vessel,.10,.10,.07,palette.ink,0,.665,0,10);
 ring(vessel,.22,.018,palette.brass,0,.14,0);
 for(let i=0;i<4;i++){const b=moving(orb(vessel,.032+i*.006,0xc4f29a,(i%2?1:-1)*.105,.18+i*.045,(i%2?-.07:.07),{emissive:c,emissiveIntensity:.45}),"bubble");b.userData.phase=i*.27;}
 if(withQuill)quill(g,palette.paper,.02,1.04,0,-.20).scale.setScalar(.65);
 else{for(let i=0;i<2;i++){const p=moving(orb(g,.048,c,(i?-.10:.10),1.18,0,{transparent:true,opacity:.5,depthWrite:false,emissive:c,emissiveIntensity:.15}),"vapor");p.userData.phase=i*.55;}}
}
function lantern(g,c=0xf3a44f,roof=true){
  cyl(g,.25,.32,.12,palette.brass,0,.41,0,6);
  const flame=gem(g,.26,c,0,.82,0,{emissive:0xf38b35,emissiveIntensity:.38});flame.scale.set(.62,1.25,.62);moving(flame,"flame");
  const core=gem(g,.14,0xffedb1,0,.70,0,{emissive:0xffb74c,emissiveIntensity:.4});core.scale.set(.75,1.2,.75);moving(core,"flame");
  for(const a of [0,Math.PI*2/3,Math.PI*4/3]){
    const x=.27*Math.cos(a),z=.27*Math.sin(a);beam(g,[x,.45,z],[x,.99,z],.023,palette.brass);
  }
  ring(g,.27,.023,palette.brass,0,.97,0);
  if(roof){cone(g,.34,.23,palette.parchment,0,1.10,0,6);orb(g,.06,palette.gold,0,1.26,0);}
  else ring(g,.21,.019,palette.gold,0,1.10,0);
}
function stamp(g,c=0xb85358,dark=false){
 cyl(g,.31,.31,.075,c,0,.36,0,16);
 const head=new THREE.Group();g.add(head);head.position.y=.52;moving(head,"stamp");
 cyl(head,.27,.28,.17,dark?palette.ink:c,0,0,0,10);
 ring(head,.22,.022,palette.gold,0,.09,0);
 cyl(head,.12,.19,.18,palette.brass,0,.17,0,10);
 cyl(head,.12,.08,.31,dark?0x55466b:0x995349,0,.40,0,10);
 orb(head,.18,c,0,.59,0);
 const seal=moving(ring(g,.28,.018,c,0,.405,0),"sealGlow");seal.material.emissive.setHex(c);seal.material.emissiveIntensity=.15;
}
function compass(g,c=0xd6b36d,needle=false){
  cyl(g,.12,.23,.17,palette.brass,0,.41,0,8);
  cyl(g,.08,.12,.36,palette.base,0,.61,0,8);
  const dial=new THREE.Group();g.add(dial);dial.position.set(0,.94,0);dial.rotation.x=.35;
  cyl(dial,.32,.34,.10,palette.brass,0,0,0,12);
  cyl(dial,.28,.28,.025,palette.parchment,0,.062,0,12);
  ring(dial,.285,.018,palette.gold,0,.09,0);
  const pointer=folded(dial,[[0,.10,-.23],[-.075,.10,0],[0,.16,.035],[.075,.10,0],[0,.10,.23]],[[0,1,2],[0,2,3],[1,4,2],[2,4,3]],needle?0x7771b4:0xa64c44);
  pointer.rotation.y=.65;moving(pointer,"needle");
  orb(dial,.047,c,0,.16,0);
}
function spool(g,c=0x76b49b,extra=false){
  cyl(g,.29,.30,.075,palette.brass,0,.40,0,10);
  cyl(g,.25,.25,.47,c,0,.68,0,12);
  for(const y of [.50,.60,.70,.80])ring(g,.245,.018,0xa8d4bb,0,y,0);
  const winding=new THREE.Group();g.add(winding);winding.position.y=.68;
  const strand=beam(winding,[.25,-.19,0],[.20,.19,.16],.022,0xd1f4dc);for(let i=0;i<3;i++)beam(winding,[.24,-.15+i*.12,0],[.12,-.08+i*.12,.21],.012,0xd1f4dc);moving(winding,"spool");
  cyl(g,.30,.29,.075,palette.parchment,0,.96,0,10);
  cyl(g,.08,.08,.14,palette.brass,0,1.04,0,8);
  if(extra){const h=ring(g,.17,.025,0xb85358,0,1.20,0,true);h.rotation.y=.65;}
  else orb(g,.065,palette.gold,0,1.13,0);
}
function crystal(g,c=0x85d7d9,lens=false){
  cyl(g,.26,.32,.11,palette.ink,0,.40,0,6);
  ring(g,.25,.023,palette.brass,0,.48,0);
  if(lens){
    const holder=ring(g,.35,.035,palette.gold,0,.95,0,true);holder.rotation.y=.52;
    const disk=gem(g,.31,0xa8e4df,0,.95,0,{roughness:.24,metalness:.12,emissive:0x308b89,emissiveIntensity:.16});disk.scale.set(1,1,.36);disk.rotation.y=.52;moving(disk,"lens");
    for(const x of [-.21,.21])beam(g,[x,.45,0],[x,.77,0],.031,palette.brass);
    orb(g,.08,0xf7bb61,0,1.39,0,{emissive:0xf3a44f,emissiveIntensity:.25});
  }else{
    const main=gem(g,.32,c,0,.91,0,{roughness:.25,metalness:.18,emissive:0x277b80,emissiveIntensity:.10});main.scale.set(.83,1.55,.83);main.rotation.y=.32;moving(main,"crystal");
    for(const [x,z] of [[-.20,.09],[.19,-.07]]){const shard=gem(g,.15,0xaee5e0,x,.62,z,{roughness:.25,metalness:.12});shard.scale.y=1.5;shard.rotation.z=x<0?.24:-.24;}
  }
}
function bird(g,kite=false){
 cyl(g,.11,.22,.26,palette.brass,0,.45,0,6);
 const body=new THREE.Group();g.add(body);body.position.y=.94;moving(body,"birdBody");
 const c=kite?0x76b49b:palette.paper;
 folded(body,[[0,.14,-.28],[-.08,.06,.18],[0,.27,0],[.08,.06,.18]],[[0,1,2],[0,2,3],[1,3,2]],c);
 for(const side of [-1,1]){const pivot=new THREE.Group();body.add(pivot);pivot.position.x=side*.035;const w=folded(pivot,[[0,.14,-.22],[0,.27,0],[side*.39,.14,.01],[side*.18,-.12,.10],[0,.06,.26]],[[0,1,2],[0,2,3],[1,4,3],[1,3,2]],c);moving(pivot,"wing");pivot.userData.side=side;}
 if(kite){beam(g,[0,.54,0],[0,.91,0],.018,palette.brass);const tail=quill(body,0xc5a5dc,0,-.04,.18,.5);tail.scale.setScalar(.48);}
 else{beam(body,[0,.11,-.18],[0,.42,-.27],.035,palette.parchment);cone(body,.072,.18,palette.gold,0,.43,-.30,4).rotation.x=-Math.PI/2;}
}
function coal(g,grade){
 for(let i=0;i<Math.ceil(grade/2);i++){const x=i===0?0:i===1?-.20:.20,y=i===0?.66:.49,chunk=new THREE.Group();g.add(chunk);chunk.position.set(x,y,0);moving(chunk,"coalChunk");chunk.userData.phase=i*.9;
 const rock=orb(chunk,i===0?.31:.18,0x332f35,0,0,0,{roughness:.87});rock.scale.y=1.1+grade*.05;rock.rotation.z=i*.6;
 const scale=i===0?1:.62;
 for(const [a,b] of [[[-.13,.13,.18],[.06,-.02,.25]],[[.06,-.02,.25],[.13,-.16,.16]],[[-.13,.13,.18],[-.06,.23,.14]]]){
 const line=beam(chunk,a.map(v=>v*scale),b.map(v=>v*scale),(.012+grade*.003)*scale,0xf39444);line.material.emissive.setHex(0xff741b);line.material.emissiveIntensity=.45;moving(line,"emberVein");}
 }
 for(let i=0;i<2+Math.floor(grade/2);i++){const p=moving(gem(g,.026+i*.004,0xffb45d,(i%2?1:-1)*.13,.9,0,{emissive:0xff8a26,emissiveIntensity:.9,transparent:true,opacity:.8,depthWrite:false}),"emberParticle");p.userData.phase=i*.23;}
}
function water(g,c,grade){
 const drop=mesh(g,new THREE.SphereGeometry(.265,16,12),c,0,.79,0,{roughness:.16,metalness:.05,transparent:true,opacity:.87,flatShading:false,emissive:c,emissiveIntensity:.08});drop.scale.set(.85,1.34,.85);moving(drop,"waterBody");
 const highlight=moving(orb(g,.078,0xc6efff,-.105,.91,.14,{transparent:true,opacity:.65,depthWrite:false}),"waterHighlight");highlight.scale.set(.55,1.4,.65);
 for(let i=0;i<Math.ceil(grade/2);i++){const r=ring(g,.29+i*.021,.018,0x9dddfa,0,.57+i*.18,0);r.rotation.z=.35+i*.45;moving(r,"waterOrbit");r.userData.phase=i*1.8;const bead=moving(orb(g,.055,c,.29,.57+i*.18,0,{emissive:c,emissiveIntensity:.25}),"waterBead");bead.userData.phase=i*2.1;}
}
function sand(g,c,grade){
 const frame=new THREE.Group();g.add(frame);frame.position.y=.76;moving(frame,"hourglass");
 cyl(frame,.30,.30,.07,palette.brass,0,-.36,0,12);cyl(frame,.28,.28,.07,palette.brass,0,.37,0,12);
 cone(frame,.22,.35,c,0,-.18,0,12);cone(frame,.22,.35,c,0,.19,0,12).rotation.z=Math.PI;
 for(const x of [-.27,.27])beam(frame,[x,-.36,0],[x,.37,0],.025,palette.brass);
 for(let i=0;i<5;i++){const p=moving(orb(frame,.025,c,0,.12,0,{emissive:c,emissiveIntensity:.16}),"sandGrain");p.userData.phase=i*.2;}
 if(grade>=3)moving(ring(g,.34,.024,c,0,.78,0),"orbit");
}
function guardian(g,c){cyl(g,.24,.31,.19,0xb28c68,0,.43,0,6);cube(g,.39,.38,.25,c,0,.76,0);orb(g,.19,0xd2ad81,0,1.12,0);for(const x of [-.26,.26]){const arm=moving(cube(g,.16,.42,.18,0xb28c68,x,.76,0),"arm");arm.userData.side=Math.sign(x);}gem(g,.10,0x79cae7,0,.84,.17);}
function web(g,c){spool(g,c,true);for(let i=0;i<6;i++){const a=i*Math.PI/3;beam(g,[0,.8,0],[.35*Math.cos(a),1.12,.35*Math.sin(a)],.012,c);}moving(ring(g,.35,.017,c,0,1.12,0),"orbit");}
export function makeAtlasTower(t){const g=new THREE.Group(),stage=t.stage??0,grade=t.grade??Number(t.type.match(/-([2-6])$/)?.[1]??1),c=t.color??palette.gold,root=t.root??t.type.replace(/-[2-6]$/,""),family=stage?t.family:root,accent=t.accent??c;
 plaque(g,stage>0,grade,stage);const core=new THREE.Group();g.add(core);g.userData.motionCore=core;g.userData.motionFamily=family;g.userData.motionGrade=grade;g.userData.motionStage=stage;g.userData.motionInterval=t.interval??.9;
 switch(family){
 case "paper":book(core);if(grade>=3)for(let i=0;i<Math.floor(grade/2)-1;i++)quill(core,palette.paper,(i?1:-1)*.18,.6,0,i?.35:-.35).scale.setScalar(.65);break;
 case "poison":bottle(core,c);if(grade>=3)for(const x of [-.22,.22])moving(orb(core,.085,c,x,1.03,0,{emissive:c,emissiveIntensity:.3}),"float");break;
 case "wax":stamp(core,c);if(grade>=3)ring(core,.27,.022,palette.gold,0,.90,0,true);break;
 case "thread":spool(core,c,grade>=3);break;
 case "coal":coal(core,grade);break;
 case "water":water(core,c,grade);break;
 case "sand":sand(core,c,grade);break;
 case "feather":cyl(core,.16,.25,.17,palette.ink,0,.42,0,8);for(let i=0;i<Math.ceil(grade/2);i++){const q=quill(core,c,(i===0?0:i===1?-.17:.17),.50,0,(i===0?-.14:i===1?.32:-.40));if(i)q.scale.setScalar(.68);}break;
 case "crystal":crystal(core,0x85d7d9,true);gem(core,.09,accent,0,.63,0);if(stage>=2)for(let i=0;i<6;i++){const a=i*Math.PI/3;moving(gem(core,.083,0x85d7d9,.31*Math.cos(a),.85,.31*Math.sin(a)),"float");}if(stage>=3)for(const x of [-.23,.23])cyl(core,.06,.075,.53,palette.brass,x,.65,0,6);break;
 case "font":water(core,0x75bbdf,stage+2);for(const x of [-.23,.23])cyl(core,.055,.07,.46,palette.brass,x,.62,0,6);break;
 case "lantern":lantern(core,0xf3a44f,true);break;
 case "phoenix":bird(core);moving(gem(core,.17,0xf3a44f,0,.82,0,{emissive:0xf38b35,emissiveIntensity:.5}),"flame");break;
 case "tide":water(core,0x91bc57,stage+2);break;
 case "quill":bottle(core,0x91bc57,true);break;
 case "web":web(core,c);break;
 case "seal":stamp(core,c);ring(core,.23,.02,accent,0,1.1,0,true);if(t.abilities?.includes("corrosion")){for(const x of [-.19,.19])gem(core,.09,0x91bc57,x,.56,.13,{emissive:0x91bc57,emissiveIntensity:.35});}else if(t.type==="seal-press"){for(const x of [-.26,.26])beam(core,[x,.42,0],[x,1.08,0],.025,palette.brass);cube(core,.56,.08,.16,palette.parchment,0,1.08,0);}break;
 case "hourglass":sand(core,c,stage+2);break;
 case "bird":bird(core);break;
 case "book":book(core);if(stage>1)ring(core,.32,.02,accent,0,.87,0);if(t.type==="drowned-manuscript")for(const x of [-.25,.25])moving(gem(core,.13,0x91bc57,x,.73,.1),"float");if(t.type==="living-tapestry")for(const x of [-.24,.24])beam(core,[x,.47,0],[x,1.23,0],.02,0xc45f69);break;
 case "guardian":guardian(core,c);break;
 case "kite":bird(core,true);break;
 case "frost":quill(core,0x9dddfa,0,.45,0,-.1);for(const x of [-.2,.2])gem(core,.12,0xaee5ff,x,.72,0);break;
 case "furnace":lantern(core,0x91bc57,false);coal(core,3);break;
 default:gem(core,.30,c,0,.86,0);}
 if(!stage){core.scale.set(1,.88+grade*.055,1);if(grade>=2)ring(g,.29,.012,c,0,.32+grade*.015,0);if(grade>=3)for(let i=0;i<grade-2;i++){const a=i*2.4;gem(g,.055,c,.29*Math.cos(a),.48,.29*Math.sin(a));}if(grade>=4)moving(ring(g,.32,.014,c,0,1.24,0),"orbit");if(grade>=5)for(const x of [-.23,.23])moving(gem(g,.07,c,x,1.42,0),"float");if(grade===6)moving(ring(g,.35,.019,palette.gold,0,1.53,0,true),"lens");}
 else{for(let i=0;i<stage;i++){const a=i*2.4;moving(gem(g,.07+stage*.009,i%2?accent:c,.27*Math.cos(a),1.33+.08*i,.27*Math.sin(a)),"float");}if(stage>=2)moving(ring(g,.35,.019,accent,0,1.48,0),"orbit");if(stage>=3)moving(ring(g,.36,.022,c,0,1.62,0,true),"lens");if(stage===4){moving(ring(g,.41,.025,palette.gold,0,1.74,0),"orbit");for(let i=0;i<6;i++){const a=i*Math.PI/3;gem(g,.05,palette.gold,.37*Math.cos(a),1.74,.37*Math.sin(a));}}}
 if(t.temp)cyl(g,.47,.47,.022,0x8eb8bd,0,.065,0,16);return g;}
