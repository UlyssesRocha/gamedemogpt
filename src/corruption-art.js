import * as THREE from "three";
import {corruptionAt,stainPoint} from "./corruption-rules.js?v=41";
const TAU=Math.PI*2,clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
function canvas(n){const c=document.createElement("canvas");c.width=c.height=n;return c;}
function tex(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function rand(i){const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n);}
function flat(g,geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);g.add(m);return m;}
function label(g,text,x,z,color){
 const c=canvas(256),p=c.getContext("2d");p.beginPath();p.roundRect(5,87,246,82,16);p.fillStyle="#24212e";p.fill();p.strokeStyle=color;p.lineWidth=4;p.stroke();p.font="bold 32px Georgia";for(let size=32;size>16&&p.measureText(text).width>222;){p.font="bold "+(--size)+"px Georgia";}p.fillStyle="#fff9ec";p.textAlign="center";p.textBaseline="middle";p.fillText(text,128,128);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(c),transparent:true,depthTest:false,depthWrite:false}));s.position.set(x,1.22,z);s.scale.set(1.8,1.8,1);s.renderOrder=5;g.add(s);return s;
}
function pool(g){
 const c=canvas(256),p=c.getContext("2d"),grad=p.createRadialGradient(128,128,12,128,128,127);
 grad.addColorStop(0,"#090914");grad.addColorStop(.68,"#1e1634");grad.addColorStop(.9,"#493452");grad.addColorStop(1,"#23182d00");
 p.fillStyle=grad;p.fillRect(0,0,256,256);
 for(let i=0;i<9;i++){p.beginPath();p.ellipse(128,128,18+i*12,13+i*10,i*.35,.1+i*.25,4.4+i*.22);p.strokeStyle=i%2?"#b39ac15c":"#7057839e";p.lineWidth=2;p.stroke();}
 const surface=flat(g,new THREE.PlaneGeometry(1.98,1.98),new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,toneMapped:false}),.5,.097,.5);surface.renderOrder=4;
 const bubbles=[],ripples=[];for(let i=0;i<9;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),new THREE.MeshStandardMaterial({color:0x34213e,roughness:.17}));g.add(b);bubbles.push(b);}
 for(let i=0;i<8;i++){const m=flat(g,new THREE.RingGeometry(.86,1,40),new THREE.MeshBasicMaterial({color:0xb5a0de,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),0,.115,0);m.visible=false;ripples.push({m,born:-Infinity});}
 const badge=label(g,"INK POOL",.5,.5,"#a68dcd");let cursor=0;
 return {isExit:false,spawn(x,z,now){const r=ripples[cursor++%8];r.born=now;r.m.position.set(x,.115,z);},
 reset(){for(const r of ripples){r.born=-Infinity;r.m.visible=false;}},
 animate(now,reduced,show){badge.visible=show;surface.rotation.z=reduced?0:now*.00024;
 for(let i=0;i<bubbles.length;i++){const b=bubbles[i],u=(now*.0008+i*.137)%1,a=i*2.39996,r=.18+rand(i+4)*.57;b.position.set(.5+Math.cos(a)*r,.10+Math.sin(u*Math.PI)*.20,.5+Math.sin(a)*r);b.scale.setScalar(Math.sin(u*Math.PI)*.9);b.visible=!reduced;}
 for(const r of ripples){const t=(now-r.born)/680;r.m.visible=!reduced&&t>=0&&t<1;if(r.m.visible){r.m.scale.setScalar(.12+t*.76);r.m.material.opacity=.6*(1-t);}}
 }};
}
function sheet(g){
 const n=256,c=canvas(n),p=c.getContext("2d"),t=tex(c),image=p.createImageData(n,n);
 // The Ancient Scrolls: a layered manuscript, not a flat objective marker.
 // All geometry fits the existing 2x2 protected objective.
 const cx=-.5,cz=-.5,topY=.395,w=1.72,d=1.72;
 const stained=[],dark=new THREE.Color(0x39283e);
 function material(color,opts={}){const m=new THREE.MeshStandardMaterial({color,roughness:.72,...opts});stained.push({m,base:m.color.clone()});return m;}
 function obj(geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(cx+x,y,cz+z);g.add(m);return m;}
 function leaf(width,depth,height,y,angle,offsetX,offsetZ,col){
  const shape=new THREE.Shape(),corners=[[-width/2+.035,-depth/2], [width/2-.04,-depth/2+.018],[width/2,-depth/2+.065],[width/2-.022,depth/2-.04],[width/2-.07,depth/2],[-width/2+.045,depth/2-.012],[-width/2,depth/2-.065],[-width/2+.014,-depth/2+.035]];
  corners.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});geo.rotateX(-Math.PI/2);
  const m=obj(geo,[material(col),material(0xd1b888)],offsetX,y,offsetZ);m.rotation.y=angle;
  return m;
 }
 // Bound folio backing, individually offset parchment layers and gold corner fittings.
 leaf(1.90,1.90,.065,.075,.012,0,0,0x755139);
 leaf(1.84,1.83,.034,.145,-.035,-.018,.018,0xe5cfa2);
 leaf(1.82,1.86,.035,.184,.033,.026,-.014,0xffebc4);
 leaf(1.86,1.81,.035,.224,-.025,-.024,-.018,0xf2dcb0);
 leaf(1.79,1.84,.035,.264,.045,.018,.027,0xfff2d4);
 leaf(1.78,1.79,.045,.305,-.017,-.008,0,0xf9e9c6);
 // Fine exposed page edges, offset to read at normal board zoom.
 const lineMat=material(0xb79766);
 for(let i=0;i<5;i++){const y=.16+i*.038;for(const side of [-1,1]){
  obj(new THREE.BoxGeometry(1.68,.007,.012),lineMat,0,y,side*(.906-i*.009));
  obj(new THREE.BoxGeometry(.012,.007,1.66),lineMat,side*(.905-i*.009),y,0);
 }}
 const gold=material(0xcfa958,{metalness:.58,roughness:.32}),paleGold=material(0xf0d695,{metalness:.38,roughness:.34}),wood=material(0x76513d,{roughness:.55});
 for(const side of [-1,1])for(const axis of [-1,1]){
  obj(new THREE.BoxGeometry(.17,.065,.17),gold,side*.84,.114,axis*.84);
  obj(new THREE.OctahedronGeometry(.038),paleGold,side*.84,.166,axis*.84);
 }
 // Unfurled parchment held by ornamental rollers. Cylinder axes run along X.
 for(const side of [-1,1]){
  const z=side*.81,y=topY+.045;
  const roll=obj(new THREE.CylinderGeometry(.105,.105,1.73,24),material(0xf7e6b9),0,y,z);roll.rotation.z=Math.PI/2;
  for(const x of [-.875,.875]){
   const ferrule=obj(new THREE.CylinderGeometry(.123,.123,.075,20),gold,x,y,z);ferrule.rotation.z=Math.PI/2;
   const stem=obj(new THREE.CylinderGeometry(.06,.06,.07,12),wood,x*1.045,y,z);stem.rotation.z=Math.PI/2;
   const tip=obj(new THREE.SphereGeometry(.07,12,8),paleGold,x*1.065,y,z);tip.scale.set(.85,1,1);
  }
 }
 const geo=new THREE.PlaneGeometry(w,d,20,24),pos=geo.attributes.position;
 const paper=flat(g,geo,new THREE.MeshStandardMaterial({map:t,roughness:.77,side:THREE.DoubleSide,emissive:0xffe9b5,emissiveIntensity:.15}),cx,topY,cz);
 // Hand-drawn manuscript decoration is baked into the clean paper, so stains obscure it too.
 const baseCanvas=canvas(n),b=baseCanvas.getContext("2d"),bg=b.createLinearGradient(0,0,n,n);
 bg.addColorStop(0,"#fffdf4");bg.addColorStop(.52,"#fff8e4");bg.addColorStop(1,"#f2dfb4");b.fillStyle=bg;b.fillRect(0,0,n,n);
 for(let i=0;i<1350;i++){b.fillStyle=i%2?"#b49a6720":"#ffffff75";b.fillRect(rand(i+5)*n,rand(i+271)*n,1+rand(i+11)*2,.5+rand(i+901));}
 b.strokeStyle="#b79147";b.lineWidth=2;b.strokeRect(12,15,232,226);b.lineWidth=.8;b.strokeRect(18,21,220,214);
 for(const x of [24,232])for(const y of [27,229]){b.beginPath();b.moveTo(x-6,y);b.lineTo(x,y-6);b.lineTo(x+6,y);b.lineTo(x,y+6);b.closePath();b.fillStyle="#c29b4c";b.fill();}
 b.save();b.translate(128,112);b.strokeStyle="#b58d40";b.fillStyle="#b58d40";b.lineWidth=1.6;
 for(const radius of [52,44,25]){b.beginPath();b.arc(0,0,radius,0,TAU);b.stroke();}
 for(let i=0;i<12;i++){const a=i*TAU/12;b.save();b.rotate(a);b.beginPath();b.moveTo(0,-45);b.lineTo(3,-39);b.lineTo(0,-34);b.lineTo(-3,-39);b.closePath();b.fill();b.restore();}
 b.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,r=i%2?10:37;i?b.lineTo(Math.cos(a)*r,Math.sin(a)*r):b.moveTo(Math.cos(a)*r,Math.sin(a)*r);}b.closePath();b.stroke();b.restore();
 b.strokeStyle="#826f50";b.lineWidth=1.5;
 for(let row=0;row<4;row++){const y=179+row*10;for(let j=0;j<12;j++){const x=45+j*14;b.beginPath();b.moveTo(x,y);b.lineTo(x+3,y-3-rand(j+row*13)*3);b.lineTo(x+7,y);b.lineTo(x+10,y-2);b.stroke();}}
 const base=b.getImageData(0,0,n,n).data;
 const halo=flat(g,new THREE.RingGeometry(.30,.32,48),new THREE.MeshBasicMaterial({color:0xffda86,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide}),cx,topY+.07,cz);halo.renderOrder=3;
 const sparkGeo=new THREE.OctahedronGeometry(.023),sparkMat=new THREE.MeshBasicMaterial({color:0xffe9ad,transparent:true,opacity:.72,depthWrite:false}),sparks=[];
 for(let i=0;i<6;i++)sparks.push(obj(sparkGeo,sparkMat,0,topY+.10,0));
 const badge=label(g,"ANCIENT SCROLLS",cx,cz,"#e6c37c");badge.position.y=1.46;
 let level=0,target=0,last=-Infinity;
 const field=new Float32Array(n*n),points=Array.from({length:20},(_,i)=>stainPoint(i+1));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/(n-1),v=y/(n-1),px=15.5+(u-.5)*w,pz=15.5+(v-.5)*d;let score=Infinity;
 for(let i=0;i<20;i++){const q=points[i];score=Math.min(score,i/20+Math.hypot(px-q.x,pz-q.z)*.6);}
 field[y*n+x]=score+.035*Math.sin(u*66+Math.sin(v*29)*2)+.024*Math.sin(v*93+u*35);}
 const order=Array.from(field.keys()).sort((a,b)=>field[a]-field[b]);for(let i=0;i<order.length;i++)field[order[i]]=i/(order.length-1);
 function paint(f){
 for(let i=0;i<field.length;i++){const k=i*4,ink=f===0?0:f>=1?1:smooth((f-field[i]+.018)/.036),v=25+rand(i+7)*19;
 image.data[k]=base[k]*(1-ink)+v*ink;image.data[k+1]=base[k+1]*(1-ink)+(v-7)*ink;image.data[k+2]=base[k+2]*(1-ink)+(v+15)*ink;image.data[k+3]=255;}
 p.putImageData(image,0,0);t.needsUpdate=true;
 // Ink seeps into the lower leaves, binding and gilt rollers as purity falls.
 for(const {m,base} of stained)m.color.copy(base).lerp(dark,smooth((f-.12)/.88)*.92);
 }
 paint(0);
 return {isExit:true,landingHeight:topY+.025,setCorruption(f){target=clamp(f);},reset(){level=target=0;last=-Infinity;paint(0);},
 animate(now,reduced,show){badge.visible=show;
 if(now-last>55&&Math.abs(level-target)>.0001){level=reduced?target:Math.min(target,level+.014);if(target-level<.001)level=target;paint(level);last=now;}
 const phase=reduced?0:now*.002,light=1-level;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),edge=Math.pow(Math.abs(x)/(.5*w),3);pos.setZ(i,.018*Math.sin(x*4+y*2)+.032*edge+(reduced?0:.015*Math.sin(phase+x*3+y*2)*edge));}
 pos.needsUpdate=true;geo.computeVertexNormals();paper.material.emissiveIntensity=light*(.12+.05*Math.sin(phase));halo.material.opacity=light*(.22+.12*Math.sin(phase));halo.scale.setScalar(1+.06*Math.sin(phase));halo.visible=light>.01;
 sparkMat.opacity=light*.7;
 for(let i=0;i<sparks.length;i++){const a=i*TAU/sparks.length+phase*.28,h=.05+.10*(.5+.5*Math.sin(phase+i));sparks[i].position.set(cx+Math.cos(a)*.37,topY+h,cz+Math.sin(a)*.37);sparks[i].visible=!reduced&&light>.03;}
 }
 };
}
export function makeInkEndpoint(isExit){const g=new THREE.Group();g.userData.endpoint=isExit?sheet(g):pool(g);return g;}
export class WorldCorruption{
 constructor(parent,size){this.size=size;this.c=canvas(384);this.ctx=this.c.getContext("2d");this.texture=tex(this.c);this.mesh=flat(parent,new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:this.texture,transparent:true,depthWrite:false,toneMapped:false}),0,.066,0);this.mesh.renderOrder=1.5;this.mesh.raycast=()=>{};this.mesh.visible=false;this.level=0;this.target=0;this.last=-Infinity;this.styled=new WeakMap();this.image=this.ctx.createImageData(384,384);this.tint=new THREE.Color(0x45304f);}
 reset(){this.level=this.target=0;this.last=-Infinity;this.mesh.visible=false;this.styled=new WeakMap();}
 set(f){this.target=clamp(f);}
 animate(now,reduced,objects,markers){
 if(now-this.last>90&&Math.abs(this.target-this.level)>.0001){this.level=reduced?this.target:Math.min(this.target,this.level+.025);if(this.target-this.level<.001)this.level=this.target;this.last=now;this.paint();}
 for(const root of [...objects.children,...markers.children.slice(1,-1)]){
 const intensity=corruptionAt(root.position.x+8,root.position.z+8,this.level);
 if(intensity<=0)continue;
 root.traverse(o=>{if(!o.isMesh||!o.material)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
 if(!m.color)continue;let base=this.styled.get(m);if(!base){base=m.color.clone();this.styled.set(m,base);}m.color.copy(base).lerp(this.tint,intensity*.83);
 }});
 }
 }
 paint(){const n=384,d=this.image.data;this.mesh.visible=this.level>.25;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=(y*n+x)*4,px=x/n*this.size-.5,pz=y/n*this.size-.5,f=corruptionAt(px,pz,this.level);
 const vein=Math.pow(Math.max(0,Math.sin(px*5+Math.sin(pz*3.1)*2.6)*Math.cos(pz*4.4+Math.sin(px*2.7)*2)),5);
 const noise=.5+.5*Math.sin(px*13+Math.sin(pz*9)*3);d[a]=38;d[a+1]=20;d[a+2]=52;d[a+3]=Math.round(f*(74+135*vein+26*noise));}
 this.ctx.putImageData(this.image,0,0);this.texture.needsUpdate=true;}
}
