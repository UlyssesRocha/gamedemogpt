import * as THREE from "three";
import { reflections, taperedTube } from "./atelier.js";

// One tile is one unit. The characters look along -Z with their faces lifted
// towards the board camera. Rigid details batch within each joint.
const ink=0x101226,pearl=0xfff7e1,rose=0xff899c;
const pair=fn=>{for(const s of [-1,1])fn(s);};
function pivot(parent,motion,x,y,z,side=0,index=0){
  const p=new THREE.Group();p.position.set(x,y,z);
  Object.assign(p.userData,{motion,side,index});parent.add(p);return p;
}
function surface(parent,geometry,tint,rough=.34){
  const m=new THREE.MeshStandardMaterial({color:tint,roughness:rough,
    envMap:reflections(),envMapIntensity:rough<.25?.66:.36});
  const mesh=new THREE.Mesh(geometry,m);parent.add(mesh);return mesh;
}
function bead(g,c,x,y,z,a,b=a,d=a,r=.34){
  const size=Math.max(a,b,d);
  const slices=size>.2?22:size>.065?14:size>.035?10:7;
  const mesh=surface(g,new THREE.SphereGeometry(1,slices,Math.ceil(slices*.66)),c,r);
  mesh.position.set(x,y,z);mesh.scale.set(a,b,d);return mesh;
}
function stroke(g,c,points,r,end=r,steps=10){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return surface(g,taperedTube(curve,steps,8,t=>r+(end-r)*t),c);
}
// A continuous glaze from the underside to the crown, also used on ear tips.
function glaze(mesh,low,high){
  const geo=mesh.geometry,pos=geo.attributes.position;
  geo.computeBoundingBox();
  const {min,max}=geo.boundingBox,a=new THREE.Color(low),b=new THREE.Color(high),v=new THREE.Color();
  const colors=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
    const t=(pos.getY(i)-min.y)/(max.y-min.y);
    v.copy(a).lerp(b,t*t*t).toArray(colors,3*i);
  }
  geo.setAttribute("color",new THREE.BufferAttribute(colors,3));
  mesh.material.vertexColors=true;return mesh;
}
function face(head,depth,iris,style){
  const f=pivot(head,"expression",0,0,0);
  f.rotation.x=.26;
  pair(s=>{
    const eye=pivot(f,"blink",s*.112,0,-depth+.022,s);
    eye.rotation.y=-s*.34;
    // Dark upper lid, luminous iris, two pin lights and a lower reflection.
    bead(eye,ink,0,0,0,.085,.105,.043);
    bead(eye,iris,0,-.005,-.019,.075,.089,.043);
    bead(eye,ink,0,.008,-.039,.061,.070,.037);
    bead(eye,pearl,.024,.04,-.067,.025,.026,.011);
    bead(eye,0xf8ffff,-.028,-.014,-.075,.010,.010,.005);
    bead(eye,pearl,-.006,-.071,-.044,.021,.006,.007);
    const lid=pivot(f,"closedLid",s*.112,-.008,-depth-.003,s);
    lid.visible=false;lid.rotation.y=-s*.34;
    stroke(lid,iris,[[-.064,-.012,0],[0,.012,-.019],[.064,-.012,0]],.009);
    const blush=bead(f,rose,s*.185,-.081,-depth+.065,.045,.017,.018);
    blush.rotation.y=-s*.63;
    bead(f,pearl,s*.205,-.076,-depth+.071,.008);
    const brow=bead(f,iris,s*.115,.116,-depth+.049,.033,.011,.012);
    brow.rotation.z=s*(style==="crawler"?-.28:.23);
  });
  const z=-depth+.004;
  if(style==="wisp"){
    bead(f,ink,0,-.064,z,.026,.029,.019);
    bead(f,rose,0,-.077,z-.013,.017,.010,.008);
  }else{
    stroke(f,0xe1acb3,[[-.043,-.045,z+.002],[-.021,-.06,z-.005],[0,-.054,z-.008],[.021,-.06,z-.005],[.043,-.045,z+.002]],.008);
    if(style==="crawler")pair(s=>bead(f,pearl,s*.043,-.064,z,.012,.022,.009));
  }
}
function blot(g){
  const mint=0x58ffd2;
  const head=pivot(g,"jelly",0,.29,0);
  glaze(bead(head,0xffffff,0,0,0,.322,.275,.30,.22),0x11152c,0x286780);
  // A liquid skirt with rounded lobes, and a droplet just leaving the nib.
  for(let i=0;i<7;i++){
    const a=(i+.5)*Math.PI*2/7;
    bead(head,0x15243e,Math.sin(a)*.20,-.181,Math.cos(a)*.20,.139,.095,.136,.22);
  }
  pair(s=>{
    const arm=pivot(head,"flipper",s*.264,-.107,-.103,s);
    bead(arm,0x1a3d55,s*.039,-.012,-.032,.078,.071,.107,.22);
    bead(arm,mint,s*.06,.022,-.105,.024,.014,.013);
  });
  face(head,.30,mint,"blot");
  const tip=pivot(head,"curl",0,.18,.024);
  glaze(stroke(tip,0xffffff,[[0,0,0],[-.02,.094,.008],[-.095,.193,.06],[-.086,.26,.125],[-.022,.297,.15]],.152,.004,17),0x194157,0x63ecd4);
  const drop=pivot(tip,"dewdrop",.037,.323,.154);
  bead(drop,mint,0,0,0,.044,.052,.044,.22);
  bead(drop,pearl,.014,.018,-.035,.012);
  for(const [x,y,z,r] of [[.145,.2,-.14,.032],[.089,.223,-.138,.014],[-.225,.146,.134,.026],[-.163,.191,.158,.017]])
    bead(head,mint,x,y,z,r,r*.66,r);
}
function crawler(g){
  const blue=0x86deff;
  const abdomen=pivot(g,"carapace",0,.236,.128);
  bead(abdomen,0x202843,0,0,0,.252,.19,.288);
  for(let i=0;i<3;i++){
    const q=pivot(abdomen,"shellPlate",0,.064-i*.011,.015+i*.09,0,i);
    const w=.26-.029*i;
    glaze(bead(q,0xffffff,0,0,0,w,.188-.015*i,.134,.24),0x192942,0x527ece);
    pair(s=>{
      bead(q,blue,s*w*.73,.12-i*.01,.042,.039,.018,.036).rotation.z=-s*.62;
      bead(q,0xfde3a1,s*w*.88,.078-i*.007,.046,.017);
    });
    bead(q,0x9bdffc,0,.187-i*.015,0,.029,.012,.059);
  }
  pair(s=>{
    for(let i=0;i<3;i++){
      const leg=pivot(g,"boot",s*.16,.182,.235-i*.18,s,i);
      const length=i===1?.219:.18;
      stroke(leg,0x253251,[[0,0,0],[s*length*.71,.021,0],[s*length,-.09,0]],.055,.033,6);
      bead(leg,0x476da6,s*length*.73,.005,0,.062,.056,.055);
      bead(leg,0x17203b,s*length,-.121,-.02,.063,.062,.086);
      bead(leg,blue,s*length,-.127,-.078,.045,.03,.035);
    }
  });
  const head=pivot(g,"scout",0,.303,-.172);
  glaze(bead(head,0xffffff,0,0,0,.296,.25,.238,.26),0x181830,0x43579d);
  face(head,.238,blue,"crawler");
  pair(s=>{
    const feeler=pivot(head,"feeler",s*.122,.176,0,s);
    stroke(feeler,0x26345c,[[0,0,0],[s*.029,.117,.022],[s*.102,.182,-.018],[s*.137,.177,-.073]],.028,.016);
    bead(feeler,blue,s*.137,.177,-.073,.049,.055,.049,.22);
    bead(feeler,pearl,s*.137+.014,.198,-.114,.014);
    bead(head,blue,s*.047,.219,-.105,.029,.014,.037).rotation.z=-s*.48;
  });
}
function wisp(g){
  const light=0xffcf83,lavender=0xd6afff;
  const head=pivot(g,"spirit",0,.476,0);
  glaze(bead(head,0xffffff,0,0,0,.287,.248,.247,.27),0x392555,0xb683fd);
  // The inset velvet mask keeps the face readable against the violet crown.
  const mask=bead(head,0x271d4d,0,.028,-.072,.256,.204,.205);
  mask.rotation.x=.26;
  face(head,.279,light,"wisp");
  pair(s=>{
    const ear=pivot(head,"tuft",s*.136,.118,.024,s);
    glaze(stroke(ear,0xffffff,[[0,0,0],[s*.067,.07,.004],[s*.112,.172,.025],[s*.099,.253,.118]],.114,.002,13),0x6744b6,0xffbcfd);
    stroke(ear,lavender,[[s*.031,.054,-.077],[s*.086,.116,-.042],[s*.112,.193,.024]],.026,.003);
    const fin=pivot(head,"winglet",s*.201,-.067,0,s);
    glaze(stroke(fin,0xffffff,[[0,0,0],[s*.103,-.038,.033],[s*.18,.03,.116]],.07,.004),0x9360db,0xffceff);
  });
  for(let i=0;i<5;i++){
    const side=i-2,x=side*.067;
    const tail=pivot(head,"veil",x,-.144,.015,side,i);
    const len=.229-Math.abs(side)*.041;
    glaze(stroke(tail,0xffffff,[[0,0,0],[x*.32,-len*.51,.043],[x*.67,-len,.128],[x*.87,-len*.88,.32-Math.abs(x)]],.087,.003,12),0xdaa3fc,0x542c9e);
  }
  const star=pivot(head,"wish",0,.319,.018);
  bead(star,light,0,0,0,.024,.066,.025);
  bead(star,light,0,0,0,.052,.021,.024);
  bead(star,pearl,0,0,-.019,.018);
  bead(head,lavender,0,.171,-.185,.026,.04,.016);
}
export function buildOpeningMob(g,id,tier){
  const sculpt={blot,crawler,wisp}[id];
  sculpt(g);
  // Rank markings travel on the back, clear of the face and eyes.
  if(tier>1){
    const carrier=g.children.find(p=>["jelly","carapace","spirit"].includes(p.userData.motion));
    for(let i=0;i<tier-1;i++){
      const offset=(i-(tier-2)/2)*.09;
      const z=id==="crawler"?.23:id==="blot"?.264:.209;
      const gem=surface(carrier,new THREE.OctahedronGeometry(.052),[0,0,0x7edfff,0xed9aff,0xffcf52][tier]);
      gem.position.set(offset,id==="crawler"?.177:.115,z);gem.scale.y=1.48;
    }
  }
}
