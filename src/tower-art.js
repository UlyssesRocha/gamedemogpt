import {buildMetal} from "./metal-art.js";
import { buildHybrid } from "./hybrid-art.js";
import { elementInfo } from "./logic.js?v=illumination1";
import { signatureFor } from "./tower-signatures.js?v=illumination1";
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
const materials={paper:0xf0dfb6,poison:0x83a747,wax:0xc12448,thread:0x138574,coal:0x40363a,water:0x178bd2,sand:0xc8a05f,feather:0xb7a2d2,copper:0xde763b,gold:0xffdb53};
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
function foot(g,c,grade,stage,art){
  const sides=({folio:8,seal:12,bloom:10,plume:16,lyre:8,sun:10,tide:24,dial:12,bastion:6,spire:6,lantern:8})[art.shape];
  const rim=art.color;
  turned(g,[[.39,.048],[.42,.07],[.415,.10],[.37,.118],[.35,.173],[0,.173]],dark,{},sides);
  turned(g,[[.412,.084],[.417,.094],[.415,.103],[.383,.115],[.379,.132],[.39,.15],[.38,.167],[.348,.175]],brass,{},sides);
  cyl(g,.345,.36,.02,0x212539,0,.17,0,sides);
  ring(g,.33,.011,palette.gold,0,.18,0);
  ring(g,.247,.012,brass,0,.18,0);
  // Enamel is visible from above even when an adjacent wall covers the rim.
  for(let i=0;i<art.count;i++){
    const mount=node(g);mount.rotation.y=(i+.5)*Math.PI*2/art.count;
    gem(mount,.05,rim,0,.147,.376).scale.set(1.26,.72,.94);
  }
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
    const leaf=node(stand,0,0,0,"cover");leaf.userData.side=side;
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
  // A miniature folded messenger gathers above the writing.
  const messenger=node(g,0,.92+grade*.025,0,"messenger");
  for(const side of [-1,1]){
    const wing=node(messenger,0,0,0,"wing");wing.userData.side=side;
    folded(wing,[[0,0,.182],[side*.226,.076,-.115],[0,-.038,-.07],[side*.098,.024,.009]],
      [[0,1,3],[1,2,3],[2,0,3]],palette.paper);
    beam(wing,[0,0,.182],[side*.226,.076,-.115],.009,brass);
  }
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
  const bud=node(vessel,0,.686,0,"bud");
  for(let i=0;i<5;i++){
    const pivot=node(bud);pivot.rotation.y=i*Math.PI*2/5;
    const petal=node(pivot,.052,0,0,"petal");petal.userData.phase=i*1.25;
    petal.rotation.y=.78;petal.rotation.z=-.39;
    blade(petal,.21+grade*.009,.084,i%2?0x449c54:0x759b17,.085);
  }
  const pearl=moving(orb(bud,.104,0xb6f842,0,.148,0,shine(0xa3f100,.52)),"seed");
  pearl.scale.y=1.2;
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
  for(const side of [-1,1]){
    const tail=node(g,side*.173,.64,-.064,"ribbon");tail.userData.side=side;
    tail.rotation.z=side*.37;
    folded(tail,[[-.074,0,0],[.074,0,0],[.07,-.429,.097],[0,-.35,.062],[-.074,-.429,.097]],
      [[0,1,3],[1,2,3],[0,3,4]],0x921436);
    beam(tail,[-.054,-.061,.022],[-.052,-.342,.086],.009,brass);
  }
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
    const string=node(harp,x*.64,.14,0,"string");
    string.userData.phase=i/(n-1);
    string.rotation.z=-Math.atan2(x*.36,.613+.27*x);
    const h=Math.hypot(.613+.27*x,x*.36);
    tube(string,[[0,0,0],[0,h*.5,.033],[0,h,0]],.012,i%2?0x71edd1:0x268573);
    gem(string,.031,0xb4ffdb,0,h*.5,.033);
  }
  const shuttle=node(harp,0,.164,0,"spool");
  const pick=node(harp,0,.43,.092,"pick");
  gem(pick,.073,palette.gold,0,0,0).scale.set(.85,1.44,.48);
  gem(pick,.041,0x1bc6aa,0,0,.029);
  ring(pick,.095,.009,brass,0,0,0,true);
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
  for(let i=0;i<n;i++){
    const axis=node(g,0,.31,0);axis.rotation.y=(i+.5)*Math.PI*2/n;
    const lip=node(axis,.281,0,0,"brazier");lip.userData.phase=i*2;
    lip.rotation.y=.79;
    blade(lip,.34+grade*.018,.098,0x66302d,.047);
    beam(lip,[0,0,.015],[.047,.34+grade*.018,0],.012,brass);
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
  const current=node(g,0,0,0,"whirlpool");
  for(let i=0;i<count;i++){
    const p=node(current,0,.315,0,"waterBody");p.rotation.y=i*Math.PI*2/count;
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
  drop.material.emissive.setHex(0x25bbff);drop.material.emissiveIntensity=.12;drop.position.y=.84+grade*.03;moving(drop,"crestDrop");
  for(let i=0;i<3;i++){
    const bead=orb(current,.039,0x90faff,0,.71+i*.063,0,polished);
    moving(bead,"waterBead").userData.phase=i*2*Math.PI/3;
  }
}
function sandSculpture(g,grade){
  const p=node(g,0,.666,0,"hourglass");
  const dial=node(g,0,.666,0,"meridian");
  for(const side of [-1,1]){
    tube(dial,[[0,-.463,0],[side*.30,-.30,0],[side*.373,0,0],[side*.30,.30,0],[side*.14,.435,0]],.019,brass);
    gem(dial,.057,0xffbf49,side*.145,.432,0);
  }
  for(let i=0;i<6;i++){
    const particle=gem(dial,.033,0xf2b558,0,.07,0);
    moving(particle,"sandOrbit").userData.phase=i*Math.PI/3;
  }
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
  cyl(g,.126,.126,.025,0x1c123b,0,.492,0,24,polished);
  for(let i=0;i<3;i++){
    const spot=orb(g,.031,0xb882ff,.1,.58,0,shine(0x6839cd,.56));
    moving(spot,"inkDot").userData.phase=i*2.09;
  }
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

// Material-specific fittings evolve in recipe order. They are mounted below
// the moving core so the original silhouette remains visible when targeting.
function fittings(g,roots,stage){
  for(let i=0;i<stage-1;i++){
    const mount=node(g);mount.rotation.y=i*2*Math.PI/(stage-1);
    const p=node(mount,0,.204,.323);
    switch(roots[i]){
      case "coal":orb(p,.082,0x2b212a,0,0,0);gem(p,.041,0xff6b18,0,.047,.041);break;
      case "sand":cyl(p,.026,.082,.079,materials.sand,0,0,0,6);cyl(p,.082,.026,.079,materials.sand,0,.077,0,6);break;
      case "thread":for(let j=0;j<3;j++)ring(p,.062,.019,materials.thread,0,j*.032,0);break;
      case "water":gem(p,.076,materials.water,0,.041,0,polished).scale.y=1.33;break;
      case "wax":cyl(p,.087,.087,.052,materials.wax,0,.015,0,12).rotation.x=1;break;
      case "poison":orb(p,.079,materials.poison,0,.03,0,polished);break;
      case "feather":case "paper":blade(p,.167,.065,materials[roots[i]],.051);break;
    }
  }
}

const kit={node,cube,cyl,orb,gem,ring,beam,tube,blade,folded,turned,polished,shine,
  materials,brass,dark,ivory,gold:palette.gold};
export function makeAtlasTower(t){
 const type=t.type??t.id;
 const info=elementInfo(type);
 const g=new THREE.Group(),stage=t.stage??info?.stage??0,grade=t.grade??info?.grade??1;
 const root=t.root??info?.root??"paper",family=stage?t.family??info?.family:root;
 const design=t.design??info?.design??root;
 const art=signatureFor(design)??signatureFor(root)??signatureFor("paper");
 g.userData.signature=art;
 foot(g,t.color??info?.color??materials[root],grade,stage,art);
 const core=node(g);
 Object.assign(g.userData,{motionCore:core,motionFamily:family,motionGrade:grade,motionStage:stage,
   motionInterval:t.interval??info?.interval??.9,motionPower:t.power??info?.power});
 if(root==="gold"||root==="copper"){
   g.userData.source=buildMetal(core,root,t.artifact??info?.artifact??root,art,stage,kit);
 }else if(stage){
   buildHybrid(core,art,stage,kit);
   fittings(g,t.damageRoots??info.damageRoots,stage);
   g.userData.source=core.userData.source;

 }else{
   // Refinement changes size and rank only. Keep the original silhouette.
   (sculpt[root]??sculpt.paper)(core,1);
   const sourceKind={paper:"messenger",poison:"seed",thread:"pick",wax:"stamp",water:"crestDrop",
     sand:"hourglass",coal:"flame",feather:"quill"}[root];
   core.traverse(part=>{
     if(!g.userData.source&&part.userData.atlasMotion===sourceKind)g.userData.source=part;
   });
 }
 // Scale the sculpture about the top of the plinth, leaving the tile and label unchanged.
 const level=stage||grade;
 const growth=[0,0,.06,.11,.15,.18,.20][level]??0;
 // Keep broad wings clear of adjacent towers.
 const width=1+growth*(design==="dune-harrier"?0:["crane-fold","ash-kite"].includes(design) ? .35 : .8);
 core.scale.set(width,1+growth,width);
 core.position.y-=.18*growth;
 if(t.temp)cyl(g,.43,.43,.022,0x8eb8bd,0,.064,0,24);
 batchDetails(g);
 return g;
}
