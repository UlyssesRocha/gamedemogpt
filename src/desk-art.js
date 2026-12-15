import { reflections } from "./atelier.js";
import * as THREE from "three";
const Y=-1.42,TAU=Math.PI*2;
function rng(s){return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function canvas(w,h=w){const c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function texture(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
function wood(){
  const c=canvas(1536),g=c.getContext("2d"),r=rng(381);
  const colors=["#492c20","#392218","#543225","#42271c","#4c2e21","#382218"];
  for(let p=0;p<6;p++){
    const y=p*256;g.fillStyle=colors[p];g.fillRect(0,y,1536,256);
    const wash=g.createLinearGradient(0,y,0,y+256);wash.addColorStop(0,"#130b0870");wash.addColorStop(.08,"#bd82572d");wash.addColorStop(.55,"#86543915");wash.addColorStop(.98,"#180c0866");wash.addColorStop(1,"#100806aa");g.fillStyle=wash;g.fillRect(0,y,1536,256);
    g.save();g.beginPath();g.rect(0,y,1536,256);g.clip();
    for(let i=0;i<400;i++){const v=y+r()*256,amp=1+r()*6,phase=r()*TAU,f=1+r()*3;g.beginPath();for(let x=-8;x<=1544;x+=12){const yy=v+Math.sin(x/1536*TAU*f+phase)*amp+Math.sin(x*.024+phase)*amp*.22;x===-8?g.moveTo(x,yy):g.lineTo(x,yy);}g.lineWidth=.45+r()*1.35;g.strokeStyle=r()<.58?"rgba(13,6,3,.19)":"rgba(204,139,87,.10)";g.stroke();}
    for(let k=0;k<2;k++){const x=190+r()*1150,yy=y+45+r()*160;for(let i=1;i<=15;i++){g.beginPath();g.ellipse(x,yy,6+i*5.4,1+i*1.15,.03,0,TAU);g.strokeStyle=i%2?"#1a0e0860":"#a56a382c";g.lineWidth=.9;g.stroke();}}
    g.restore();g.fillStyle="#170c08";g.fillRect(0,y,1536,3);g.fillStyle="#97603b45";g.fillRect(0,y+3,1536,2);
  }
  for(let i=0;i<26000;i++){g.fillStyle=r()<.5?"#e1b07e0c":"#10080414";g.fillRect(r()*1536,r()*1536,1+r()*3,1);}
  return texture(c);
}
function mat(color,extra={}){return new THREE.MeshStandardMaterial({color,roughness:.78,...extra});}
function mesh(p,geo,m,x=0,y=0,z=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o;}
function group(p,x,y,z,a=0){const o=new THREE.Group();o.position.set(x,y,z);o.rotation.y=a;p.add(o);return o;}
function box(p,w,h,d,m,x,y,z){return mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);}
function cyl(p,r1,r2,h,m,x,y,z,n=24){return mesh(p,new THREE.CylinderGeometry(r1,r2,h,n),m,x,y,z);}
function flat(p,w,d,m,x,y,z){const o=mesh(p,new THREE.PlaneGeometry(w,d),m,x,y,z);o.rotation.x=-Math.PI/2;return o;}
function ring(p,r,t,m,x,y,z){const o=mesh(p,new THREE.TorusGeometry(r,t,8,36),m,x,y,z);o.rotation.x=-Math.PI/2;return o;}
function radial(inner,outer){const c=canvas(128),g=c.getContext("2d"),d=g.createRadialGradient(64,64,1,64,64,64);d.addColorStop(0,inner);d.addColorStop(1,outer);g.fillStyle=d;g.fillRect(0,0,128,128);return texture(c);}
function mapArt(){
  const c=canvas(768,512),g=c.getContext("2d"),r=rng(771),d=g.createRadialGradient(384,256,20,384,256,450);d.addColorStop(0,"#c9a875");d.addColorStop(1,"#8d603b");g.fillStyle=d;g.fillRect(0,0,768,512);
  for(let i=0;i<18000;i++){g.fillStyle=r()<.5?"#4327130e":"#fff3bf15";g.fillRect(r()*768,r()*512,1+r()*3,1);}
  g.strokeStyle="#69472f";g.lineWidth=2;g.strokeRect(15,15,738,482);g.strokeRect(22,22,724,468);
  for(let i=0;i<34;i++){const x=45+r()*600,y=50+r()*390,s=8+r()*18;g.beginPath();g.moveTo(x-s,y+s*.5);g.lineTo(x,y-s);g.lineTo(x+s,y+s*.5);g.moveTo(x,y-s);g.lineTo(x+2,y+2);g.lineTo(x+8,y+6);g.strokeStyle="#68472f80";g.lineWidth=1;g.stroke();}
  g.save();g.translate(630,118);g.strokeStyle="#734b32";for(const rr of [58,51,12]){g.beginPath();g.arc(0,0,rr,0,TAU);g.stroke();}for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.beginPath();g.moveTo(0,-65);g.lineTo(8,-8);g.lineTo(0,0);g.lineTo(-8,-8);g.closePath();g.fillStyle=i%2?"#b68e55":"#67432d";g.fill();g.stroke();}g.restore();
  g.setLineDash([8,6]);g.strokeStyle="#783c36";g.beginPath();g.moveTo(38,380);g.bezierCurveTo(190,320,140,70,340,175);g.bezierCurveTo(420,240,510,335,728,290);g.stroke();return texture(c);
}
export function makeWritingDesk(){
  const root=new THREE.Group(),animated=[],w=wood();w.wrapS=w.wrapT=THREE.RepeatWrapping;w.repeat.set(4,4);
  // Fade the oak into the cool shadows at the edges of the work surface.
  const surface=new THREE.PlaneGeometry(120,120,48,48);
  const pos=surface.attributes.position,colors=[];
  for(let i=0;i<pos.count;i++){
    const distance=Math.hypot(pos.getX(i),pos.getY(i));
    const v=THREE.MathUtils.smoothstep(distance,7,22);
    colors.push(.31-.27*v,.245-.18*v,.235-.08*v);
  }
  surface.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  mesh(root,surface,mat(0xffffff,{map:w,roughness:.91,vertexColors:true}),0,Y,0).rotation.x=-Math.PI/2;
  const sh=radial("#09040bea","#09040b00");
  const shadow=(x,z,w,d)=>flat(root,w,d,new THREE.MeshBasicMaterial({map:sh,transparent:true,depthWrite:false,toneMapped:false}),x,Y+.012,z);
  const brass=mat(0xd79b4d,{metalness:.73,roughness:.31,envMap:reflections(),envMapIntensity:.81}),dark=mat(0x4c331c,{metalness:.25}),wax=mat(0xd5ab73),paper=mat(0xb68b55),red=mat(0x612727),ink=mat(0x1d1921,{roughness:.26,metalness:.15}),map=mapArt();
  for(const [x,z,a] of [[-14.5,5.5,.28],[12,-13.8,-.4],[14,10,.68]]){shadow(x,z,7,5);const g=group(root,x,Y+.023,z,a);box(g,6.2,.035,4.3,paper,0,0,0);flat(g,6.15,4.25,mat(0xffffff,{map,roughness:1}),0,.021,0);}
  function candle(x,z,h){shadow(x,z,3.5,3.5);const g=group(root,x,Y,z);cyl(g,.76,.88,.13,dark,0,.065,0);ring(g,.65,.06,brass,0,.15,0);cyl(g,.35,.42,h,wax,0,.15+h/2,0);cyl(g,.3,.35,.07,mat(0xe2bc82),0,.15+h,0);
    const r=rng(21);for(let i=0;i<7;i++){const a=r()*TAU,l=.12+r()*.38;cyl(g,.055,.07,l,wax,Math.cos(a)*.33,h+.1-l/2,Math.sin(a)*.33,8);}
    cyl(g,.025,.03,.13,mat(0x21140d),0,h+.23,0,8);
    const flame=mesh(g,new THREE.SphereGeometry(.115,12,10),new THREE.MeshBasicMaterial({color:0xffbd61,toneMapped:false}),0,h+.41,0);flame.scale.set(.75,2,.75);
    const core=mesh(flame,new THREE.SphereGeometry(.048,10,8),new THREE.MeshBasicMaterial({color:0xfff5cc,toneMapped:false}),0,-.035,0);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:radial("#ffd67c70","#ff8c1800"),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));halo.position.set(0,h+.42,0);halo.scale.set(3.55,3.55,1);g.add(halo);
    const light=new THREE.PointLight(0xffa24b,17,7,2);light.position.set(0,h+.45,0);g.add(light);animated.push({flame,light,halo,phase:x+z});
  }
  candle(-12.8,2.7,1.52);candle(3.8,-13.5,1.15);
  shadow(-12.3,7,3.4,3.4);const bottle=group(root,-12.3,Y,7,.2);box(bottle,1.3,.14,1.3,dark,0,.07,0);box(bottle,1.13,.85,1.13,ink,0,.55,0);box(bottle,.99,.1,.99,mat(0x4b3540,{roughness:.22}),0,1.02,0);cyl(bottle,.33,.39,.26,ink,0,1.2,0);ring(bottle,.33,.065,brass,0,1.34,0);cyl(bottle,.27,.27,.04,mat(0x09090d),0,1.32,0);
  const quill=group(root,-14,Y+.16,8.8,-.68),stem=cyl(quill,.035,.055,3.5,brass,0,0,0,8);stem.rotation.z=Math.PI/2;
  const shape=new THREE.Shape();shape.moveTo(-1.5,0);shape.bezierCurveTo(-1.1,.85,.8,.94,1.72,.04);shape.bezierCurveTo(.58,-.34,-.6,-.28,-1.5,0);const feather=mesh(quill,new THREE.ShapeGeometry(shape),mat(0x6a3036,{side:THREE.DoubleSide}),.1,.04,0);feather.rotation.x=-Math.PI/2;
  const veins=[];for(let i=0;i<10;i++){const x=-1.2+i*.28;veins.push(new THREE.Vector3(x,.065,0),new THREE.Vector3(x+.32,.065,-.52*Math.sin((i+1)/11*Math.PI)),new THREE.Vector3(x,.065,0),new THREE.Vector3(x+.2,.065,.2*Math.sin((i+1)/11*Math.PI)));}quill.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(veins),new THREE.LineBasicMaterial({color:0xb3776b,transparent:true,opacity:.65})));
  const scroll=group(root,12.9,Y+.46,-5.2,-.3);shadow(12.9,-5.2,5,3);for(const z of [-.67,.67]){const roll=cyl(scroll,.39,.42,3.2,paper,0,0,z);roll.rotation.z=Math.PI/2;for(const x of [-1.57,1.57]){const end=ring(scroll,.27,.035,dark,x,0,z);end.rotation.set(0,Math.PI/2,0);}}const belt=cyl(scroll,.423,.423,.36,red,0,0,.67);belt.rotation.z=Math.PI/2;cyl(scroll,.22,.25,.08,red,.05,.43,.67);ring(scroll,.15,.025,brass,.05,.48,.67);
  shadow(12.9,3.5,4,4);const arm=group(root,12.9,Y,3.5);cyl(arm,.62,.79,.18,dark,0,.09,0);cyl(arm,.23,.35,.56,brass,0,.39,0);for(const [rx,ry,rz] of [[0,0,0],[Math.PI/2,0,0],[.5,.7,.6]]){const o=mesh(arm,new THREE.TorusGeometry(.87,.055,10,48),brass,0,1.3,0);o.rotation.set(rx,ry,rz);}mesh(arm,new THREE.SphereGeometry(.19,16,12),mat(0x7b5840,{metalness:.4}),0,1.3,0);
  // Additional scholar's instruments, grouped outside the atlas footprint.
  const leather=mat(0x392522),greenLeather=mat(0x354039),pageEdge=mat(0xc4a174),goldInk=mat(0xb18a49,{metalness:.25,roughness:.55});
  // A stack of two reference codices with gilt spine bands and page edges.
  shadow(-11.9,-3.8,5,4.4);const books=group(root,-11.9,Y,-3.8,-.16);
  function codex(parent,y,w,d,h,cover,angle){
    const b=group(parent,0,y,0,angle);
    box(b,w,h*.72,d-.12,pageEdge,0,h*.5,0);
    for(const yy of [.055,h-.055])box(b,w+.16,.11,d+.17,cover,0,yy,0);
    box(b,.17,h,d+.15,cover,-w/2,h*.5,0);
    for(const z of [-d*.34,0,d*.34])box(b,.19,h+.012,.085,goldInk,-w/2,h*.5,z);
    const lineMat=mat(0x97734d);
    for(let i=1;i<=5;i++)box(b,.012,.009,d-.24,lineMat,w/2+.004,.14+i*(h-.28)/6,0);
    for(const side of [-1,1]){
      box(b,w-.23,.012,.025,goldInk,0,h+.008,side*(d/2-.12));
      box(b,.025,.012,d-.24,goldInk,side*(w/2-.09),h+.008,0);
    }
    ring(b,.23,.025,goldInk,0,h+.015,0);
    return b;
  }
  codex(books,0,3.1,2.2,.46,leather,0);codex(books,.46,2.7,1.9,.37,greenLeather,.23);
  // A surveyor's compass with a clear etched face, needle and suspension loop.
  const compass=group(root,-3.3,Y+.02,-11.5,.32);shadow(-3.3,-11.5,2.8,2.8);
  cyl(compass,.86,.91,.17,dark,0,.085,0);cyl(compass,.76,.76,.035,paper,0,.18,0);ring(compass,.8,.055,brass,0,.21,0);
  for(let i=0;i<24;i++){const a=i*TAU/24;const tick=box(compass,.018,.014,i%6===0?.17:.08,dark,Math.sin(a)*.64,.205,Math.cos(a)*.64);tick.rotation.y=a;}
  const needleShape=new THREE.Shape();needleShape.moveTo(0,.54);needleShape.lineTo(-.09,0);needleShape.lineTo(0,-.54);needleShape.lineTo(.09,0);needleShape.closePath();
  const needle=mesh(compass,new THREE.ShapeGeometry(needleShape),mat(0x963e39,{side:THREE.DoubleSide}),0,.225,0);needle.rotation.x=-Math.PI/2;needle.rotation.z=.48;
  cyl(compass,.065,.065,.055,brass,0,.24,0);ring(compass,.15,.035,brass,0,.12,-.96);
  // Seal press and a folded sealed letter near the lower margin of the book.
  shadow(5.6,11.9,4.8,3.5);const letter=group(root,5.6,Y+.026,11.9,-.19);
  box(letter,2.85,.045,1.85,paper,0,0,0);
  const fold=new THREE.Shape();fold.moveTo(-1.40,.91);fold.lineTo(1.40,.91);fold.lineTo(0,-.28);fold.closePath();const flap=mesh(letter,new THREE.ShapeGeometry(fold),mat(0xd0ae7d,{side:THREE.DoubleSide}),0,.033,0);flap.rotation.x=-Math.PI/2;
  cyl(letter,.26,.29,.055,red,0,.07,.25);ring(letter,.16,.018,goldInk,0,.103,.25);
  const stamp=group(root,8.0,Y,11.1,.4);shadow(8.0,11.1,1.9,1.9);
  cyl(stamp,.30,.37,.12,brass,0,.06,0);cyl(stamp,.17,.24,.18,dark,0,.21,0);cyl(stamp,.15,.18,.36,leather,0,.48,0);
  const handle=mesh(stamp,new THREE.SphereGeometry(.26,16,12),mat(0x613c2b,{roughness:.42}),0,.73,0);handle.scale.set(1,.78,1);
  // Two corked vials of pigments used by the living atlas.
  shadow(10.6,-10.2,3.5,2.6);const vials=group(root,10.6,Y,-10.2,.2);
  for(const [x,z,h,color] of [[-.44,0,.72,0x376454],[.46,.26,.93,0x483c65]]){
    const glass=mat(color,{roughness:.29,metalness:.12});
    cyl(vials,.28,.33,h,glass,x,h/2,z,16);cyl(vials,.16,.28,.13,glass,x,h+.065,z,16);
    cyl(vials,.15,.15,.18,glass,x,h+.21,z,16);ring(vials,.16,.027,brass,x,h+.31,z);
    cyl(vials,.14,.13,.16,mat(0x94704a),x,h+.39,z,12);
    cyl(vials,.303,.303,.17,paper,x,h*.45,z,16);
  }
  return {root,animate(t,reduced){for(const o of animated){const f=reduced?1:1+.07*Math.sin(t*.008+o.phase)+.04*Math.sin(t*.021+o.phase);o.flame.scale.set(.75/f,2*f,.75/f);o.light.intensity=17*f;o.halo.material.opacity=.82*f;}}};
}
