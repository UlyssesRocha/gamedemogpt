import * as THREE from "three";
import {corruptionAt,stainPoint} from "./corruption-rules.js?v=41";
const TAU=Math.PI*2,clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
function canvas(n){const c=document.createElement("canvas");c.width=c.height=n;return c;}
function tex(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function rand(i){const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n);}
function flat(g,geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);g.add(m);return m;}
function label(g,text,x,z,color){
 const c=canvas(256),p=c.getContext("2d");p.beginPath();p.roundRect(5,87,246,82,16);p.fillStyle="#24212e";p.fill();p.strokeStyle=color;p.lineWidth=4;p.stroke();p.font="bold 32px Georgia";p.fillStyle="#fff9ec";p.textAlign="center";p.textBaseline="middle";p.fillText(text,128,128);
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
 const geo=new THREE.PlaneGeometry(1.94,1.94,24,24),pos=geo.attributes.position;
 const paper=flat(g,geo,new THREE.MeshStandardMaterial({map:t,roughness:.86,side:THREE.DoubleSide,emissive:0xffecd1,emissiveIntensity:.16}),-.5,.155,-.5);
 flat(g,new THREE.PlaneGeometry(1.98,1.98),new THREE.MeshStandardMaterial({color:0xb99c64,roughness:.8}),-.5,.094,-.5);
 const halo=flat(g,new THREE.RingGeometry(.82,.87,48),new THREE.MeshBasicMaterial({color:0xffe8a5,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide}),-.5,.24,-.5);
 const badge=label(g,"PURE PAGE",-.5,-.5,"#e6c37c");let level=0,target=0,last=-Infinity;
 const field=new Float32Array(n*n),points=Array.from({length:20},(_,i)=>stainPoint(i+1));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/(n-1),v=y/(n-1),px=14.53+u*1.94,pz=14.53+v*1.94;let score=Infinity;
 for(let i=0;i<20;i++){const q=points[i];score=Math.min(score,i/20+Math.hypot(px-q.x,pz-q.z)*.6);}
 field[y*n+x]=score+.035*Math.sin(u*66+Math.sin(v*29)*2)+.024*Math.sin(v*93+u*35);}
 const order=Array.from(field.keys()).sort((a,b)=>field[a]-field[b]);for(let i=0;i<order.length;i++)field[order[i]]=i/(order.length-1);
 function paint(f){
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,b=i*4,grain=rand(i)*5,edge=Math.min(x,y,n-1-x,n-1-y),gold=edge>4&&edge<7;
 const ink=f===0?0:f>=1?1:smooth((f-field[i]+.018)/.036);const dark=25+rand(i+7)*19;
 const base=gold?[190,154,88]:[255-grain,253-grain,246-grain];image.data[b]=base[0]*(1-ink)+dark*ink;image.data[b+1]=base[1]*(1-ink)+(dark-7)*ink;image.data[b+2]=base[2]*(1-ink)+(dark+15)*ink;image.data[b+3]=255;}
 p.putImageData(image,0,0);t.needsUpdate=true;
 }
 paint(0);
 return {isExit:true,setCorruption(f){target=clamp(f);},reset(){level=target=0;last=-Infinity;paint(0);},
 animate(now,reduced,show){badge.visible=show;
 if(now-last>55&&Math.abs(level-target)>.0001){level=reduced?target:Math.min(target,level+.014);if(target-level<.001)level=target;paint(level);last=now;}
 const phase=reduced?0:now*.002;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),edge=Math.pow(Math.abs(x)/.97,3);pos.setZ(i,.025*Math.sin(x*4+y*2)+.10*edge+(reduced?0:.023*Math.sin(phase+x*3+y*2)*edge));}
 pos.needsUpdate=true;geo.computeVertexNormals();paper.material.emissiveIntensity=(1-level)*(.14+.07*Math.sin(phase));halo.material.opacity=(1-level)*(.22+.14*Math.sin(phase));halo.scale.setScalar(1+.035*Math.sin(phase));}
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
