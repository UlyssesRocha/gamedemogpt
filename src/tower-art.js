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
function plaque(g,crafted){
  cyl(g,.38,.45,.13,palette.base,0,.10,0,8);
  cyl(g,.40,.42,.06,palette.brass,0,.195,0,8,{metalness:.2});
  cyl(g,.345,.39,.075,palette.parchment,0,.26,0,8);
  if(crafted){ring(g,.34,.018,palette.gold,0,.31,0);for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2])gem(g,.045,palette.gold,.35*Math.cos(a),.29,.35*Math.sin(a));}
}
function book(g,c=palette.paper){
  cube(g,.66,.10,.48,palette.ink,0,.39,0);
  const left=cube(g,.30,.07,.43,c,-.165,.49,0);left.rotation.z=.19;
  const right=cube(g,.30,.07,.43,palette.parchment,.165,.49,0);right.rotation.z=-.19;
  cube(g,.035,.10,.44,palette.brass,0,.49,0);
  for(const x of [-.18,.18]){const line=cube(g,.17,.012,.018,0x9d8c73,x,.555,-.08);line.rotation.z=x<0?.19:-.19;}
  const sheet=folded(g,[[-.25,.56,-.09],[-.13,1.20,-.08],[.26,.99,-.05],[.16,.63,.10],[.01,.84,.17]],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]],c);
  return moving(sheet,"page");
}
function quill(g,c=0xc5a5dc,x=0,y=.55,z=0,tilt=0){
  const q=new THREE.Group();g.add(q);q.position.set(x,y,z);q.rotation.z=tilt;
  beam(q,[0,-.12,0],[.13,.85,0],.019,palette.brass,6);
  folded(q,[[0,0,0],[ -.16,.27,0],[-.13,.52,.02],[.15,.88,0],[.28,.54,0],[.24,.27,0],[.075,.42,.085]],[[0,1,6],[1,2,6],[2,3,6],[3,4,6],[4,5,6],[5,0,6]],c);
  return moving(q,"quill");
}
function bottle(g,c=0x7771b4,withQuill=false){
  cyl(g,.28,.31,.12,palette.brass,0,.38,0,8);
  cyl(g,.25,.30,.34,0x39354f,0,.59,0,8,{roughness:.43});
  cyl(g,.16,.25,.16,c,0,.84,0,8,{roughness:.42});
  cyl(g,.18,.18,.075,palette.brass,0,.95,0,8);
  cyl(g,.12,.12,.045,palette.ink,0,.99,0,8);
  gem(g,.072,c,0,.64,.275);
  if(withQuill)quill(g,palette.paper,.02,.95,0,-.20).scale.setScalar(.65);
  else moving(gem(g,.15,c,0,1.15,0,{emissive:c,emissiveIntensity:.12}),"float");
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
  cyl(g,.31,.31,.075,c,0,.36,0,12);
  cyl(g,.27,.28,.17,dark?palette.ink:c,0,.47,0,8);
  ring(g,.22,.022,palette.gold,0,.56,0);
  cyl(g,.12,.19,.18,palette.brass,0,.64,0,8);
  cyl(g,.12,.08,.31,dark?0x55466b:0x995349,0,.88,0,8);
  moving(orb(g,.18,c,0,1.07,0),"stamp");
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
  const strand=beam(winding,[.25,-.19,0],[.20,.19,.16],.022,0xd1f4dc);moving(winding,"spool");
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
  const y=.94,c=kite?0x76b49b:palette.paper;
  const wings=folded(g,[[0,y+.14,-.28],[0,y+.06,.26],[0,y+.27,0],[-.40,y+.14,.01],[-.18,y-.12,.10],[.40,y+.14,.01],[.18,y-.12,.10]],[[0,2,3],[0,3,4],[2,1,4],[2,4,3],[0,5,2],[0,6,5],[2,6,1],[2,5,6]],c);moving(wings,"wing");
  if(kite){beam(g,[0,.54,0],[0,.91,0],.018,palette.brass);gem(g,.10,0xc5a5dc,0,1.22,0);}
  else{beam(g,[0,y+.11,-.18],[0,y+.42,-.27],.035,palette.parchment);cone(g,.072,.18,palette.gold,0,y+.43,-.30,4).rotation.x=-Math.PI/2;}
}
export function makeAtlasTower(t){
  const g=new THREE.Group(),c=t.color??palette.gold,type=t.type;
  plaque(g,!!t.crafted);
  switch(type){
    case "paper":book(g);break;
    case "ink":bottle(g,c);break;
    case "ember":lantern(g,c,false);break;
    case "wax":stamp(g,c);break;
    case "compass":compass(g,c);break;
    case "thread":spool(g,c);break;
    case "glass":crystal(g,c);break;
    case "feather":cyl(g,.16,.25,.17,palette.ink,0,.42,0,8);ring(g,.17,.023,palette.brass,0,.51,0);quill(g,c,0,.50,0,-.14);break;
    case "quill-stand":bottle(g,0x7771b4,true);break;
    case "paper-lantern":lantern(g,0xf3a44f,true);break;
    case "seal-press":stamp(g,0xb85358);ring(g,.23,.022,palette.gold,0,1.10,0,true);break;
    case "map-marker":compass(g,0xd6b36d);gem(g,.13,0xb85358,0,1.43,0);break;
    case "crane-fold":bird(g);break;
    case "black-seal":stamp(g,0x7771b4,true);break;
    case "tracing-needle":compass(g,0x7771b4,true);break;
    case "binding-spool":spool(g,0x76b49b,true);break;
    case "light-lens":crystal(g,0x85d7d9,true);break;
    case "wind-kite":bird(g,true);break;
    case "cinder-script":book(g,0xeac28d);gem(g,.15,0xf3a44f,0,1.34,0,{emissive:0xf38b35,emissiveIntensity:.4});break;
    case "ink-mirror":crystal(g,0x7771b4,true);orb(g,.11,palette.ink,0,.45,0);break;
    case "string-prism":crystal(g,0x76b49b);ring(g,.33,.024,palette.gold,0,.91,0,true);break;
    default:{
      // Advanced models inherit the visual family of the first-stage construct.
      if(t.family&&t.family!=="legendary"&&t.stage>=2){
        const inherited=makeAtlasTower({...t,type:t.family,stage:1,temp:false});
        // Keep one shared base; add the first-stage structure above it.
        for(const child of [...inherited.children].slice(8))g.add(child);
        // Remove unused inherited pedestal meshes.
        inherited.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
        moving(ring(g,.36,.025,palette.gold,0,1.60,0),"orbit");
        moving(gem(g,.14,palette.gold,0,1.81,0,{emissive:palette.gold,emissiveIntensity:.2}),"float");
        if(t.stage>=3){
          ring(g,.26,.021,0xf6e6b9,0,1.91,0,true);
          for(const x of [-.26,.26])gem(g,.09,0xaee5e0,x,1.60,0);
        }
      }else if(t.stage===4){
        cyl(g,.22,.30,.68,palette.ink,0,.69,0,8);
        ring(g,.36,.028,palette.gold,0,1.06,0);
        moving(gem(g,.34,0xaee5e0,0,1.45,0,{emissive:0x277b80,emissiveIntensity:.3}),"crystal");
        moving(ring(g,.39,.029,palette.gold,0,1.45,0,true),"lens");
        orb(g,.12,palette.gold,0,1.94,0);
      }else gem(g,.35,c,0,.86,0);
      break;
    }
  }
  if(t.temp)cyl(g,.47,.47,.022,0x8eb8bd,0,.065,0,16);
  return g;
}
