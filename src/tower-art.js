import { batchDetails, reflections, taperedTube } from "./atelier.js";
import * as THREE from "three";

// Small, readable, original magical objects. Local coordinates are in board tiles.
// Polished hardware, satin pigments and sharply folded paper share one scale.
const palette={parchment:0xf4e6c7,paper:0xfff2d7,edge:0xbca47b,brass:0xc49a55,gold:0xf3cb83,ink:0x39354f,base:0x5c5147,shadow:0x78634e};
const polished={roughness:.19,metalness:.09,flatShading:false,envMap:reflections(),envMapIntensity:.9};
function mat(color,opts={}){
  const metal=color===brass||color===palette.brass||color===palette.gold;
  const finish=metal?{...polished,roughness:.29,metalness:.72,envMapIntensity:.74}:
    color===dark?{...polished,roughness:.36,metalness:.42}:
    color===materials.wax||color===materials.thread?{...polished,roughness:.34}:{roughness:.74,flatShading:true};
  return new THREE.MeshStandardMaterial({color,...finish,...opts});
}
function mesh(g,geo,color,x=0,y=0,z=0,opts={}){
  const m=new THREE.Mesh(geo,mat(color,opts));m.position.set(x,y,z);g.add(m);return m;
}
const cube=(g,w,h,d,c,x,y,z,o)=>mesh(g,new THREE.BoxGeometry(w,h,d),c,x,y,z,o);
const cyl=(g,r1,r2,h,c,x,y,z,n=8,o)=>mesh(g,new THREE.CylinderGeometry(r1,r2,h,n),c,x,y,z,o);
const cone=(g,r,h,c,x,y,z,n=5,o)=>mesh(g,new THREE.ConeGeometry(r,h,n),c,x,y,z,o);
const gem=(g,r,c,x,y,z,o)=>mesh(g,new THREE.OctahedronGeometry(r),c,x,y,z,o);
const orb=(g,r,c,x,y,z,o)=>mesh(g,new THREE.IcosahedronGeometry(r,0),c,x,y,z,o);
function ring(g,r,t,c,x,y,z,vertical=false){
  const m=mesh(g,new THREE.TorusGeometry(r,t,6,24),c,x,y,z);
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
function quill(g,c=0xc5a5dc,x=0,y=.55,z=0,tilt=0){
 const q=new THREE.Group();g.add(q);q.position.set(x,y,z);q.rotation.z=tilt;moving(q,"quill");
 beam(q,[0,-.12,0],[.13,.85,0],.016,palette.brass,6);
 for(let i=0;i<5;i++){const h=.10+i*.135,w=.14*Math.sin((i+1)*Math.PI/6),cx=.13*h/.85;for(const side of [-1,1]){
 const vane=new THREE.Group();q.add(vane);vane.position.set(cx,h,0);vane.userData.side=side;vane.userData.phase=i*.65;moving(vane,"vane");
 folded(vane,[[0,0,0],[side*w,.07,0],[side*w*.56,.20,.018],[.035,.16,0],[side*w*.45,.085,.036]],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]],c);
 }}
 return q;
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
function bird(g,kite=false){
 cyl(g,.11,.22,.26,palette.brass,0,.45,0,6);
 const body=new THREE.Group();g.add(body);body.position.y=.94;moving(body,"birdBody");
 const c=kite?0x76b49b:palette.paper;
 folded(body,[[0,.14,-.28],[-.08,.06,.18],[0,.27,0],[.08,.06,.18]],[[0,1,2],[0,2,3],[1,3,2]],c);
 for(const side of [-1,1]){const pivot=new THREE.Group();body.add(pivot);pivot.position.x=side*.035;const w=folded(pivot,[[0,.14,-.22],[0,.27,0],[side*.39,.14,.01],[side*.18,-.12,.10],[0,.06,.26]],[[0,1,2],[0,2,3],[1,4,3],[1,3,2]],c);beam(pivot,[0,.14,-.22],[side*.39,.14,.01],.011,brass);
   folded(pivot,[[0,.26,.01],[side*.30,.16,.01],[side*.17,.18,.086]],[[0,1,2]],kite?materials.thread:palette.gold);
   moving(pivot,"wing");pivot.userData.side=side;}
 if(kite){beam(g,[0,.54,0],[0,.91,0],.018,palette.brass);const tail=quill(body,0xc5a5dc,0,-.04,.18,.5);tail.scale.setScalar(.48);}
 else{beam(body,[0,.11,-.18],[0,.42,-.27],.035,palette.parchment);cone(body,.072,.18,palette.gold,0,.43,-.30,4).rotation.x=-Math.PI/2;}
}
function guardian(g,c){cyl(g,.24,.31,.19,0xb28c68,0,.43,0,6);cube(g,.39,.38,.25,c,0,.76,0);orb(g,.19,0xd2ad81,0,1.12,0);for(const x of [-.26,.26]){const arm=moving(cube(g,.16,.42,.18,0xb28c68,x,.76,0),"arm");arm.userData.side=Math.sign(x);}gem(g,.10,0x79cae7,0,.84,.17);}
// Sculptural atlas redesign. No changes to the combat rules: motion and geometry only.
// Every recipe follows its original family through the actual crafting ancestry.
const designFamilies = {"glass-prism":{"design":"glass-prism","roots":["coal","sand","water"]},"steam-geyser":{"design":"steam-geyser","roots":["coal","water","wax"]},"paper-lantern":{"design":"paper-lantern","roots":["coal","paper","wax"]},"phoenix-fold":{"design":"phoenix-fold","roots":["coal","feather","paper"]},"venom-tide":{"design":"venom-tide","roots":["poison","water","sand"]},"venom-quill":{"design":"venom-quill","roots":["poison","feather","paper"]},"viper-web":{"design":"viper-web","roots":["poison","thread","feather"]},"cursed-seal":{"design":"cursed-seal","roots":["poison","wax","paper"]},"sandstorm":{"design":"sandstorm","roots":["sand","feather","thread"]},"crane-fold":{"design":"crane-fold","roots":["paper","feather","thread"]},"seal-press":{"design":"seal-press","roots":["paper","wax","sand"]},"living-manuscript":{"design":"living-manuscript","roots":["paper","thread","wax"]},"clay-sentinel":{"design":"clay-sentinel","roots":["water","sand","paper"]},"wind-kite":{"design":"wind-kite","roots":["feather","thread","water"]},"frost-quill":{"design":"frost-quill","roots":["water","feather","sand"]},"toxic-furnace":{"design":"toxic-furnace","roots":["coal","poison","wax"]},"ember-loom":{"design":"ember-loom","roots":["coal","thread","poison"]},"cinder-stamp":{"design":"cinder-stamp","roots":["coal","thread","wax"]},"venom-script":{"design":"venom-script","roots":["coal","paper","poison"]},"blight-loom":{"design":"blight-loom","roots":["sand","thread","poison"]},"venom-stamp":{"design":"venom-stamp","roots":["feather","poison","wax"]},"river-script":{"design":"river-script","roots":["paper","thread","water"]},"steam-folio":{"design":"steam-folio","roots":["coal","paper","water"]},"venom-font":{"design":"venom-font","roots":["poison","water","wax"]},"frost-seal":{"design":"frost-seal","roots":["feather","water","wax"]},"ash-kite":{"design":"ash-kite","roots":["coal","feather","sand"]},"sevenfold-prism":{"design":"glass-prism","roots":["coal","sand","water"]},"pressure-font":{"design":"steam-geyser","roots":["coal","water","wax"]},"beacon-lantern":{"design":"paper-lantern","roots":["coal","paper","wax"]},"solar-phoenix":{"design":"phoenix-fold","roots":["coal","feather","paper"]},"venom-delta":{"design":"venom-tide","roots":["poison","water","sand"]},"plague-quill":{"design":"venom-quill","roots":["poison","feather","paper"]},"serpent-loom":{"design":"viper-web","roots":["poison","thread","feather"]},"hex-press":{"design":"cursed-seal","roots":["poison","wax","paper"]},"dune-tempest":{"design":"sandstorm","roots":["sand","feather","thread"]},"whisper-crane":{"design":"crane-fold","roots":["paper","feather","thread"]},"bastion-crest":{"design":"seal-press","roots":["paper","wax","sand"]},"glyph-loom":{"design":"living-manuscript","roots":["paper","thread","wax"]},"terracotta-guardian":{"design":"clay-sentinel","roots":["water","sand","paper"]},"gale-kite":{"design":"wind-kite","roots":["feather","thread","water"]},"winter-quill":{"design":"frost-quill","roots":["water","feather","sand"]},"miasma-furnace":{"design":"toxic-furnace","roots":["coal","poison","wax"]},"cinder-loom":{"design":"ember-loom","roots":["coal","thread","poison"]},"flame-seal":{"design":"cinder-stamp","roots":["coal","thread","wax"]},"blight-manuscript":{"design":"venom-script","roots":["coal","paper","poison"]},"venom-sieve":{"design":"blight-loom","roots":["sand","thread","poison"]},"toxic-sigil":{"design":"venom-stamp","roots":["feather","poison","wax"]},"tidal-manuscript":{"design":"river-script","roots":["paper","thread","water"]},"mist-archive":{"design":"steam-folio","roots":["coal","paper","water"]},"blight-font":{"design":"venom-font","roots":["poison","water","wax"]},"glacial-seal":{"design":"frost-seal","roots":["feather","water","wax"]},"cinder-kite":{"design":"ash-kite","roots":["coal","feather","sand"]},"dawn-archive":{"design":"glass-prism","roots":["coal","sand","water"]},"sunwing-guardian":{"design":"phoenix-fold","roots":["coal","feather","paper"]},"drowned-manuscript":{"design":"clay-sentinel","roots":["water","sand","paper"]},"widows-scripture":{"design":"venom-quill","roots":["poison","feather","paper"]},"royal-bulwark":{"design":"seal-press","roots":["paper","wax","sand"]},"whiteout":{"design":"frost-quill","roots":["water","feather","sand"]},"storm-loom":{"design":"viper-web","roots":["poison","thread","feather"]},"black-testament":{"design":"toxic-furnace","roots":["coal","poison","wax"]},"thousand-wing-guardian":{"design":"crane-fold","roots":["paper","feather","thread"]},"sands-of-eternity":{"design":"sandstorm","roots":["sand","feather","thread"]},"living-tapestry":{"design":"living-manuscript","roots":["paper","thread","wax"]},"caldera-engine":{"design":"steam-geyser","roots":["coal","water","wax"]},"infernal-loom":{"design":"ember-loom","roots":["coal","thread","poison"]},"blazing-crest":{"design":"cinder-stamp","roots":["coal","thread","wax"]},"plague-archive":{"design":"venom-script","roots":["coal","paper","poison"]},"toxic-weave":{"design":"blight-loom","roots":["sand","thread","poison"]},"blight-seal":{"design":"venom-stamp","roots":["feather","poison","wax"]},"tidebound-archive":{"design":"river-script","roots":["paper","thread","water"]},"vapor-codex":{"design":"steam-folio","roots":["coal","paper","water"]},"plague-geyser":{"design":"venom-font","roots":["poison","water","wax"]},"winter-crest":{"design":"frost-seal","roots":["feather","water","wax"]},"ashwing":{"design":"ash-kite","roots":["coal","feather","sand"]},"eternal-codex":{"design":"living-manuscript","roots":["paper","thread","wax"]},"venom-testament":{"design":"venom-quill","roots":["poison","feather","paper"]},"keepers-atlas":{"design":"seal-press","roots":["paper","wax","sand"]},"storm-of-leaves":{"design":"viper-web","roots":["poison","thread","feather"]},"solar-palimpsest":{"design":"glass-prism","roots":["coal","sand","water"]},"frozen-meridian":{"design":"frost-quill","roots":["water","feather","sand"]},"chronicle-of-dust":{"design":"sandstorm","roots":["sand","feather","thread"]},"skybound-scribe":{"design":"crane-fold","roots":["paper","feather","thread"]},"crimson-weave":{"design":"ember-loom","roots":["coal","thread","poison"]},"infernal-edict":{"design":"cinder-stamp","roots":["coal","thread","wax"]},"forbidden-codex":{"design":"venom-script","roots":["coal","paper","poison"]},"pestilent-tapestry":{"design":"blight-loom","roots":["sand","thread","poison"]},"pestilent-edict":{"design":"venom-stamp","roots":["feather","poison","wax"]},"tidal-codex":{"design":"river-script","roots":["paper","thread","water"]},"evermist-codex":{"design":"steam-folio","roots":["coal","paper","water"]},"blackwater-font":{"design":"venom-font","roots":["poison","water","wax"]},"absolute-seal":{"design":"frost-seal","roots":["feather","water","wax"]},"ashwing-sovereign":{"design":"ash-kite","roots":["coal","feather","sand"]}};
const materials={paper:0xf0dfb6,poison:0x83a747,wax:0xc12448,thread:0x138574,coal:0x40363a,water:0x178bd2,sand:0xc8a05f,feather:0xb7a2d2};
const brass=0xd59b53,dark=0x2a2331,ivory=0xf3e4c4;
const shine=(c,p=.22)=>({emissive:c,emissiveIntensity:p,roughness:.42});
function node(g,x=0,y=0,z=0,kind){
 const n=new THREE.Group();g.add(n);n.position.set(x,y,z);if(kind)moving(n,kind);return n;
}
function tube(g,points,r,c,opts={}){
 const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 return mesh(g,new THREE.TubeGeometry(path,Math.max(8,points.length*3),r,7,false),c,0,0,0,opts);
}
function blade(g,h,w,c,lean=.1){
 return folded(g,[[0,0,0],[-w,.28*h,.025],[0,.68*h,.09],[w,.34*h,.025],[lean,h,0],[0,.35*h,-.035]],[[0,1,5],[1,2,5],[2,4,5],[4,3,5],[3,0,5],[1,4,2],[2,4,3]],c);
}
// Turned profiles are specified from the foot to the lip in (radius, height).
function turned(parent,profile,color,options={},segments=20){
  return mesh(parent,new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),segments),color,0,0,0,options);
}
function foot(g,c,grade,stage){
  const sides=stage?12:24;
  turned(g,[[.39,.048],[.42,.07],[.415,.10],[.37,.118],[.35,.173],[0,.173]],dark,{},sides);
  turned(g,[[.412,.084],[.417,.094],[.415,.103],[.383,.115],[.379,.132],[.39,.15],[.38,.167],[.348,.175]],brass,{},sides);
  cyl(g,.345,.36,.02,0x212539,0,.17,0,sides);
  ring(g,.33,.011,palette.gold,0,.18,0);
  ring(g,.247,.012,brass,0,.18,0);
  const n=stage||grade;
  for(let i=0;i<n;i++){
    const a=(i-(n-1)*.5)*.31;
    const jewel=gem(g,.04,c,.29*Math.sin(a),.191,.29*Math.cos(a));
    jewel.rotation.y=a;jewel.scale.set(.85,.62,1.2);
  }
  if(stage){
    for(let i=0;i<6;i++){
      const p=node(g);p.rotation.y=i*Math.PI/3+Math.PI/6;
      cube(p,.066,.066,.095,brass,0,.15,-.356).rotation.x=-.23;
      gem(p,.041,c,0,.185,-.367);
    }
  }
}

// An open illuminated folio. The two leaves are cambered along the binding.
function folio(g,grade,color=ivory){
  const stand=node(g,0,.52,0);
  stand.rotation.x=.57;
  for(const side of [-1,1]){
    const leaf=node(stand,0,0,0);
    leaf.rotation.z=side*.23;
    cube(leaf,.365,.052,.53,0x293553,side*.18,-.048,0);
    cube(leaf,.34,.047,.486,0xd1a367,side*.17,.001,0);
    const points=[],faces=[];
    for(let j=0;j<=6;j++){
      const u=j/6,y=.028+.048*Math.sin(u*Math.PI);
      for(const z of [-.235,.235])points.push([side*u*.34,y,z]);
      if(j){const k=2*j;faces.push([k-2,k-1,k],[k,k-1,k+1]);}
    }
    folded(leaf,points,faces,color);
    for(const z of [-.185,.185]){
      beam(leaf,[side*.055,.057,z],[side*.17,.079,z],.008,brass);
      beam(leaf,[side*.17,.079,z],[side*.295,.054,z],.008,brass);
    }
    for(let j=0;j<5;j++){
      const z=(j-2)*.057;
      const w=j===4?.185:.265;
      beam(leaf,[side*.08,.07,z],[side*.165,.08,z],.007,0x64383a);
      beam(leaf,[side*.165,.08,z],[side*w,.07,z],.007,0x64383a);
    }
    for(const z of [-.227,.227])cube(leaf,.068,.065,.072,brass,side*.33,-.024,z);
  }
  beam(stand,[0,-.024,-.28],[0,-.024,.28],.037,brass,10);
  const ribbon=cube(stand,.068,.015,.20,materials.wax,.017,.038,.276);
  ribbon.rotation.x=.23;
  for(let i=0;i<Math.ceil(grade/2);i++){
    const page=node(stand,0,.045,0,"page");
    page.rotation.z=.49+i*.48;page.userData.phase=i*1.65;
    folded(page,[[0,0,-.21],[.30,.07,-.21],[.32,.12,.17],[0,0,.21],[.16,.085,0]],
      [[0,1,4],[1,2,4],[2,3,4],[3,0,4]],i%2?palette.parchment:palette.paper);
    // A gilt compass rose is embossed on the turned leaf.
    const crest=node(page,.16,.092,0);
    crest.rotation.z=.31;
    ring(crest,.065,.006,brass,0,0,0);
    for(let j=0;j<4;j++){
      const ray=node(crest);ray.rotation.y=j*Math.PI/2;
      gem(ray,.035,0x963b48,0,.004,.036).scale.set(.42,.15,1.45);
    }
  }
  const star=moving(gem(g,.093,palette.gold,0,.98+grade*.025,0,shine(0xffca55,.5)),"rune");
  star.scale.y=1.55;
}
function paperSculpture(g,grade){
  turned(g,[[.24,.18],[.25,.22],[.13,.265],[.09,.38],[.19,.42],[0,.42]],brass);
  folio(g,grade);
}
function poisonSculpture(g,grade){
  const c=0xb3fa5b;
  const vessel=node(g,0,.19,0,"vessel");
  vessel.scale.y=1+grade*.045;
  turned(vessel,[[.12,0],[.20,.05],[.254,.17],[.26,.31],[.22,.43],[.096,.56],[.096,.67]],
    0x73d68a,{...polished,transparent:true,opacity:.32,depthWrite:false});
  const elixir=turned(vessel,[[.115,.016],[.18,.06],[.235,.17],[.245,.30],[.222,.4],[.20,.407],[0,.397]],
    0x378a22,{...polished,emissive:0x76cf03,emissiveIntensity:.19});
  moving(elixir,"liquid");
  cyl(vessel,.13,.13,.067,brass,0,.655,0,16);
  cyl(vessel,.093,.075,.11,0x653d2a,0,.734,0,12);
  ring(vessel,.11,.018,palette.gold,0,.594,0);
  tube(vessel,[[.153,.12,.183],[.183,.247,.19],[.163,.393,.15],[.112,.49,.101]],.009,0xd4ffa4);
  for(let i=0;i<3+Math.floor(grade/2);i++){
    const vine=node(vessel);vine.rotation.y=i*2*Math.PI/(3+Math.floor(grade/2));
    tube(vine,[[.14,0,0],[.25,.09,.03],[.26,.22,.08],[.216,.34,.155]],.02,0x204836);
    const leaf=node(vine,.25,.135,.065);leaf.rotation.z=-.40;leaf.rotation.y=-.68;
    blade(leaf,.25,.078,i%2?0x419348:0x97ca42,-.055);
    const bubble=orb(vessel,.03,c,Math.cos(i*2)*.085,.44+i*.027,Math.sin(i*2)*.08,shine(c,.52));
    moving(bubble,"bubble").userData.phase=i*.25;
  }
}
function waxSculpture(g,grade){
  const c=materials.wax;
  turned(g,[[.24,.18],[.29,.22],[.272,.27],[.17,.31],[0,.31]],c);
  ring(g,.247,.018,brass,0,.268,0);
  const head=node(g,0,.64,0,"stamp");
  head.rotation.x=-.57;
  const r=.245+grade*.011;
  cyl(head,r,r+.014,.131,c,0,0,0,24).rotation.x=Math.PI/2;
  for(const z of [-.067,.067]){
    ring(head,r-.035,.019,palette.gold,0,0,z,true);
    for(let i=0;i<4;i++){
      const p=node(head,0,0,z);p.rotation.z=i*Math.PI/2;
      const ray=gem(p,.076,brass,0,.09,0);
      ray.scale.set(.58,1.24,.34);
    }
    gem(head,.059,0xffc375,0,0,z).scale.z=.62;
  }
  for(const s of [-1,1]){
    tube(g,[[.12*s,.20,.09],[.30*s,.40,.02],[.31*s,.65,-.046],[.20*s,.86,-.12]],.033,brass);
    gem(g,.061,c,s*.233,.831,-.115);
  }
  turned(head,[[.15,.21],[.115,.28],[.069,.35],[.14,.46],[.126,.525],[.085,.56],[0,.575]],0x772037,{...polished});
  ring(head,.103,.022,brass,0,.303,0);
}
function threadSculpture(g,grade){
  const harp=node(g,0,.18,0);
  for(const s of [-1,1]){
    tube(harp,[[s*.09,0,0],[s*.29,.23,0],[s*.31,.54,0],[s*.28,.74,0],[s*.346,.87,0]],.045,brass);
    tube(harp,[[s*.05,.04,.046],[s*.23,.23,.046],[s*.25,.54,.046],[s*.23,.78,.046]],.02,materials.thread);
    gem(harp,.076,materials.thread,s*.345,.88,0).scale.y=1.32;
  }
  tube(harp,[[-.30,.76,0],[-.15,.71,0],[.10,.79,0],[.29,.81,0]],.037,brass);
  const n=4+grade;
  for(let i=0;i<n;i++){
    const x=.4*(i/(n-1)-.5);
    beam(harp,[x*.64,.14,0],[x,.753+.27*x,0],.012,i%2?0x71edd1:0x268573);
  }
  const shuttle=node(harp,0,.164,0,"spool");
  cyl(shuttle,.156,.156,.19,materials.thread,0,0,0,16);
  for(const y of [-.10,.10])cyl(shuttle,.19,.19,.04,brass,0,y,0,16);
  for(let i=0;i<4;i++)ring(shuttle,.154,.012,0x68ddc1,0,-.06+.04*i,0);
}
function coalSculpture(g,grade){
  const heat=0xff6317,n=grade>=4?6:5;
  turned(g,[[.19,.17],[.23,.23],[.33,.31],[.34,.36],[.29,.38],[0,.38]],dark,{},10);
  ring(g,.32,.023,brass,0,.35,0);
  cyl(g,.30,.29,.03,heat,0,.38,0,12,shine(heat,.85));
  for(let i=0;i<n;i++){
    const p=node(g,0,.36,0,"coalChunk");p.rotation.y=i*Math.PI*2/n;
    const h=.26+grade*.033+(i%2)*.105;
    const rock=node(p,.176,.02,0);rock.rotation.z=-.25;
    const chunk=mesh(rock,new THREE.DodecahedronGeometry(.14),0x2b2836,0,.12,0);
    chunk.scale.set(.78,h/.25,.95);
    const line=tube(rock,[[.065,.018,.063],[.113,.088,.012],[.105,.145,.044],[.075,.12+h*.38,-.025]],.014,heat,shine(heat,.85));
    moving(line,"emberVein");
  }
  const flame=turned(g,[[.045,0],[.135,.12],[.125,.22],[.077,.32],[.003,.52]],0xff8b0d,shine(0xff730d,.76),7);
  flame.position.y=.52;flame.scale.y=1+grade*.06;moving(flame,"flame");
  const spark=gem(g,.132,0xffefa1,0,.78,0,shine(0xffcc22,.88));spark.scale.y=1.43;moving(spark,"flame");
  for(let i=0;i<3;i++){
    const p=orb(g,.033,0xffbc71,Math.sin(i*2.4)*.14,.94,Math.cos(i*2.4)*.14,shine(heat,.8));
    moving(p,"emberParticle");p.userData.phase=i*.24;
  }
}
function waterSculpture(g,grade,c=materials.water){
  turned(g,[[.23,.18],[.26,.22],[.316,.29],[.298,.318],[0,.318]],brass);
  cyl(g,.268,.27,.025,c,0,.32,0,24,polished);
  const count=grade<3?2:3;
  for(let i=0;i<count;i++){
    const p=node(g,0,.315,0,"waterBody");p.rotation.y=i*Math.PI*2/count;
    const path=[[.155,-.02,0],[.296,.14,.028],[.249,.33,.13],[.05,.53,.19],[-.12,.62,.12],[-.144,.65,.042]];
    // Narrow both ends to a point so the current has no open tube caps.
    const curve=new THREE.CatmullRomCurve3(path.map(v=>new THREE.Vector3(...v)));
    const stream=taperedTube(curve,18,8,t=>.082*Math.sin(Math.PI*t)**.4);
    mesh(p,stream,c,0,0,0,polished);
    const glint=path.slice(1,-1).map(([x,y,z])=>[x,y+.038,z+.06]);
    tube(p,glint,.013,0xb9f6ff,polished);
    orb(p,.052,0x9defff,-.125,.72,-.032,polished);
  }
  const drop=turned(g,[[0,0],[.08,.028],[.123,.105],[.11,.18],[.05,.26],[0,.38]],c,polished);
  drop.position.y=.84+grade*.03;moving(drop,"liquid");
}
function sandSculpture(g,grade){
  const p=node(g,0,.635,0,"hourglass");
  const glass=[ [.026,0],[.041,.07],[.145,.17],[.18,.24],[.18,.31],[.14,.354],[0,.36] ];
  for(const side of [-1,1]){
    const cup=node(p);if(side<0)cup.rotation.x=Math.PI;
    turned(cup,glass,0x92d9f1,{...polished,transparent:true,opacity:.28,depthWrite:false});
    tube(cup,[[.022,.055,.03],[.069,.16,.103],[.095,.26,.155],[.09,.306,.153]],.008,0xfff8dc);
    cyl(cup,.243,.26,.06,brass,0,.375,0,16);
    cyl(cup,.195,.234,.057,dark,0,.423,0,16);
    ring(cup,.2,.013,palette.gold,0,.457,0);
    cyl(cup,.123,.16,.024,materials.sand,0,.458,0,12);
  }
  turned(p,[[0,.024],[.028,.085],[.13,.186],[.16,.255],[0,.255]],0xf29b25,shine(0xff9112,.40));
  turned(p,[[.12,-.35],[.17,-.31],[.166,-.272],[0,-.19]],0xe49525);
  beam(p,[0,-.22,0],[0,.08,0],.011,0xffc041);
  for(let i=0;i<3+Math.floor(grade/3);i++){
    const q=node(p);q.rotation.y=.92+i*Math.PI*2/(3+Math.floor(grade/3));
    tube(q,[[.214,-.36,0],[.263,0,0],[.214,.36,0]],.019,brass);
    gem(q,.039,palette.gold,.26,0,0);
    const grain=orb(p,.019,0xffc55c,0,.025,0,shine(0xffbf3d,.32));
    moving(grain,"sandGrain");grain.userData.phase=i*.22;
  }
}
function featherSculpture(g,grade){
  turned(g,[[.16,.18],[.23,.21],[.245,.32],[.216,.39],[.14,.427],[.135,.485],[0,.485]],0x443368,polished,12);
  for(const [r,y] of [[.22,.23],[.143,.445],[.15,.484]])ring(g,r,.019,brass,0,y,0);
  const count=1+Math.floor(grade/3);
  for(let i=0;i<count;i++){
    const q=node(g,0,.455,0,"quill");
    q.rotation.y=.46+(i===1?Math.PI:i===2?1.6:0);q.rotation.z=i?-.44:-.18;
    if(i)q.scale.setScalar(.72);
    tube(q,[[0,0,0],[.02,.27,.012],[.09,.59,.039],[.176,.888,.065]],.016,palette.gold);
    for(let j=0;j<7;j++){
      const t=j/7,y=.13+t*.625,x=.14*t*t+.025*t+.007,w=.199*Math.sin((t+.13)*Math.PI);
      const f=node(q,x,y,t*.046,"vane");f.userData.phase=j*.55;
      for(const side of [-1,1]){
        const span=w*side*(side===1?.82:1);
        folded(f,[[0,0,0],[span,.116,-.015],[span*.84,.225,-.005],[.025,.108,.01],[span*.54,.105,.012]],
          [[0,1,4],[1,2,4],[2,3,4],[3,0,4]],j>4?0xf2dfff:j%2?0xc399f7:0xa16ae6);
      }
    }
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
 ring(p,r,.037,brass,0,0,0,true);
 ring(p,r-.041,.009,palette.gold,0,0,.018,true);
 for(let i=0;i<4;i++){
   const mount=node(p);mount.rotation.z=i*Math.PI/2;
   gem(mount,.047,dark,0,r,.028).scale.set(.66,1.3,.65);
   gem(mount,.023,c,0,r,.05);
 }
 mesh(p,new THREE.SphereGeometry(r*.85,20,14),c,0,0,0,{...polished,metalness:.36,emissive:c,emissiveIntensity:.10}).scale.z=.46;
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
 const p=node(g,0,.16,0);p.scale.set(.9,.88,.9);folio(p,stage,c);
 if(stage>=2){const n=node(g,-.23,.32,-.12);n.rotation.y=.7;blade(n,.52,.13,c,.08);}
 if(stage>=3){const n=node(g,.24,.32,-.11);n.rotation.y=-.7;blade(n,.60,.12,ivory,-.08);}
}
function wingMachine(g,c,stage,kite=false){
 const p=node(g,0,-.03,0);p.scale.set(.9,.94,.9);bird(p,kite);
 if(stage>=2){for(const s of [-1,1]){const v=node(g,s*.12,.62,.12,"wing");v.userData.side=s;blade(v,.42,.11,c,s*.13);v.rotation.z=-s*.6;}}
}
function reservoir(g,c,stage){
 cyl(g,.24,.29,.09,dark,0,.24,0,8);
 const o=mesh(g,new THREE.SphereGeometry(.20+stage*.012,16,12),c,0,.55,0,{...polished,emissive:c,emissiveIntensity:.18});o.scale.y=1.35;moving(o,"liquid");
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
 if(t.temp)cyl(g,.43,.43,.022,0x8eb8bd,0,.064,0,24);
 batchDetails(g);
 return g;
}
