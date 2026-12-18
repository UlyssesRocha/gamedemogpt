import {reflections} from "./atelier.js";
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
function flier(p,bat){
  const b=joint(p,'flight',0,0,0);
  if(bat)b.scale.setScalar(.72);
  bead(b,ink,0,.225,0,.15,.16,bat?.155:.24);
  bead(b,ink,0,.315,-.16,.155,.14,.14);
  if(!bat){
    gem(b,gold,0,.29,-.315,.08,.056,.151).rotation.x=-.16;
    for(let n=-1;n<=1;n++)gem(b,0x343668,n*.067,.2,.237,.064,.036,.18).rotation.y=n*.26;
  }
  for(const s of [-1,1]){
    bead(b,bat?violet:gold,s*.091,.34,-.267,.042,.035,.025);
    if(bat){
      gem(b,0x763680,s*.112,.44,-.126,.085,.177,.06).rotation.z=-s*.31;
      gem(b,silver,s*.047,.22,-.27,.017,.046,.015);
    }
    const wing=joint(b,'wing',s*.108,.247,0);
    wing.userData.side=s;
    stroke(wing,inkPoints(s),.031,ink);
    for(let i=0;i<5;i++){
      const x=.08+i*.074;
      const feather=gem(wing,bat?0x903b91:i%2?0x424881:0x242245,s*x,.042+x*.21,.058-i*.018,.089,.033,bat?.16-i*.013:.213-i*.016);
      feather.rotation.y=s*(.21+i*.16);
      feather.rotation.z=s*.2;
    }
    bead(wing,ink,s*.438,.098,-.044,.024,.048,.024);
    bead(b,ink,s*.13,.107,.204,.022,.038,.022);
  }
}
function inkPoints(s){return [[0,0,0],[s*.185,.102,-.127],[s*.426,.136,-.098]];}
function mantis(p){
  gem(p,0x16634d,0,.194,.115,.132,.11,.261);
  stroke(p,[[0,.20,.1],[0,.28,-.047],[0,.434,-.125]],.059,ink);
  gem(p,ink,0,.43,-.156,.195,.122,.128);
  for(const s of [-1,1]){
    gem(p,jade,s*.092,.454,-.21,.06,.061,.06);
    stroke(p,[[s*.06,.47,-.17],[s*.12,.56,-.15],[s*.192,.6,-.23]],.009,ink);
    const claw=joint(p,'blade',s*.072,.31,-.102);
    stroke(claw,[[0,0,0],[s*.136,-.11,0],[s*.202,.083,-.118]],.028,ink);
    gem(claw,0x288655,s*.17,.054,-.175,.064,.06,.153).rotation.y=s*.43;
    stroke(claw,[[s*.218,.082,-.125],[s*.152,.043,-.248],[s*.108,-.045,-.317]],.014,gold);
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
    if(i===0)for(const s of [-1,1]){
      bead(ring,gold,s*.097,.033,-.1,.04,.03,.024);
      stroke(ring,[[s*.121,-.028,-.056],[s*.126,-.084,-.131],[s*.061,-.104,-.18]],.023,ink);
    }
  }
}
export const inkModels={raven:p=>flier(p,false),bat:p=>flier(p,true),mantis,worm,hopper:frog,burrower:silverfish,shard};
export function poseInk(root,e,time,reduced){
  const body=root.userData.body,c=e.crossing;
  if(e.walk)body.rotation.y=Math.atan2(-e.walk.dx,-e.walk.dz);
  const arc=c?Math.sin(Math.PI*c.f):0;
  const phase=reduced?0:e.progress*8;
  if(c)body.rotation.y=Math.atan2(-c.dx,-c.dz);
  if(e.flying){
    if(Number.isFinite(e.heading))body.rotation.y=e.heading;
    const rate=e.variant==='bat'?.028:e.variant==='raven'?.011:.019;
    const beat=reduced?0:Math.sin(time*rate+e.id);
    body.position.y+=beat*.044;
    for(const p of root.userData.parts)if(p.kind==='wing')p.o.rotation.z=p.rz+p.o.userData.side*beat*.75;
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
    body.rotation.x=arc*(.5-c.f);
  }else if(['burrower','worm'].includes(e.variant)){
    body.position.y-=arc*.13;
    body.scale.y*=1-arc*.7;
  }else body.position.y+=.04+(reduced?0:.044*Math.sin(time*.009));
  for(const p of root.userData.parts){
    if(p.kind==='blade')p.o.rotation.x=arc*.8+.12*Math.sin(phase);
    if(p.kind==='kick')p.o.rotation.x=-arc*.91+.13*Math.sin(phase);
    if(p.kind==='scute')p.o.position.x=reduced?0:.029*Math.sin(phase-p.z*13);
    if(p.kind==='splinter')p.o.position.y=p.y+(reduced?0:.039*Math.sin(time*.008+p.x*18));
  }
}
