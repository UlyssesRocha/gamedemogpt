import * as THREE from "three";
import {corruptionAt,stainPoint} from "./corruption-rules.js?v=42";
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
 // A breathing liquid surface: the perimeter, moving highlights and shallow meniscus share a heartbeat.
 const events=Array.from({length:8},()=>new THREE.Vector4(0,0,-10,0));
 const uniforms={uTime:{value:0},uEvents:{value:events}};
 const surface=flat(g,new THREE.PlaneGeometry(2.06,2.06,28,28),new THREE.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`varying vec2 vUv;
   uniform float uTime;
   void main(){
    vUv=uv;vec3 q=position;
    float beat=.5-.5*cos(uTime*2.6);
    float r=length(q.xy);
    // Lift the meniscus subtly in the middle, keeping the parchment contact fixed.
    q.z+= (.025+.055*beat)*exp(-r*r*5.5)*(1.-smoothstep(.65,.85,r));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.0);
   }`,
  fragmentShader:`varying vec2 vUv;
   uniform float uTime;
   uniform vec4 uEvents[8];
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
   float fbm(vec2 p){return .57*noise(p)+.28*noise(p*2.13+9.1)+.15*noise(p*4.31-7.2);}
   void main(){
    vec2 p=vec2(vUv.x-.5,.5-vUv.y)*2.06;
    float t=uTime, a=atan(p.y,p.x), r=length(p);
    float broad=.045*sin(a*3.+.8)+.037*sin(a*5.-1.4)+.021*sin(a*9.+.3);
    // An obvious slow heartbeat (2.4 s), with a smaller secondary kick and uneven edges.
    float cycle=t*2.6, beat=.5-.5*cos(cycle);
    float kick=pow(max(0.,sin(cycle-1.1)),5.);
    float breathing=.19*(beat-.5)+.028*kick+.035*sin(t*1.12+a*2.)+.022*sin(t*.83-a*5.);
    float grain=noise(p*105.), rough=fbm(p*13.);
    float swell=0., wave=0., dent=0.;
    for(int i=0;i<8;i++){
     vec4 e=uEvents[i];float age=e.z;
     if(age>=0. && age<1.5){
      float d=length(p-e.xy), pulse=sin(3.14159*clamp(age/.8,0.,1.));
      swell+=e.w*.035*pulse*exp(-d*d*2.5);
      float front=d-age*.86+.025*sin(a*7.+age*5.);
      wave+=e.w*exp(-front*front*220.)*exp(-age*3.2)*sin(front*36.);
      dent+=e.w*exp(-d*d*22.)*exp(-age*5.);
     }
    }
    // Broad irregular body and narrow capillary fingers, without rotating rings.
    float edge=.81+broad+breathing+(rough-.5)*.09+min(swell,.09);
    float dist=r-edge;
    float finger=pow(max(0.,sin(a*19.+sin(a*7.)*2.3)),9.);
    float bleed=.035+finger*(.045+.065*beat+.025*sin(t*1.2+a*4.));
    float wet=1.-smoothstep(-.035,.018,dist);
    float stain=(1.-smoothstep(-.005,bleed+.035,dist+(grain-.5)*.026))*.44;
    float alpha=max(wet*.98,stain);
    // Broad advected marbling with fine, dim satin highlights.
    vec2 flow=vec2(fbm(p*3.2+vec2(t*.22,-t*.15)),fbm(p*3.2+vec2(-t*.18,t*.24)+19.));
    float marbling=fbm(p*5.1+flow*2.8+vec2(t*.12,-t*.10)-p*beat*.35);
    float sheen=pow(max(0.,1.-abs(marbling-.54)*7.),4.);
    float rim=smoothstep(-.11,-.025,dist)*(1.-smoothstep(-.025,.025,dist));
    // A broad, broken pressure wave travels outwards as the ink expands.
    float u=fract(t*2.6/6.2831853);
    float front=r-(.10+u*.83)+.052*sin(a*3.+.7)+.028*sin(a*7.-t);
    float pressure=exp(-front*front*57.)*sin(u*3.14159265)*(.45+.55*rough);
    // Off-centre moving reflections make it read as wet ink rather than a black hole.
    vec2 glintP=p-vec2(-.20+.13*sin(t*.94),.16+.10*cos(t*.72));
    float reflection=exp(-dot(glintP*vec2(1.1,2.1),glintP*vec2(1.1,2.1))*4.0);
    vec3 ink=mix(vec3(.037,.031,.046),vec3(.16,.145,.175),marbling);
    ink+=vec3(.34,.31,.38)*(sheen*(.25+.17*beat)+rim*(.18+.18*beat)+pressure*.34+wave*.25);
    ink+=vec3(.15,.14,.17)*reflection*(.32+.44*beat);
    ink*=1.-min(dent,.8)*.32;
    vec3 dry=vec3(.20,.145,.115)*( .83+grain*.23);
    vec3 color=mix(dry,ink,wet);
    // Keep all four spawn tiles visually joined; fade at the protected plaza boundary.
    alpha*=1.-smoothstep(.965,1.03,max(abs(p.x),abs(p.y)));
    gl_FragColor=vec4(max(color,vec3(0.)),alpha);
   }`
 }),.5,.097,.5);
 surface.renderOrder=4;surface.raycast=()=>{};
 // Fixed, reusable particles; their ballistic arcs end at the liquid surface.
 const dropGeo=new THREE.SphereGeometry(1,10,7),dropMat=new THREE.MeshStandardMaterial({color:0x201b24,roughness:.28,metalness:.12});
 const drops=Array.from({length:40},()=>{const m=new THREE.Mesh(dropGeo,dropMat);m.visible=false;m.raycast=()=>{};g.add(m);return {m,born:-Infinity};});
 // Occasional low liquid beads during idle, reusing the same geometry and material.
 const beads=Array.from({length:4},(_,i)=>{const m=new THREE.Mesh(dropGeo,dropMat);m.visible=false;m.raycast=()=>{};g.add(m);return {m,phase:i*.273,angle:i*2.39996,r:.21+rand(i+71)*.29};});
 const badge=label(g,"INK POOL",.5,.5,"#897b88");
 let cursor=0,dropCursor=0,serial=0;
 function spawn(x,z,now,boss=false){
  const e=events[cursor++%events.length];e.set(x-.5,z-.5,0,boss?1.7:1);e.born=now;
  const count=boss?16:7;
  for(let i=0;i<count;i++){
   const d=drops[dropCursor++%drops.length],seed=++serial;
   const a=rand(seed+13)*TAU,speed=(.15+rand(seed+23)*.38)*(boss?1.3:1);
   Object.assign(d,{born:now+80+rand(seed+2)*130,x,z,vx:Math.cos(a)*speed,vz:Math.sin(a)*speed,vy:(.55+rand(seed+7)*.65)*(boss?1.35:1),r:.015+rand(seed+31)*.022});
  }
 }
 return {isExit:false,spawn,
 reset(){cursor=dropCursor=serial=0;for(const e of events){e.set(0,0,-10,0);e.born=-Infinity;}for(const d of drops){d.born=-Infinity;d.m.visible=false;}for(const b of beads)b.m.visible=false;},
 animate(now,reduced,show){
  badge.visible=show;uniforms.uTime.value=reduced?0:now*.001;
  for(const b of beads){
   const phase=(now*.00036+b.phase)%1,age=phase/.31;
   b.m.visible=!reduced&&age<1;
   if(!b.m.visible)continue;
   const lift=Math.sin(Math.PI*age),radius=.025+.014*lift;
   b.m.position.set(.5+Math.cos(b.angle)*b.r,.11+.17*lift,.5+Math.sin(b.angle)*b.r);
   b.m.scale.set(radius*lift,radius*lift*(1+.55*Math.abs(Math.cos(Math.PI*age))),radius*lift);
  }
  for(const e of events){e.z=reduced?-10:(now-(e.born??-Infinity))/1000;if(!Number.isFinite(e.z)||e.z>=1.5)e.z=-10;}
  for(const d of drops){
   const age=(now-d.born)/1000,life=2*d.vy/3.7;
   d.m.visible=!reduced&&age>=0&&age<life;
   if(!d.m.visible)continue;
   const y=d.vy*age-1.85*age*age,fade=1-smooth((age/life-.72)/.28);
   d.m.position.set(d.x+d.vx*age,.105+y,d.z+d.vz*age);
   d.m.scale.set(d.r*fade,d.r*fade*(1+Math.abs(d.vy-3.7*age)*.45),d.r*fade);
  }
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
// Static fibre and seam field; only the stain front is repainted during play.
function makePaperStainField(n,size){
 const field=new Float32Array(n*n*3);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const px=(x+.5)/n*size-.5,pz=(y+.5)/n*size-.5,i=(y*n+x)*3;
  const seam=Math.min(Math.abs(px-Math.floor(px)-.5),Math.abs(pz-Math.floor(pz)-.5));
  const capillary=Math.exp(-seam*24);
  const vein=Math.pow(Math.max(0,Math.sin(px*5+Math.sin(pz*3.1)*2.6)*Math.cos(pz*4.4+Math.sin(px*2.7)*2)),5);
  const fibre=.5+.5*Math.sin(px*29+Math.sin(pz*17)*3+Math.sin(px*7+pz*4));
  const blot=.5+.5*Math.sin(px*2.4+Math.sin(pz*2.1)*2.2)*Math.cos(pz*3.2+Math.sin(px*1.9));
  field[i]=.55*(blot-.5)+.22*capillary;
  field[i+1]=clamp(.17+.45*blot+.30*vein+.18*fibre+.26*capillary);
  field[i+2]=fibre;
 }
 return field;
}
export class WorldCorruption{
 constructor(parent,size){this.size=size;this.c=canvas(384);this.ctx=this.c.getContext("2d");this.texture=tex(this.c);this.mesh=flat(parent,new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:this.texture,transparent:true,depthWrite:false,toneMapped:false}),0,.066,0);this.mesh.renderOrder=1.5;this.mesh.raycast=()=>{};this.mesh.visible=false;this.level=0;this.target=0;this.last=-Infinity;this.styled=new WeakMap();this.image=this.ctx.createImageData(384,384);this.tint=new THREE.Color(0x45304f);this.field=makePaperStainField(384,size);}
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
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const i=y*n+x,a=i*4,j=i*3,px=(x+.5)/n*this.size-.5,pz=(y+.5)/n*this.size-.5;
 const offset=this.field[j],f=corruptionAt(px+offset,pz-offset*.6,this.level),density=this.field[j+1],fibre=this.field[j+2];
 // Thin dry brown-purple edges become dense dark ink, following fibres and seams.
 const wet=smooth((f*density-.08)/.55);
 d[a]=Math.round(67-40*wet+6*fibre);d[a+1]=Math.round(46-28*wet);d[a+2]=Math.round(61-25*wet);
 d[a+3]=Math.round(clamp(f*(.22+.66*density)) * 255);
 }
 this.ctx.putImageData(this.image,0,0);this.texture.needsUpdate=true;}
}
