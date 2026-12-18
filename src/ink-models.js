import { movement } from "./movement.js?v=inkskills1";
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
const cyan=0x36efed,ruby=0xe72e50,pink=0xff6db5;
function eyes(p,y,z,x,c,r=.038){
  for(const s of [-1,1]){
    bead(p,c,s*x,y,z,r*1.24,r,r*.79);
    bead(p,ink,s*x,y,z-r*.72,r*.29,r*.76,r*.18);
  }
}
function beast(p,id){
  const hare=id==='hare',ram=id==='ram',fox=id==='fox',mole=id==='mole';
  const high=hare||ram||fox;
  const y=high?.34:.19;
  const accent=hare?pink:ram?ruby:fox?violet:gold;
  bead(p,ink,0,.204,.061,.192,.16,.253);
  bead(p,ink,0,y,-.177,.159,.147,.156);
  bead(p,ink,0,y-.041,-.292,.093,.078,fox?.151:.101);
  bead(p,mole?pink:ink,0,y-.013,fox?-.433:-.38,.047,.031,.029);
  eyes(p,y+.032,-.291,.087,accent);
  for(const s of [-1,1]){
    for(const z of [-.111,.17]){
      const limb=joint(p,z>0?'hind':'paw',s*.136,.17,z);
      bead(limb,ink,0,-.036,0,.067,.103,z>0?.101:.071);
      bead(limb,ram?0xd79c32:ink,0,-.121,-.035,.061,.046,.089);
      if(mole&&z<0){
        bead(limb,ink,s*.075,-.04,-.082,.103,.092,.106);
        for(let n=-1;n<=1;n++)nib(limb,[[s*.075+n*.052,-.008,-.132],[s*.086+n*.052,-.026,-.208],[s*.092+n*.052,-.111,-.27]],.03,silver);
      }
    }
    if(hare||fox){
      const ear=joint(p,'ear',s*.079,.427,-.16);
      ear.rotation.z=-s*.34;
      const h=hare?.17:.079;
      const shape=hare?bead:gem;
      shape(ear,ink,0,h,0,.066,h+.02,.047);
      shape(ear,accent,0,h,-.032,.038,h*.83,.017);
    }
    if(ram){
      const curve=[];
      for(let k=0;k<=12;k++){
        const a=k*.47,r=.167-k*.009;
        curve.push([s*(.123+.011*k),.354+r*Math.sin(a),-.148+r*Math.cos(a)]);
      }
      nib(p,curve,.058,0xffad2e);
      for(const k of [2,4,6])bead(p,0x7d3d15,...curve[k],.059,.055,.055);
    }
  }
  if(hare)bead(p,0xffcedf,0,.285,.287,.085,.087,.085);
  if(fox)for(const n of [-1,0,1]){
    const tail=joint(p,'plume',n*.065,.214,.195);
    nib(tail,[[0,0,0],[n*.096,.054,.142],[n*.121,.206,.206],[n*.166,.31,.123]],.081,0x722cb5);
    nib(tail,[[n*.122,.187,.21],[n*.152,.279,.184],[n*.166,.354,.119]],.044,violet);
  }
  if(id==='pangolin'){
    for(let i=0;i<5;i++)for(let j=-2;j<=2;j++){
      const a=j*.59;
      const plate=gem(p,(i+j)%2?0xb95629:0xe38c42,.191*Math.sin(a),.194+.179*Math.cos(a)-.014*(i-2)**2,-.164+i*.106,.108,.052,.143);
      plate.rotation.z=-a;plate.rotation.x=-.3;
    }
    nib(p,[[0,.175,.177],[0,.098,.344],[.099,.045,.517]],.125,0x9b471e);
  }
}
function cricket(p){
  gem(p,0x236c39,0,.19,.087,.123,.096,.286);
  bead(p,ink,0,.251,-.161,.128,.124,.128);
  eyes(p,.286,-.244,.088,jade,.052);
  for(const s of [-1,1]){
    const k=joint(p,'hind',s*.098,.172,.06);
    nib(k,[[0,0,0],[s*.101,.22,.158],[s*.136,.26,.206]],.038,jade);
    stroke(k,[[s*.122,.244,.194],[s*.16,.07,.249],[s*.19,-.124,.25]],.019,ink);
    nib(p,[[s*.056,.324,-.191],[s*.091,.41,-.252],[s*.18,.53,-.294]],.012,ink);
    for(const z of [-.145,-.053])stroke(p,[[s*.065,.183,z],[s*.169,.166,z-.031],[s*.214,.031,z-.096]],.015,ink);
  }
}
function spirit(p,id){
  const mask=id==='mask',bell=id==='jelly';
  if(mask){
    gem(p,0xffdea3,0,.336,-.012,.217,.25,.119);
    for(const s of [-1,1]){
      nib(p,[[s*.099,.391,0],[s*.185,.504,0],[s*.12,.681,.026]],.05,0xf6af3d);
      gem(p,ink,s*.074,.374,-.088,.071,.028,.03).rotation.z=s*.45;
    }
    gem(p,gold,0,.462,-.08,.029,.056,.018);
  }else if(bell){
    bead(p,0x253760,0,.376,0,.238,.173,.238);
    bead(p,cyan,0,.305,0,.233,.055,.233);
    for(let i=0;i<6;i++){const a=i*Math.PI/3; nib(p,[[0,.55,0],[.165*Math.cos(a),.505,.165*Math.sin(a)],[.234*Math.cos(a),.37,.234*Math.sin(a)]],.012,0xf9bd61);}
    for(let i=0;i<8;i++)bead(p,0xf6bf55,.212*Math.sin(i*.785),.347,.212*Math.cos(i*.785),.023,.029,.023);
  }else{
    gem(p,0x19485e,0,.228,.138,.192,.192,.285);
    bead(p,ink,0,.191,-.085,.174,.15,.167);
    eyes(p,.245,-.226,.107,cyan,.055);
  }
  const count=mask?4:8;
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count,x=Math.cos(a),z=Math.sin(a);
    const arm=joint(p,'ribbon',x*.095,bell?.311:mask?.273:.151,mask?.067:bell?z*.095:-.117);
    const color=mask?ink:i%2?cyan:0x164261;
    const path=mask?[[0,0,0],[x*.222,.122,.06],[x*.278,.033,.151],[x*.142,-.139,.213]]:
      bell?[[0,0,0],[x*.062,-.129,z*.062],[x*.022,-.235,z*.022],[x*.092,-.279,z*.092]]:
      [[0,0,0],[x*.116,z*.064,-.119],[x*.18,z*.093,-.214],[x*.125,z*.121,-.313]];
    nib(arm,path,mask?.031:bell?.019:.028,color);
  }
}
function sky(p,dragon){
  bead(p,ink,0,.225,0,.112,.093,.22);
  bead(p,ink,0,.246,-.184,.128,.094,.095);
  eyes(p,.269,-.232,.092,dragon?ruby:0x8299fb,dragon?.059:.032);
  if(dragon)for(let i=0;i<4;i++)bead(p,ruby,0,.238,.15+i*.047,.04,.019,.011);
  nib(p,[[0,.23,.061],[0,.188,.327],[.07,.201,.542]],dragon?.047:.071,ink);
  for(const s of [-1,1]){
    if(dragon){
      for(const j of [-1,1]){
        const wing=joint(p,'wing',s*.064,.271,j*.056);
        wing.userData.side=s;
        bead(wing,0xac153e,s*.199,0,j*.104,.252,.024,.082).rotation.y=-s*j*.51;
        nib(wing,[[0,.021,0],[s*.224,.024,j*.098],[s*.421,.015,j*.207]],.011,0xffcd83);
      }
    }else{
      const wing=joint(p,'wing',s*.041,.218,0);
      wing.userData.side=s;
      gem(wing,0x1a245c,s*.174,0,0,.31,.057,.275);
      nib(wing,[[0,.018,-.206],[s*.219,.031,-.191],[s*.473,.042,-.024]],.024,0xfac273);
      for(let i=0;i<5;i++)gem(wing,gold,s*(.08+i*.063),.048,.09*Math.sin(i*2),.015,.012,.021);
      nib(p,[[s*.092,.202,-.188],[s*.152,.239,-.26],[s*.124,.332,-.311]],.031,ink);
    }
  }
}
const additions={
  hare:p=>beast(p,'hare'),ram:p=>beast(p,'ram'),cricket,
  mole:p=>beast(p,'mole'),pangolin:p=>beast(p,'pangolin'),squid:p=>spirit(p,'squid'),
  fox:p=>beast(p,'fox'),mask:p=>spirit(p,'mask'),jelly:p=>spirit(p,'jelly'),
  dragonfly:p=>sky(p,true),ray:p=>sky(p,false)
};

function spider(p){
  bead(p,ink,0,.28,.13,.22,.21,.26);
  bead(p,ink,0,.21,-.14,.17,.14,.15);
  stroke(p,[[-.14,.42,.17],[0,.49,.09],[.14,.42,.17]],.018,gold);
  gem(p,gold,0,.48,.19,.05,.013,.082);
  for(const s of [-1,1]){
    for(const i of [0,1]){
      const r=i?.028:.051;
      bead(p,0xed223d,s*(.062+i*.065),.24+i*.035,-.28+i*.05,r,r,r);
    }
    for(let i=0;i<4;i++){
      const z=(i-1.5)*.071,x=s*(.34-Math.abs(z)*.7);
      const leg=joint(p,'clawLeg',s*.1,.19,z);
      stroke(leg,[[0,0,0],[x*.62,.14,z],[x,.05,z*1.8],[x*1.04,-.17,z*2.4]],.023,ink);
      gem(leg,gold,x*.62,.14,z,.041,.042,.05);
    }
  }
}
export const inkModels={spider,...additions,raven:p=>flier(p,false),bat:p=>flier(p,true),mantis,worm,hopper:frog,burrower:silverfish,shard};
export function poseInk(root,e,time,reduced){
  const body=root.userData.body,c=e.crossing;

  const arc=c?Math.sin(Math.PI*c.f):0;
  const phase=reduced?0:e.progress*8;

  const {style,rest}=movement(e.variant);
  const rhythm=reduced?0:time*.004+e.id;
  for(const p of root.userData.parts){
    const stride=Math.sin(phase+(p.x<0?Math.PI:0));
    if(p.kind==='hind'||p.kind==='paw'){
      p.o.rotation.x=(reduced?0:stride*(p.kind==='hind'?.38:-.38))+arc*(p.kind==='hind'?-.84:.68);
    }
    if(p.kind==='ear')p.o.rotation.x=.26+arc*.91+.13*Math.sin(phase);
    if(p.kind==='plume')p.o.rotation.y=.24*Math.sin(rhythm+p.x*18);
    if(p.kind==='ribbon')p.o.rotation.z=.37*Math.sin(rhythm+p.x*23+p.z*13);
  }
  if(style==='Climber'){
    body.position.y+=.86*Math.min(1,arc*1.8);
    body.rotation.x=arc*.44*Math.cos(Math.PI*(c?.f??0));
    for(const p of root.userData.parts)if(p.kind==='clawLeg'){
      const step=reduced?0:Math.sin(phase*1.7+p.z*44+(p.x<0?Math.PI:0));
      p.o.rotation.y=step*.31;
      p.o.position.y=p.y+.06*Math.max(0,step);
    }
    return;
  }
  if(e.flying){

    const rate=e.variant==='dragonfly'?.038:e.variant==='ray'?.006:e.variant==='bat'?.028:e.variant==='raven'?.011:.019;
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
  if(style==='Phasewalker'){
    body.scale.x*=1-.65*arc;
    body.scale.z*=1-.65*arc;
    body.position.y+=arc*.46;
    return;
  }
  if(style==='Jumper'){
    body.position.y+=arc*1.12;
    if(c)body.rotation.x=arc*(.5-c.f);
    const cooldown=rest;
    const settle=Math.max(0,1-(cooldown-(e.rest??0))/.24);
    if(!reduced&&settle){
      const squeeze=.19*Math.sin(settle*Math.PI);
      body.scale.y*=1-squeeze;
      body.scale.x*=1+squeeze*.55;
    }
  }else if(style==='Burrower'){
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
