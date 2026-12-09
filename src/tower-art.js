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

// Sculptural atlas redesign. No changes to the combat rules: motion and geometry only.
// Every recipe follows its original family through the actual crafting ancestry.
const designFamilies = {"glass-prism":{"design":"glass-prism","roots":["coal","sand","water"]},"steam-geyser":{"design":"steam-geyser","roots":["coal","water","wax"]},"paper-lantern":{"design":"paper-lantern","roots":["coal","paper","wax"]},"phoenix-fold":{"design":"phoenix-fold","roots":["coal","feather","paper"]},"venom-tide":{"design":"venom-tide","roots":["poison","water","sand"]},"venom-quill":{"design":"venom-quill","roots":["poison","feather","paper"]},"viper-web":{"design":"viper-web","roots":["poison","thread","feather"]},"cursed-seal":{"design":"cursed-seal","roots":["poison","wax","paper"]},"sandstorm":{"design":"sandstorm","roots":["sand","feather","thread"]},"crane-fold":{"design":"crane-fold","roots":["paper","feather","thread"]},"seal-press":{"design":"seal-press","roots":["paper","wax","sand"]},"living-manuscript":{"design":"living-manuscript","roots":["paper","thread","wax"]},"clay-sentinel":{"design":"clay-sentinel","roots":["water","sand","paper"]},"wind-kite":{"design":"wind-kite","roots":["feather","thread","water"]},"frost-quill":{"design":"frost-quill","roots":["water","feather","sand"]},"toxic-furnace":{"design":"toxic-furnace","roots":["coal","poison","wax"]},"ember-loom":{"design":"ember-loom","roots":["coal","thread","poison"]},"cinder-stamp":{"design":"cinder-stamp","roots":["coal","thread","wax"]},"venom-script":{"design":"venom-script","roots":["coal","paper","poison"]},"blight-loom":{"design":"blight-loom","roots":["sand","thread","poison"]},"venom-stamp":{"design":"venom-stamp","roots":["feather","poison","wax"]},"river-script":{"design":"river-script","roots":["paper","thread","water"]},"steam-folio":{"design":"steam-folio","roots":["coal","paper","water"]},"venom-font":{"design":"venom-font","roots":["poison","water","wax"]},"frost-seal":{"design":"frost-seal","roots":["feather","water","wax"]},"ash-kite":{"design":"ash-kite","roots":["coal","feather","sand"]},"sevenfold-prism":{"design":"glass-prism","roots":["coal","sand","water"]},"pressure-font":{"design":"steam-geyser","roots":["coal","water","wax"]},"beacon-lantern":{"design":"paper-lantern","roots":["coal","paper","wax"]},"solar-phoenix":{"design":"phoenix-fold","roots":["coal","feather","paper"]},"venom-delta":{"design":"venom-tide","roots":["poison","water","sand"]},"plague-quill":{"design":"venom-quill","roots":["poison","feather","paper"]},"serpent-loom":{"design":"viper-web","roots":["poison","thread","feather"]},"hex-press":{"design":"cursed-seal","roots":["poison","wax","paper"]},"dune-tempest":{"design":"sandstorm","roots":["sand","feather","thread"]},"whisper-crane":{"design":"crane-fold","roots":["paper","feather","thread"]},"bastion-crest":{"design":"seal-press","roots":["paper","wax","sand"]},"glyph-loom":{"design":"living-manuscript","roots":["paper","thread","wax"]},"terracotta-guardian":{"design":"clay-sentinel","roots":["water","sand","paper"]},"gale-kite":{"design":"wind-kite","roots":["feather","thread","water"]},"winter-quill":{"design":"frost-quill","roots":["water","feather","sand"]},"miasma-furnace":{"design":"toxic-furnace","roots":["coal","poison","wax"]},"cinder-loom":{"design":"ember-loom","roots":["coal","thread","poison"]},"flame-seal":{"design":"cinder-stamp","roots":["coal","thread","wax"]},"blight-manuscript":{"design":"venom-script","roots":["coal","paper","poison"]},"venom-sieve":{"design":"blight-loom","roots":["sand","thread","poison"]},"toxic-sigil":{"design":"venom-stamp","roots":["feather","poison","wax"]},"tidal-manuscript":{"design":"river-script","roots":["paper","thread","water"]},"mist-archive":{"design":"steam-folio","roots":["coal","paper","water"]},"blight-font":{"design":"venom-font","roots":["poison","water","wax"]},"glacial-seal":{"design":"frost-seal","roots":["feather","water","wax"]},"cinder-kite":{"design":"ash-kite","roots":["coal","feather","sand"]},"dawn-archive":{"design":"glass-prism","roots":["coal","sand","water"]},"sunwing-guardian":{"design":"phoenix-fold","roots":["coal","feather","paper"]},"drowned-manuscript":{"design":"clay-sentinel","roots":["water","sand","paper"]},"widows-scripture":{"design":"venom-quill","roots":["poison","feather","paper"]},"royal-bulwark":{"design":"seal-press","roots":["paper","wax","sand"]},"whiteout":{"design":"frost-quill","roots":["water","feather","sand"]},"storm-loom":{"design":"viper-web","roots":["poison","thread","feather"]},"black-testament":{"design":"toxic-furnace","roots":["coal","poison","wax"]},"thousand-wing-guardian":{"design":"crane-fold","roots":["paper","feather","thread"]},"sands-of-eternity":{"design":"sandstorm","roots":["sand","feather","thread"]},"living-tapestry":{"design":"living-manuscript","roots":["paper","thread","wax"]},"caldera-engine":{"design":"steam-geyser","roots":["coal","water","wax"]},"infernal-loom":{"design":"ember-loom","roots":["coal","thread","poison"]},"blazing-crest":{"design":"cinder-stamp","roots":["coal","thread","wax"]},"plague-archive":{"design":"venom-script","roots":["coal","paper","poison"]},"toxic-weave":{"design":"blight-loom","roots":["sand","thread","poison"]},"blight-seal":{"design":"venom-stamp","roots":["feather","poison","wax"]},"tidebound-archive":{"design":"river-script","roots":["paper","thread","water"]},"vapor-codex":{"design":"steam-folio","roots":["coal","paper","water"]},"plague-geyser":{"design":"venom-font","roots":["poison","water","wax"]},"winter-crest":{"design":"frost-seal","roots":["feather","water","wax"]},"ashwing":{"design":"ash-kite","roots":["coal","feather","sand"]},"eternal-codex":{"design":"living-manuscript","roots":["paper","thread","wax"]},"venom-testament":{"design":"venom-quill","roots":["poison","feather","paper"]},"keepers-atlas":{"design":"seal-press","roots":["paper","wax","sand"]},"storm-of-leaves":{"design":"viper-web","roots":["poison","thread","feather"]},"solar-palimpsest":{"design":"glass-prism","roots":["coal","sand","water"]},"frozen-meridian":{"design":"frost-quill","roots":["water","feather","sand"]},"chronicle-of-dust":{"design":"sandstorm","roots":["sand","feather","thread"]},"skybound-scribe":{"design":"crane-fold","roots":["paper","feather","thread"]},"crimson-weave":{"design":"ember-loom","roots":["coal","thread","poison"]},"infernal-edict":{"design":"cinder-stamp","roots":["coal","thread","wax"]},"forbidden-codex":{"design":"venom-script","roots":["coal","paper","poison"]},"pestilent-tapestry":{"design":"blight-loom","roots":["sand","thread","poison"]},"pestilent-edict":{"design":"venom-stamp","roots":["feather","poison","wax"]},"tidal-codex":{"design":"river-script","roots":["paper","thread","water"]},"evermist-codex":{"design":"steam-folio","roots":["coal","paper","water"]},"blackwater-font":{"design":"venom-font","roots":["poison","water","wax"]},"absolute-seal":{"design":"frost-seal","roots":["feather","water","wax"]},"ashwing-sovereign":{"design":"ash-kite","roots":["coal","feather","sand"]}};
const materials={paper:0xf0dfb6,poison:0x83a747,wax:0x9f394d,thread:0x4b9b87,coal:0x40363a,water:0x68b9df,sand:0xc8a05f,feather:0xb7a2d2};
const brass=0xb89155,dark=0x51443c,ivory=0xf3e4c4;
const shine=(c,p=.22)=>({emissive:c,emissiveIntensity:p,roughness:.42});
function node(g,x=0,y=0,z=0,kind){
 const n=new THREE.Group();g.add(n);n.position.set(x,y,z);if(kind)moving(n,kind);return n;
}
function tube(g,points,r,c,opts={}){
 const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 return mesh(g,new THREE.TubeGeometry(path,Math.max(8,points.length*4),r,5,false),c,0,0,0,opts);
}
function blade(g,h,w,c,lean=.1){
 return folded(g,[[0,0,0],[-w,.28*h,.025],[0,.68*h,.09],[w,.34*h,.025],[lean,h,0],[0,.35*h,-.035]],[[0,1,5],[1,2,5],[2,4,5],[4,3,5],[3,0,5],[1,4,2],[2,4,3]],c);
}
function foot(g,c,grade,stage){
 // Slim inlaid mounting plate; leave the actual silhouette to the sculpture.
 const n=stage?6:8;
 cyl(g,.34,.39,.065,dark,0,.066,0,n);
 cyl(g,.35,.35,.035,brass,0,.119,0,n,{metalness:.25,roughness:.48});
 cyl(g,.325,.337,.028,0xdac59f,0,.151,0,n);
 for(let i=0;i<(stage||grade);i++){
  const a=(i-((stage||grade)-1)*.5)*.25;
  const p=cube(g,.035,.026,.028,c,.30*Math.sin(a),.175,.30*Math.cos(a));p.rotation.y=a;
 }
}
function paperSculpture(g,grade){
 const count=grade<3?3:grade<5?4:5;
 for(let i=0;i<count;i++){
  const a=i*Math.PI*2/count+.28;
  const p=node(g,Math.cos(a)*.13,.21,Math.sin(a)*.13,"page");
  p.rotation.y=-a+Math.PI/2;p.rotation.z=(i%2?1:-1)*.13;p.userData.phase=i*.9;
  blade(p,.61+grade*.065,.13,i%2?0xe3ca94:ivory,.09);
  beam(p,[0,.08,.015],[.04,.45,.04],.009,brass);
 }
 if(grade>=4){const n=node(g,0,.46,0);blade(n,.55,.09,ivory,-.05);n.rotation.y=Math.PI/4;}
}
function poisonSculpture(g,grade){
 const heart=mesh(g,new THREE.SphereGeometry(.16+grade*.012,10,8),0x83b53d,0,.61,0,shine(0x83b53d,.35));heart.scale.y=1.3;moving(heart,"liquid");
 const count=grade<3?3:grade<5?4:5;
 for(let i=0;i<count;i++){
  const a=i*2*Math.PI/count;
  const p=node(g,0,.19,0);p.rotation.y=a;
  tube(p,[[.21,0,0],[.28,.20,0],[.17,.45,.03],[.12,.70,.07]],.045,0x344b30);
  const tip=cone(p,.072,.25,0x54723b,.13,.66,.07,5);tip.rotation.z=.30;
  if(grade>=3){const leaf=blade(node(p,.22,.33,0),.25,.09,materials.poison,.13);leaf.rotation.z=-.6;}
 }
 for(let i=0;i<2+Math.floor(grade/2);i++){const m=orb(g,.035,0xb9dc76,Math.sin(i*2.4)*.11,.57+i*.045,Math.cos(i*2.4)*.10,shine(0x83b53d));moving(m,"bubble");m.userData.phase=i*.21;}
}
function waxSculpture(g,grade){
 const c=materials.wax;
 for(let i=0;i<3;i++){const p=node(g,0,.19,0);p.rotation.y=i*Math.PI*2/3;
  tube(p,[[.25,0,0],[.23,.23,0],[.26,.44,0],[.16,.72+grade*.04,0]],.083,c);
  cyl(p,.085,.098,.045,brass,.22,.11,0,8);
  if(grade>=3)beam(p,[.24,.24,.045],[.23,.48,.045],.014,0xd07877);
 }
 const head=node(g,0,.68,0,"stamp");const disk=cyl(head,.19+grade*.012,.19+grade*.012,.09,c,0,0,0,12);disk.rotation.x=Math.PI/2;
 const rim=ring(head,.16+grade*.012,.016,brass,0,0,.056,true);
 for(let i=0;i<4;i++){const a=i*Math.PI/2;beam(head,[0,0,.07],[.12*Math.sin(a),.12*Math.cos(a),.07],.017,brass);}
}
function threadSculpture(g,grade){
 const c=materials.thread,loom=node(g,0,.20,0);
 for(const s of [-1,1])tube(loom,[[s*.22,0,0],[s*.33,.30,0],[s*.25,.69,0],[s*.10,.83+grade*.035,0]],.045,brass);
 const n=3+Math.ceil(grade/2);
 for(let i=0;i<n;i++){
  const h=.18+i*.53/(n-1);
  beam(loom,[-.25,h,-.045],[.25,.74-h*.55,.045],.013,c);
  beam(loom,[-.25,h,.045],[.25,.74-h*.55,-.045],.009,0xb5dbbb);
 }
 const shuttle=node(loom,0,.43,0,"spool");cyl(shuttle,.09,.11,.21,c,0,0,0,8).rotation.z=Math.PI/2;
}
function coalSculpture(g,grade){
 const heat=0xff8b35,count=grade>=4?4:3;
 for(let i=0;i<count;i++){const a=i*Math.PI*2/count;const p=node(g,Math.cos(a)*.12,.53+grade*.035,Math.sin(a)*.12,"coalChunk");p.rotation.y=a;
  const rock=mesh(p,new THREE.DodecahedronGeometry(.23,0),0x353137,0,0,0);rock.scale.set(.75,1.55+grade*.055,.8);rock.rotation.z=(i%2?.18:-.20);
  const line=tube(p,[[-.07,-.25,.12],[.045,-.09,.18],[-.06,.03,.17],[.04,.20,.12]],.015,heat,shine(heat,.85));moving(line,"emberVein");
 }
 const flame=gem(g,.14,heat,0,.64,0,shine(heat,.8));flame.scale.set(.7,1.5,.7);moving(flame,"flame");
 for(let i=0;i<3;i++){const p=orb(g,.028,0xffbc71,Math.sin(i*2.4)*.12,.94,Math.cos(i*2.4)*.12,shine(heat,.8));moving(p,"emberParticle");p.userData.phase=i*.24;}
}
function waterSculpture(g,grade,c=materials.water){
 cyl(g,.25,.30,.10,brass,0,.24,0,12);
 cyl(g,.23,.23,.045,c,0,.302,0,16,shine(c,.16));
 const count=grade<3?2:3;
 for(let i=0;i<count;i++){
  const p=node(g,0,.25,0);p.rotation.y=i*Math.PI*2/count;
  const m=tube(p,[[.19,0,0],[.29,.20,0],[.22,.44,.06],[.03,.70+grade*.035,.16],[-.14,.79+grade*.035,.04]],.075,c,{roughness:.2,metalness:.10,flatShading:false,emissive:c,emissiveIntensity:.12});moving(m,"waterBody");
  tube(p,[[.21,.09,.045],[.27,.24,.045],[.18,.47,.11],[.03,.65+grade*.035,.19]],.015,0xc0e9f7,{roughness:.2});
 }
}
function sandSculpture(g,grade){
 const c=materials.sand,n=3+Math.floor((grade-1)/2);
 for(let i=0;i<n;i++){
  const p=node(g,0,.31+i*.66/(n-1),0,"float");p.rotation.y=i*.75;p.userData.phase=i*.8;
  const a=i*1.7;const slab=mesh(p,new THREE.DodecahedronGeometry(.23-i*.012,0),i%2?0xd3b179:c,Math.cos(a)*.08,0,Math.sin(a)*.08);slab.scale.set(1,.42,.86);
  slab.rotation.z=i%2?.18:-.13;
  beam(p,[-.12,-.03,.12],[.12,.02,.12],.011,0xf2d69c);
 }
 for(let i=0;i<4;i++){const p=orb(g,.026,c,Math.sin(i*1.8)*.21,.7,Math.cos(i*1.8)*.21,shine(c,.12));moving(p,"sandGrain");p.userData.phase=i*.2;}
}
function featherSculpture(g,grade){
 const n=grade<3?2:grade<5?3:4;
 for(let i=0;i<n;i++){
  const side=i%2?1:-1,p=node(g,side*.045,.29,0,"quill");p.rotation.z=side*(.28+i*.08);p.rotation.y=i*.55;p.userData.side=side;
  tube(p,[[0,0,0],[side*.09,.30,0],[side*.14,.59,.04],[side*.13,.72+grade*.035,.09]],.014,ivory);
  for(let j=0;j<5;j++){const h=.12+j*.12,w=.14*Math.sin((j+1)*Math.PI/6);const f=node(p,side*.14*h/.8,h,0,"vane");f.userData.side=side;f.userData.phase=j*.6;folded(f,[[0,0,0],[side*w,.09,-.015],[side*w*.75,.23,.035],[0,.16,.025],[side*w*.42,.105,.055]],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]],j%2?0xd5c7e7:materials.feather);}
 }
}
const sculpt={paper:paperSculpture,poison:poisonSculpture,wax:waxSculpture,thread:threadSculpture,coal:coalSculpture,water:waterSculpture,sand:sandSculpture,feather:featherSculpture};

// Ingredient modules are attached to the working structure, not floating rank gems.
function ingredient(g,root,x,y,z,s=.37){
 const p=node(g,x,y,z);p.scale.setScalar(s);
 switch(root){
 case "paper":blade(p,.53,.20,ivory,.08);break;
 case "poison":{const o=mesh(p,new THREE.SphereGeometry(.18,9,7),materials.poison,0,.20,0,shine(materials.poison,.25));o.scale.y=1.4;cyl(p,.08,.1,.08,brass,0,.44,0,8);break;}
 case "wax":{const d=cyl(p,.20,.20,.09,materials.wax,0,.20,0,12);d.rotation.x=Math.PI/2;ring(p,.15,.016,brass,0,.20,.055,true);break;}
 case "thread":cyl(p,.19,.19,.35,materials.thread,0,.22,0,10);for(const h of [.04,.39])cyl(p,.23,.23,.055,brass,0,h,0,10);beam(p,[-.15,.12,.12],[.14,.29,.12],.016,ivory);break;
 case "coal":{const o=orb(p,.21,materials.coal,0,.20,0);o.scale.y=1.25;const c=0xf99a48;tube(p,[[-.08,.05,.12],[.06,.19,.18],[-.04,.31,.12]],.022,c,shine(c,.65));break;}
 case "water":{const o=mesh(p,new THREE.SphereGeometry(.17,10,8),materials.water,0,.20,0,shine(materials.water,.20));o.scale.y=1.5;break;}
 case "sand":cyl(p,.10,.20,.18,materials.sand,0,.09,0,6);cyl(p,.19,.08,.18,materials.sand,0,.31,0,6);break;
 case "feather":{const q=quill(p,materials.feather,0,0,0,-.35);q.scale.setScalar(.67);break;}
 }
 return p;
}
function frame(g,c=brass,h=.70,width=.25){
 for(const s of [-1,1])tube(g,[[s*width,.2,0],[s*(width+.03),.42,0],[s*width,h,0]],.033,c);
 beam(g,[-width,h,0],[width,h,0],.034,c);
}
function lens(g,c,stage){
 const p=node(g,0,.78,0,"lens");const r=.19+stage*.022;
 ring(p,r,.043,brass,0,0,0,true);
 mesh(p,new THREE.SphereGeometry(r*.85,12,8),c,0,0,0,shine(c,.24)).scale.z=.25;
 cyl(g,.09,.17,.48,dark,0,.44,0,6);
 for(const s of [-1,1])beam(g,[s*.19,.25,0],[s*r,.76,0],.03,brass);
}
function nozzle(g,c,stage,angle=-.55){
 const p=node(g,0,.61,0);p.rotation.x=angle;
 cyl(p,.12+stage*.018,.19,.44,dark,0,.12,0,10);
 cyl(p,.15+stage*.018,.15+stage*.018,.07,brass,0,.36,0,10);
 cyl(p,.085,.085,.015,c,0,.401,0,10,shine(c,.5));
 for(const s of [-1,1])beam(g,[s*.22,.25,0],[s*.18,.62,0],.04,brass);
}
function press(g,c,stage){
 frame(g,brass,.94+stage*.06,.25);
 const p=node(g,0,.68,0,"stamp");
 cyl(p,.08,.08,.42,brass,0,.16,0,8);
 cyl(p,.23,.20,.12,c,0,-.08,0,12);
 cyl(g,.27,.29,.07,c,0,.24,0,12);
}
function openArchive(g,c,stage){
 const p=node(g,0,.30,0);p.scale.set(.82,.86,.82);book(p,c);
 if(stage>=2){const n=node(g,-.23,.32,-.12);n.rotation.y=.7;blade(n,.52,.13,c,.08);}
 if(stage>=3){const n=node(g,.24,.32,-.11);n.rotation.y=-.7;blade(n,.60,.12,ivory,-.08);}
}
function wingMachine(g,c,stage,kite=false){
 const p=node(g,0,-.03,0);p.scale.set(.9,.94,.9);bird(p,kite);
 if(stage>=2){for(const s of [-1,1]){const v=node(g,s*.12,.62,.12,"wing");v.userData.side=s;blade(v,.42,.11,c,s*.13);v.rotation.z=-s*.6;}}
}
function reservoir(g,c,stage){
 cyl(g,.24,.29,.09,dark,0,.24,0,8);
 const o=mesh(g,new THREE.SphereGeometry(.20+stage*.012,12,9),c,0,.55,0,shine(c,.3));o.scale.y=1.35;moving(o,"liquid");
 for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const p=node(g,0,.22,0);p.rotation.y=a;tube(p,[[.26,0,0],[.28,.30,0],[.13,.61,0]],.035,brass);}
 cyl(g,.10,.15,.12,brass,0,.88,0,8);
}
function spoolFrame(g,c,stage,radial=false){
 frame(g,brass,.88+stage*.035,.27);
 for(let i=0;i<3+stage;i++){const h=.31+i*.51/(2+stage);beam(g,[-.24,h,-.07],[.24,1.08-h,.07],.014,c);}
 const p=node(g,0,.56,0,"spool");cyl(p,.11,.11,.30,c,0,0,0,10).rotation.z=Math.PI/2;
 if(radial)for(let i=0;i<5;i++){const a=i*Math.PI*2/5;beam(g,[0,.62,0],[.29*Math.cos(a),.78,.29*Math.sin(a)],.012,c);}
}
function buildCraft(g,design,stage,c){
 switch(design){
 case "glass-prism":lens(g,0x88d8de,stage);if(stage>=2)lens(node(g,0,-.17,-.19),0xe8bd77,1);break;
 case "steam-geyser":nozzle(g,0xa5d7e8,stage,-.08);for(const s of [-1,1])tube(g,[[s*.25,.22,0],[s*.31,.46,0],[s*.18,.61,0]],.065,materials.water);break;
 case "paper-lantern":{const p=node(g,0,-.12,0);lantern(p,0xf3a44f,true);for(let i=0;i<3;i++){const q=node(g,0,.44,0);q.rotation.y=i*2.094;blade(node(q,.21,0,0),.43,.10,ivory,.08);}break;}
 case "phoenix-fold":wingMachine(g,0xf3a44f,stage);for(const s of [-1,1]){const p=node(g,s*.13,.55,.14,"flame");blade(p,.43,.10,0xe9904b,s*.10);p.rotation.z=-s*.55;}break;
 case "venom-tide":waterSculpture(g,stage+1,materials.poison);for(const s of [-1,1])ingredient(g,"sand",s*.23,.18,0,.75);break;
 case "venom-quill":reservoir(g,materials.poison,stage);quill(g,ivory,.05,.75,0,-.4).scale.setScalar(.55);break;
 case "viper-web":spoolFrame(g,materials.thread,stage,true);for(const s of [-1,1])tube(g,[[s*.22,.25,0],[s*.30,.63,.1],[s*.12,.88,.12]],.026,materials.poison);break;
 case "cursed-seal":waxSculpture(g,stage+1);for(let i=0;i<3;i++)ingredient(g,"poison",Math.sin(i*2.1)*.24,.31,Math.cos(i*2.1)*.24,.48);break;
 case "sandstorm":sandSculpture(g,stage+1);for(const s of [-1,1])quill(g,materials.feather,s*.20,.40,0,-s*.55).scale.setScalar(.48);break;
 case "crane-fold":wingMachine(g,ivory,stage);break;
 case "seal-press":press(g,materials.wax,stage);break;
 case "living-manuscript":openArchive(g,ivory,stage);for(const s of [-1,1])tube(g,[[s*.25,.37,0],[s*.30,.60,0],[s*.13,1.0,0]],.018,materials.thread);break;
 case "clay-sentinel":{const p=node(g,0,-.12,0);guardian(p,materials.sand);for(const s of [-1,1])blade(node(g,s*.24,.45,0),.39,.10,ivory,s*.07);break;}
 case "wind-kite":wingMachine(g,materials.thread,stage,true);break;
 case "frost-quill":{for(const s of [-1,1]){const p=node(g,s*.13,.22,0);p.rotation.z=-s*.25;blade(p,.79+stage*.05,.17,0xa5def4,s*.08);}quill(g,materials.feather,0,.48,0,.18).scale.setScalar(.58);break;}
 case "toxic-furnace":reservoir(g,0x7ba745,stage);for(let i=0;i<3;i++)ingredient(g,"coal",Math.sin(i*2.1)*.22,.21,Math.cos(i*2.1)*.22,.83);break;
 case "ember-loom":spoolFrame(g,0xdd914d,stage);for(const s of [-1,1])ingredient(g,"coal",s*.24,.24,.12,.8);break;
 case "cinder-stamp":press(g,0xb34e42,stage);for(const s of [-1,1])ingredient(g,"coal",s*.24,.32,.10,.65);break;
 case "venom-script":openArchive(g,0xb0c879,stage);reservoir(node(g,0,-.05,-.19),materials.poison,1);break;
 case "blight-loom":spoolFrame(g,materials.poison,stage,true);for(const s of [-1,1])ingredient(g,"sand",s*.24,.23,.11,.78);break;
 case "venom-stamp":press(g,materials.poison,stage);quill(g,materials.feather,.19,.59,0,-.5).scale.setScalar(.48);break;
 case "river-script":openArchive(g,0xa7d9e9,stage);for(const s of [-1,1])tube(g,[[s*.24,.32,0],[s*.27,.57,.10],[s*.10,.83,.10]],.035,materials.water);break;
 case "steam-folio":openArchive(g,ivory,stage);nozzle(node(g,0,-.13,-.08),0xc5e4e5,stage,-.9);break;
 case "venom-font":reservoir(g,materials.poison,stage);for(let i=0;i<3;i++){const p=node(g,0,.22,0);p.rotation.y=i*2.094;tube(p,[[.19,0,0],[.29,.20,0],[.18,.34,.08]],.045,materials.water);}break;
 case "frost-seal":waxSculpture(g,stage+1);for(const s of [-1,1])blade(node(g,s*.22,.24,.07),.56,.10,0xa5def4,s*.08);break;
 case "ash-kite":wingMachine(g,0xbda8a1,stage,true);for(const s of [-1,1])ingredient(g,"coal",s*.19,.34,.07,.8);break;
 default:sculpt.paper(g,stage+1);
 }
}

function mortarSculpt(g,c,stage,heavy=false){
 const cradle=node(g,0,.32,0);cyl(cradle,.23,.31,.17,dark,0,0,0,8);
 for(const s of [-1,1]){const p=node(g,s*.20,.25,0);tube(p,[[0,0,-.19],[0,.15,-.12],[0,.35,.02],[0,.30,.20]],.052,brass);}
 const count=stage>=3&&!heavy?2:1;
 for(let i=0;i<count;i++){const p=node(g,(i-(count-1)/2)*.22,.53,-.03,"recoil");p.rotation.x=-.70;const rad=heavy?.18:.115;
 cyl(p,rad,rad*1.23,.42+stage*.045,dark,0,.15,0,10);
 cyl(p,rad*1.18,rad*1.18,.075,brass,0,.40+stage*.025,0,10);
 cyl(p,rad*.70,rad*.70,.013,0x241e24,0,.444+stage*.025,0,10);
 cyl(p,rad*1.10,rad*1.10,.055,c,0,.04,0,10);
 }
 if(heavy){const p=node(g,0,.35,-.20);coalSculpture(p,stage+1);p.scale.setScalar(.57);}
}
function controlRig(g,c,stage,rewind=false){
 if(rewind){sandSculpture(g,stage+2);for(const s of [-1,1])tube(g,[[s*.29,.20,0],[s*.35,.49,0],[s*.25,.83,0],[0,1.04,0]],.028,materials.water);return;}
 const n=stage>=3?3:2;for(let i=0;i<n;i++){const a=(i-(n-1)/2)*1.7,p=node(g,0,.21,0);p.rotation.y=a;
 const arm=node(p,0,0,0,"arm");arm.userData.side=i%2?1:-1;
 tube(arm,[[.12,0,0],[.29,.32,0],[.20,.65,0],[.04,.85,0],[-.18,.80,0]],.046,brass);
 for(const x of [-.18,-.07,.04])beam(arm,[x,.80,0],[x+.035,.42,.045],.008,materials.thread);
 ingredient(arm,"wax",-.11,.39,0,.55);
 }
 const p=node(g,0,.28,0);reservoir(p,c,stage);p.scale.setScalar(.62);
}
function fanSculpt(g,c,stage,vertical=true){
 const p=node(g,0,.68,0,"spool");if(!vertical)p.rotation.x=Math.PI/2;
 cyl(g,.10,.22,.48,dark,0,.44,0,8);
 for(let i=0;i<3+stage;i++){const a=i*Math.PI*2/(3+stage),q=node(p,0,0,0);q.rotation.z=a;blade(q,.29,.105,i%2?c:ivory,.08);}
 orb(p,.095,brass,0,0,.05);ring(p,.31,.018,brass,0,0,0,true);
}
function bloomSculpt(g,c,stage){
 cyl(g,.26,.30,.10,dark,0,.24,0,8);cyl(g,.24,.24,.025,c,0,.303,0,12,shine(c,.25));
 for(let i=0;i<4+stage;i++){const a=i*Math.PI*2/(4+stage),p=node(g,0,.32,0);p.rotation.y=a;
 tube(p,[[.12,0,0],[.28,.17,0],[.23,.37,.03],[.15,.50,.03]],.025,0x516c41);
 const petal=node(p,.13,.28,.03,"page");petal.userData.phase=i*.8;petal.rotation.z=-.65;blade(petal,.35,.13,i%2?c:ivory,.10);
 }
 const seed=mesh(g,new THREE.SphereGeometry(.14,10,8),c,0,.53,0,shine(c,.36));seed.scale.y=1.45;moving(seed,"liquid");
}
function ballistaSculpt(g,c,stage,air=false){
 const p=node(g,0,.54,0);p.rotation.x=air?-.55:.06;
 cube(p,.13,.11,.51,dark,0,0,0);
 for(const s of [-1,1])tube(p,[[0,0,.12],[s*.24,.07,.10],[s*.32,.09,-.07]],.032,brass);
 beam(p,[-.32,.09,-.07],[.32,.09,-.07],.009,materials.thread);
 const bolt=node(p,0,.08,.03,"recoil");bolt.rotation.x=Math.PI/2;blade(bolt,.48,.075,c,.01);
 for(const s of [-1,1])beam(g,[s*.22,.22,0],[s*.07,.52,0],.034,brass);
 if(stage>=2)for(const s of [-1,1])ingredient(g,air?"feather":"paper",s*.23,.33,-.12,.65);
}
function altarSculpt(g,c,stage,kind=0){
 const p=node(g,0,.21,0);cyl(p,.25,.30,.09,dark,0,0,0,6);
 if(kind===0){for(let i=0;i<3;i++){const q=node(p,0,0,0);q.rotation.y=i*2.094;const s=node(q,.23,.12,0);blade(s,.65,.105,c,-.09);}const q=node(p,0,.48,0,"stamp");const d=cyl(q,.18,.18,.07,c,0,0,0,12);d.rotation.x=Math.PI/2;ring(q,.13,.016,brass,0,0,.048,true);}
 else if(kind===1){const q=node(p,0,-.12,0);openArchive(q,c,stage);for(const s of [-1,1])tube(p,[[s*.25,.02,0],[s*.29,.34,0],[s*.1,.69,0]],.024,brass);}
 else {frame(p,brass,.72,.25);for(let i=0;i<3+stage;i++){const x=(i-(2+stage)/2)*.09;beam(p,[x,.69,0],[x*.6,.23,.10],.011,c);}const q=node(p,0,.43,.10,"spool");cyl(q,.13,.14,.20,c,0,0,0,8).rotation.z=Math.PI/2;}
}
function capacitorSculpt(g,c,stage,kind=0){
 if(kind===0){openArchive(g,ivory,stage);const p=node(g,0,.28,-.20);coalSculpture(p,stage+1);p.scale.setScalar(.55);for(const s of [-1,1])tube(g,[[s*.24,.33,0],[s*.30,.60,0],[s*.11,.84,0]],.018,materials.thread);}
 else if(kind===1){fanSculpt(g,c,stage);for(const s of [-1,1])ingredient(g,"coal",s*.23,.22,0,.7);}
 else if(kind===2){compass(g,c);for(const s of [-1,1])ingredient(g,"wax",s*.24,.25,.05,.6);}
 else if(kind===3){reservoir(g,c,stage);for(const s of [-1,1])tube(g,[[s*.22,.22,0],[s*.32,.48,0],[s*.15,.78,0]],.036,brass);}
 else {sandSculpture(g,stage+1);for(const s of [-1,1])tube(g,[[s*.22,.22,0],[s*.30,.48,0],[s*.12,.85,0]],.025,materials.thread);}
}
function trapSculpt(g,c,stage,kind=0){
 if(kind===0){const p=node(g,0,.24,0);for(let i=0;i<3;i++){const q=node(p,0,0,i*.10-.1);q.rotation.x=.25;folded(q,[[-.27,.03,0],[.27,.03,0],[.22,.38,.02],[-.22,.38,.02],[0,.19,.10]],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]],i%2?c:ivory);}press(node(g,0,-.16,-.10),c,stage);}
 else {frame(g,brass,.79,.28);for(const s of [-1,1])beam(g,[s*.27,.76,0],[-s*.23,.27,.12],.018,c);cyl(g,.20,.27,.12,c,0,.25,0,6);blade(node(g,0,.34,0),.47,.09,ivory,.05);}
}
function buildNewCraft(g,design,stage,c){
 switch(design){
 case "solar-bombard":mortarSculpt(g,0xf6a34d,stage,true);break;
 case "puppet-master":controlRig(g,materials.poison,stage);break;
 case "chronos-engine":controlRig(g,materials.sand,stage,true);break;
 case "patient-zero":bloomSculpt(g,materials.poison,stage);for(const s of [-1,1])tube(g,[[s*.22,.23,0],[s*.33,.53,.03],[s*.10,.79,.08]],.015,materials.thread);break;
 case "stasis-sanctuary":{for(let i=0;i<3;i++){const p=node(g,0,.22,0);p.rotation.y=i*2.094;blade(node(p,.20,0,0),.72+stage*.06,.16,0xc4e7f2,-.11);}const p=node(g,0,.32,0);waxSculpture(p,stage);p.scale.setScalar(.62);break;}
 case "tempest-engine":fanSculpt(g,0xa0d6eb,stage,false);for(const s of [-1,1])tube(g,[[s*.20,.25,0],[s*.33,.44,.08],[0,.77,.15]],.046,materials.water);break;
 case "sealbolt-ballista":ballistaSculpt(g,ivory,stage);break;
 case "silk-sluice":nozzle(g,materials.water,stage,-1.1);spoolFrame(node(g,0,-.19,-.18),materials.thread,1);break;
 case "incandescent-loom":spoolFrame(g,0xf3a34c,stage);lens(node(g,0,-.15,.18),0xffc57e,stage);break;
 case "suture-quill":ballistaSculpt(g,materials.thread,stage);for(const s of [-1,1])tube(g,[[s*.25,.25,0],[s*.27,.58,0],[0,.79,0]],.017,materials.poison);break;
 case "skipping-droplet":{const p=node(g,0,.20,0);for(let i=0;i<3;i++){const a=i*2.094,q=node(p,0,.08,0);q.rotation.y=a;const n=node(q,.18,.15,0);n.rotation.z=-.38;waterSculpture(n,1,materials.water);n.scale.setScalar(.53);}}break;
 case "steam-coil":{nozzle(g,0xace1e9,stage,-.12);for(let i=0;i<4+stage;i++){const q=node(g,0,.35+i*.075,0);ring(q,.18,.025,brass,0,0,0);}}break;
 case "venom-ricochet":fanSculpt(g,materials.poison,stage);ingredient(g,"sand",0,.22,.20,.72);break;
 case "blot-garden":bloomSculpt(g,materials.poison,stage);break;
 case "kiln-mortar":mortarSculpt(g,materials.sand,stage);break;
 case "signal-rocket":{const p=node(g,0,.27,0);p.rotation.z=-.28;cyl(p,.11,.15,.62,materials.wax,0,.34,0,8);cone(p,.12,.23,brass,0,.75,0,8);for(const s of [-1,1])blade(node(p,s*.1,.12,0),.28,.10,materials.feather,s*.04);}break;
 case "tide-stamp":press(g,materials.water,stage);cyl(g,.30,.30,.06,materials.water,0,.24,0,12,shine(materials.water));break;
 case "spore-rocket":{reservoir(g,materials.poison,stage);for(const s of [-1,1])nozzle(node(g,s*.18,-.04,0),materials.poison,1,-.55);break;}
 case "silt-snare":trapSculpt(g,materials.sand,stage,1);break;
 case "solar-codex":capacitorSculpt(g,0xf5bf72,stage,0);break;
 case "overcharge-spindle":capacitorSculpt(g,0xdba05f,stage,1);break;
 case "fortune-seal":capacitorSculpt(g,materials.wax,stage,2);break;
 case "far-reaching-quill":lens(g,materials.water,stage);for(const s of [-1,1]){const p=node(g,s*.24,.25,0);p.rotation.z=-s*.30;blade(p,.65,.10,materials.feather,s*.08);}break;
 case "catalytic-reactor":capacitorSculpt(g,materials.poison,stage,3);break;
 case "enduring-script":openArchive(g,0xc5d299,stage);ingredient(g,"sand",0,.68,.16,.95);break;
 case "mark-of-ruin":altarSculpt(g,materials.wax,stage,0);ingredient(g,"poison",0,.22,.24,.8);break;
 case "binding-testament":altarSculpt(g,materials.thread,stage,1);break;
 case "miasma-crucible":{reservoir(g,materials.poison,stage);for(let i=0;i<3;i++){const a=i*2.094,p=node(g,Math.sin(a)*.22,.21,Math.cos(a)*.22);coalSculpture(p,1);p.scale.setScalar(.40);}break;}
 case "tension-clock":capacitorSculpt(g,materials.sand,stage,4);break;
 case "dune-harrier":ballistaSculpt(g,materials.feather,stage,true);break;
 default:return false;
 }
 return true;
}

export function makeAtlasTower(t){
 const g=new THREE.Group(),stage=t.stage??0,grade=t.grade??Number(t.type?.match(/-([2-6])$/)?.[1]??1);
 const root=t.root??t.type?.replace(/-[2-6]$/,"")??"paper",family=stage?t.family:root,c=t.color??materials[root]??brass;
 foot(g,c,grade,stage);
 const core=node(g);g.userData.motionCore=core;g.userData.motionFamily=family;g.userData.motionGrade=grade;g.userData.motionStage=stage;g.userData.motionInterval=t.interval??.9;g.userData.motionPower=t.power;
 if(!stage){(sculpt[root]??sculpt.paper)(core,grade);}
 else{
  const recipe=t.design?{design:t.design,roots:t.damageRoots}:designFamilies[t.type];
  const design=recipe?.design??t.type;
  if(t.power==="nuker"&&design==="venom-tide"){reservoir(core,materials.poison,stage);for(const s of [-1,1])nozzle(node(core,s*.16,-.09,0),materials.poison,stage,-.22);}
  else if(design==="ash-kite"||design==="frost-quill")mortarSculpt(core,design==="ash-kite"?materials.coal:materials.water,stage);
  else if(design==="steam-geyser"&&t.power==="boost"){fanSculpt(core,materials.water,stage);for(const s of [-1,1])tube(core,[[s*.23,.24,0],[s*.31,.48,0],[s*.14,.71,0]],.035,materials.water);}
  else if(design==="venom-stamp"&&t.power==="executioner"){const q=node(core,0,.26,0);frame(q,brass,.78,.25);blade(node(q,0,.10,.09,"recoil"),.64,.15,materials.poison,.09);ingredient(q,"wax",0,.42,.16,.60);}
  else if(t.power==="boost"&&design==="paper-lantern")capacitorSculpt(core,0xf4c17e,stage,0);
  else if(t.power==="curse"&&design==="toxic-furnace")altarSculpt(core,materials.poison,stage,0);
  else if(t.power==="vision"){lens(core,0xcce7f4,stage);for(const s of [-1,1])blade(node(core,s*.20,.24,0),.62,.10,ivory,s*.08);}
  else if(!buildNewCraft(core,design,stage,c))buildCraft(core,design,stage,c);
  // Three source materials read as functional fittings around the main structure.
  (recipe?.roots??[root]).forEach((r,i)=>{
    const a=i*Math.PI*2/3+.3;const p=ingredient(core,r,Math.sin(a)*.25,.20,Math.cos(a)*.25,.54+(stage-1)*.04);p.rotation.y=a;
  });
  // Additional capacity on higher stages: actual working mechanisms, not hovering rank rings.
  if(stage>=2){for(const s of [-1,1]){const p=node(core,s*.26,.20,-.12);tube(p,[[0,0,0],[s*.045,.23,0],[0,.40,0]],.025,brass);ingredient(p,recipe?.roots?.[stage%3]??root,0,.28,0,.46);}}
  if(stage>=3){const a=node(core,0,.18,-.24);frame(a,brass,.72+stage*.05,.16);}
  if(stage===4){for(const s of [-1,1]){const p=node(core,s*.22,.48,-.12);blade(p,.49,.095,recipe?.roots?.includes("paper")?ivory:materials[root]??c,s*.06);p.rotation.z=-s*.20;}}
  core.scale.set(1,1+(stage-1)*.065,1);
 }
 if(t.temp)cyl(g,.43,.43,.022,0x8eb8bd,0,.035,0,16);
 return g;
}
