import {reflections,taperedTube} from "./atelier.js";
import * as T from 'three';

const ink=0x19132f,jade=0xa5eb43,gold=0xffbf42,silver=0xdce4ff,violet=0xee65ff;
function part(parent,geo,color,x,y,z,w,h,d){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({
    color,envMap:reflections(),roughness:.25,metalness:.32,
    emissive:[violet,gold,jade].includes(color)?color:0,emissiveIntensity:.48
  }));
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);
  return m;
}
const bead=(p,...v)=>part(p,new T.SphereGeometry(1,12,8),...v);
const gem=(p,...v)=>part(p,new T.OctahedronGeometry(1),...v);
function joint(p,motion,x,y,z){
  const g=new T.Group();p.add(g);g.position.set(x,y,z);g.userData.motion=motion;return g;
}
function stroke(p,points,r,c){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  return part(p,new T.TubeGeometry(path,8,r,5,false),c,0,0,0,1,1,1);
}
function frog(p){
  bead(p,ink,0,.22,.04,.205,.162,.265);
  bead(p,ink,0,.29,-.15,.243,.151,.18);
  bead(p,0xdbc88b,0,.215,-.18,.188,.084,.144);
  for(const s of [-1,1]){
    bead(p,ink,s*.146,.385,-.19,.099,.095,.092);
    bead(p,gold,s*.158,.402,-.237,.078,.073,.058);
    bead(p,ink,s*.164,.409,-.29,.015,.059,.012);
    stroke(p,[[s*.14,.415,-.13],[s*.112,.363,.01],[s*.08,.333,.18]],.019,jade);
    const thigh=joint(p,'kick',s*.19,.16,.14);
    bead(thigh,ink,s*.05,.026,0,.109,.108,.192).rotation.y=-s*.31;
    bead(thigh,jade,s*.056,.122,.02,.05,.022,.105);
    stroke(thigh,[[s*.11,0,-.09],[s*.09,-.084,.12],[0,-.103,.206]],.042,ink);
    stroke(p,[[s*.14,.22,-.06],[s*.263,.125,-.09],[s*.246,.053,-.242]],.037,ink);
    for(const n of [-1,0,1]){
      bead(p,jade,s*(.245+n*.044),.043,-.266+.017*n*n,.024,.019,.048);
      bead(thigh,ink,n*.034,-.111,.219,.023,.02,.075);
    }
  }
}
function silverfish(p){
  for(let i=0;i<7;i++){
    const r=.167-i*.017;
    const ring=joint(p,'scute',0,.138-i*.009,-.247+i*.086);
    bead(ring,ink,0,0,0,r,r*.79,.106);
    gem(ring,silver,0,.035,.015,r*1.22,r*.94,.155).rotation.x=.26;
    gem(ring,gold,0,r*.94+.031,.02,.014,.013,.033);
    if(i<3)for(const s of [-1,1]){
      stroke(ring,[[s*.08,0,0],[s*.21,-.018,.024],[s*.26,-.11,.082]],.014,ink);
    }
    if(i===0)for(const s of [-1,1]){
      bead(ring,gold,s*.096,.016,-.083,.041,.035,.032);
      stroke(ring,[[s*.05,.028,-.072],[s*.15,.195,-.18],[s*.295,.232,-.262]],.009,ink);
    }
    if(i===6)for(const s of [-1,0,1]){
      stroke(ring,[[0,0,0],[s*.079,.045,.125],[s*.151,.104,.238]],.011,ink);
    }
  }
}
function shard(p){
  gem(p,0x382350,0,.19,0,.16,.192,.17);
  gem(p,violet,0,.222,-.052,.137,.135,.133);
  for(const s of [-1,1]){
    gem(p,ink,s*.079,.242,-.012,.102,.177,.178).rotation.z=-s*.41;
    gem(p,violet,s*.062,.247,-.153,.053,.022,.025).rotation.z=s*.42;
    gem(p,0x604185,s*.155,.159,.07,.044,.08,.117).rotation.z=-s*.54;
    gem(joint(p,'splinter',s*.116,.295,.131),0x9d51e9,0,0,0,.036,.063,.04);
  }
}
// Curved strokes narrow to a nib, like ink pulled off the page.
function nib(parent,points,r,color){
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  return part(parent,taperedTube(curve,9,6,t=>r*(1-.96*t*t)),color,0,0,0,1,1,1);
}
function membrane(wing,s){
  const wrist=[s*.25,.108,-.185];
  const fingers=[[.53,.03,-.052],[.416,-.02,.126],[.265,-.045,.197],[.084,-.05,.217],[0,0,.12]];
  const vertices=[];
  for(let i=0;i<fingers.length;i++){
    const [x,y,z]=fingers[i],tip=[s*x,y,z];
    nib(wing,[wrist,[s*(x+.25)/2,y+.085,(z-.185)/2],tip],.016,ink);
    if(!i)continue;
    const [u,v,w]=fingers[i-1],prev=[s*u,v,w];
    const notch=[s*(x+u)*.45,(y+v)*.5+.029,(z+w)*.5-.063];
    vertices.push(...wrist,...prev,...notch,...wrist,...notch,...tip);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.computeVertexNormals();
  const web=part(wing,geo,0x973c97,0,0,0,1,1,1);
  web.material.side=T.DoubleSide;
  nib(wing,[[0,0,.025],[s*.125,.08,-.055],wrist,[s*.292,.162,-.19]],.033,ink);
}
function pinions(wing,s){
  for(let i=0;i<6;i++){
    const x=.065+i*.067;
    const feather=bead(wing,i%2?0x302969:0x171737,s*x,.022+.12*x,.099-.031*i,.067,.024,.213-.009*i);
    feather.rotation.y=s*(.18+.155*i);
    nib(wing,[[s*x,.046+.12*x,.01-.028*i],[s*(x+.057),.045+.12*x,.135-.037*i],
      [s*(x+.065+i*.022),.012+.12*x,.352-.059*i]],.035,i%2?0x3c4180:ink);
  }
  for(let i=0;i<4;i++){
    gem(wing,0x54518c,s*(.09+i*.072),.071+i*.009,-.032-i*.025,.063,.027,.134).rotation.y=s*.6;
  }
  nib(wing,[[0,.039,0],[s*.204,.114,-.127],[s*.486,.132,-.172]],.024,0xd69b47);
}
function flier(p,bat){
  const b=joint(p,'flight',0,0,0);
  if(bat)b.scale.setScalar(.76);
  bead(b,ink,0,.225,0,.15,.16,bat?.155:.24);
  bead(b,ink,0,.315,-.16,.155,.14,.14);
  if(!bat){
    nib(b,[[0,.3,-.233],[0,.305,-.382],[0,.248,-.491]],.072,0xe6a63b);
    nib(b,[[0,.278,-.24],[0,.268,-.36],[0,.252,-.461]],.046,ink);
    for(let n=-1;n<=1;n++)gem(b,0x343668,n*.067,.2,.237,.064,.036,.18).rotation.y=n*.26;
  }
  for(const s of [-1,1]){
    bead(b,bat?violet:gold,s*.091,.34,-.267,.048,.039,.027);
    bead(b,ink,s*.093,.34,-.29,.012,.031,.008);
    bead(b,0xfff8db,s*.083,.361,-.291,.009,.01,.008);
    if(bat){
      bead(b,ink,s*.128,.45,-.126,.073,.161,.041).rotation.z=-s*.37;
      bead(b,0x923a89,s*.128,.46,-.156,.051,.122,.024).rotation.z=-s*.37;
      gem(b,silver,s*.047,.22,-.27,.017,.046,.015);
    }else{
      nib(b,[[s*.047,.351,-.288],[s*.12,.395,-.218],[s*.164,.435,-.008]],.024,0x39376c);
      nib(b,[[s*.02,.424,-.212],[s*.053,.449,-.136],[s*.06,.437,.063]],.031,0x302969);
    }
    const wing=joint(b,'wing',s*.108,.247,0);
    wing.userData.side=s;
    if(bat)membrane(wing,s);else pinions(wing,s);
    const drop=joint(wing,'drip',s*.42,.027,.039);
    bead(drop,ink,0,0,0,.019,.036,.019);
  }
}
function mantis(p){
  gem(p,0x16634d,0,.194,.115,.132,.11,.261);
  stroke(p,[[0,.20,.1],[0,.28,-.047],[0,.434,-.125]],.059,ink);
  gem(p,ink,0,.43,-.156,.195,.122,.128);
  for(const s of [-1,1]){
    bead(p,jade,s*.092,.454,-.21,.073,.057,.052).rotation.z=s*.48;
    bead(p,ink,s*.096,.464,-.253,.014,.035,.014);
    gem(p,0x239864,s*.049,.231,.109,.074,.067,.247).rotation.y=s*.14;
    nib(p,[[0,.392,-.166],[s*.026,.382,-.222],[s*.04,.331,-.257]],.015,0xffba44);
    stroke(p,[[s*.06,.47,-.17],[s*.12,.56,-.15],[s*.192,.6,-.23]],.009,ink);
    const claw=joint(p,'blade',s*.072,.31,-.102);
    stroke(claw,[[0,0,0],[s*.136,-.11,0],[s*.202,.083,-.118]],.028,ink);
    gem(claw,0x288655,s*.17,.054,-.175,.064,.06,.153).rotation.y=s*.43;
    nib(claw,[[s*.204,.095,-.11],[s*.206,.124,-.261],[s*.145,.063,-.361],[s*.064,-.034,-.391]],.041,0x127644);
    nib(claw,[[s*.184,.116,-.12],[s*.184,.145,-.254],[s*.131,.078,-.351],[s*.064,-.034,-.391]],.018,0xffc956);
    for(let k=0;k<3;k++)gem(claw,0xe3b245,s*(.159-k*.018),.118-k*.021,-.228-k*.038,.028,.014,.022);
    for(const z of [0,.153]){
      const leg=joint(p,'leg',s*.065,.174,z);
      stroke(leg,[[0,0,0],[s*.141,.063,.054],[s*.203,-.15,.085]],.018,ink);
    }
  }
}
function worm(p){
  for(let i=0;i<6;i++){
    const ring=joint(p,'scute',0,.18-i*.012,-.27+i*.107);
    const r=.19-i*.013;
    bead(ring,ink,0,0,0,r,r,.116);
    bead(ring,0xf49c26,0,0,.043,r*1.015,r*1.015,.042);
    for(const s of [-1,1]){
      bead(ring,0x492345,s*r*.51,r*.66,-.017,r*.47,r*.32,.074).rotation.z=-s*.5;
      gem(ring,0xe59828,s*r*.72,r*.75,-.031,.022,.029,.037);
      nib(ring,[[s*r*.64,-.056,0],[s*r*1.08,-.091,-.021],[s*r*1.13,-.133,-.034]],.024,ink);
    }
    if(i===0)for(const s of [-1,1]){
      nib(ring,[[s*.061,.12,-.07],[s*.134,.162,-.118],[s*.157,.162,-.18]],.013,ink);
      bead(ring,gold,s*.097,.033,-.1,.04,.03,.024);
      nib(ring,[[s*.121,-.028,-.056],[s*.155,-.064,-.149],[s*.098,-.079,-.21],[s*.043,-.051,-.232]],.039,ink);
    }
  }
}
export const inkModels={raven:p=>flier(p,false),bat:p=>flier(p,true),mantis,worm,hopper:frog,burrower:silverfish,shard};
export function poseInk(root,e,time,reduced){
  const body=root.userData.body,c=e.crossing;

  const arc=c?Math.sin(Math.PI*c.f):0;
  const phase=reduced?0:e.progress*8;

  if(e.flying){

    const rate=e.variant==='bat'?.028:e.variant==='raven'?.011:.019;
    const cycle=time*rate+e.id;
    const raven=e.variant==='raven';
    // Slow recovery, fast downstroke, brief glide for the heavier raven.
    const beat=reduced?0:Math.sin(cycle+(raven?.46:0)*Math.sin(cycle));
    body.position.y+=beat*.044;
    for(const p of root.userData.parts){
      if(p.kind==='wing'){
        const side=p.o.userData.side??1;
        p.o.rotation.z=p.rz+side*beat*(raven?.55:.79);
        p.o.rotation.y=p.ry+(reduced?0:side*.16*Math.cos(cycle));
      }
      if(p.kind==='drip'){
        const fall=reduced?0:((time*.0018+e.id*.27+(p.x>0?.5:0))%1);
        p.o.position.y=p.y-.24*fall*fall;
        p.o.position.z=p.z+.1*fall;
        p.o.scale.setScalar(1-fall);
      }
    }
    return;
  }
  if(['wisp','mirror'].includes(e.variant)){
    body.scale.x*=1-.65*arc;
    body.scale.z*=1-.65*arc;
    body.position.y+=arc*.46;
    return;
  }
  if(['hopper','mantis'].includes(e.variant)){
    body.position.y+=arc*1.12;
    if(c)body.rotation.x=arc*(.5-c.f);
    const cooldown=e.variant==='mantis'?6:5;
    const settle=Math.max(0,1-(cooldown-(e.rest??0))/.24);
    if(!reduced&&settle){
      const squeeze=.19*Math.sin(settle*Math.PI);
      body.scale.y*=1-squeeze;
      body.scale.x*=1+squeeze*.55;
    }
  }else if(['burrower','worm'].includes(e.variant)){
    body.position.y-=arc*.13;
    body.scale.y*=1-arc*.7;
  }else body.position.y+=.04+(reduced?0:.044*Math.sin(time*.009));
  for(const p of root.userData.parts){
    if(p.kind==='blade'){
      p.o.rotation.x=arc*.8+.12*Math.sin(phase);
      p.o.rotation.z=Math.sign(p.x)*(.42*arc+.14*Math.sin(phase*.5));
    }
    if(p.kind==='leg'&&e.variant==='mantis'){
      const step=phase+(p.z>.1?Math.PI:0)+(p.x<0?Math.PI:0);
      p.o.rotation.y=reduced?0:Math.sin(step)*.38;
      p.o.position.y=p.y+(reduced?0:.047*Math.max(0,Math.cos(step)));
      p.o.rotation.x=arc*1.08;
    }
    if(p.kind==='kick')p.o.rotation.x=-arc*.91+.13*Math.sin(phase);
    if(p.kind==='scute'){
      const wave=phase-p.z*13;
      p.o.position.x=reduced?0:.029*Math.sin(wave);
      if(e.variant==='worm'){
        p.o.position.y=p.y+(reduced?0:.049*(1+Math.sin(wave)));
        p.o.position.z=p.z+(reduced?0:.022*Math.cos(wave));
      }
    }
    if(p.kind==='splinter')p.o.position.y=p.y+(reduced?0:.039*Math.sin(time*.008+p.x*18));
  }
}
