import * as THREE from "three";

const STEP=.24, REACH=1.65, LIFE=1050, DEATH_INK_LIFE=6000;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function random(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function canvas(size){const c=document.createElement("canvas");c.width=c.height=size;return c;}
function stamp(seed,rush=false){
  const c=canvas(96),ctx=c.getContext("2d"),r=random(seed);
  ctx.translate(48,48);
  const gradient=ctx.createRadialGradient(0,0,4,0,0,41);
  if(rush){gradient.addColorStop(0,"rgba(139,8,36,.98)");gradient.addColorStop(.65,"rgba(228,38,48,.9)");gradient.addColorStop(1,"rgba(255,75,32,0)");}
  else {gradient.addColorStop(0,"rgba(21,17,33,.94)");gradient.addColorStop(.65,"rgba(31,24,48,.85)");gradient.addColorStop(1,"rgba(37,29,53,0)");}
  ctx.fillStyle=gradient;ctx.beginPath();
  for(let i=0;i<40;i++){const a=i*Math.PI/20,rad=31+8*r();const x=Math.cos(a)*rad,y=Math.sin(a)*rad;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();
  // Thick droplets and faint wet highlights within the ink puddle.
  for(let i=0;i<7;i++){const a=r()*Math.PI*2,dist=24+r()*18,rad=1.5+r()*3.5;ctx.beginPath();ctx.arc(Math.cos(a)*dist,Math.sin(a)*dist,rad,0,Math.PI*2);ctx.fillStyle="rgba(29,21,42,.64)";ctx.fill();}
  ctx.strokeStyle="rgba(151,141,171,.26)";ctx.lineWidth=1.6;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-19,-13);ctx.quadraticCurveTo(-8,-22,6,-19);ctx.stroke();
  return c;
}
function routePoint(route,p){
  const q=clamp(p,0,route.length-1),i=Math.min(route.length-2,Math.floor(q)),f=q-i,a=route[i],b=route[i+1];
  return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,angle:Math.atan2(b.z-a.z,b.x-a.x)};
}
// One transparent texture for all mobs: bounded memory, one draw call, no raycast or game logic.
export class MobInkTrails {
  constructor(size){
    this.size=size;this.canvas=canvas(1024);this.ctx=this.canvas.getContext("2d");
    this.texture=new THREE.CanvasTexture(this.canvas);this.texture.colorSpace=THREE.SRGBColorSpace;this.texture.generateMipmaps=false;this.texture.minFilter=THREE.LinearFilter;
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:this.texture,transparent:true,depthWrite:false,toneMapped:false}));
    this.mesh.rotation.x=-Math.PI/2;this.mesh.position.y=.087;this.mesh.renderOrder=3;this.mesh.raycast=()=>{};this.mesh.visible=false;
    this.rushStamps=Array.from({length:6},(_,i)=>stamp(830+i*197,true));
    this.stamps=Array.from({length:6},(_,i)=>stamp(830+i*197));this.tracks=new Map();this.residuals=[];this.last=-Infinity;this.wave=null;
  }
  clear(){this.tracks.clear();this.residuals=[];this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);this.texture.needsUpdate=true;this.mesh.visible=false;this.wave=null;this.last=-Infinity;}
  depositDeath(e,now,style){
    if(this.residuals.length>=96)this.residuals.shift();
    const size=1+((e.tier??1)-1)*.12;
    this.residuals.push({x:e.x,z:e.z,seed:e.id,born:now,scale:(e.boss?1.5:style==="spectral"?.65:style==="burning"?.75:1.05)*size});
  }
  draw(p,scale,alpha,seed,aspect=.75){
    if(alpha<=.01)return;
    const ctx=this.ctx,px=this.canvas.width/this.size;
    ctx.save();ctx.translate((p.x+.5)*px,(p.z+.5)*px);ctx.rotate(p.angle??0);ctx.globalAlpha=alpha;
    const w=scale*px,h=w*aspect;ctx.drawImage((this.rushing?this.rushStamps:this.stamps)[((seed%6)+6)%6],-w/2,-h/2,w,h);ctx.restore();
  }
  update(game,now,reduced=false){
    if(!game)return;
    if(this.wave!==game.wave){if(!game.race)this.tracks.clear();this.wave=game.wave;this.last=-Infinity;}
    if(now-this.last<(reduced?80:33))return;this.last=now;
    this.rushing=game.rushSpeed===1.5;
    const active=new Set();
    if(game.phase==="combat"||game.race)for(const e of game.enemies){
      const route=game.activeRoutes?.get(e.wave)??game.route??[];if(route.length<2)continue;
      active.add(e.id);
      let track=this.tracks.get(e.id);
      if(!track){track={next:e.progress,progress:e.progress,points:[],scale:(e.boss?.95:["wisp","moth","mirror","revenant"].includes(e.variant)?.49:["serpent","burrower"].includes(e.variant)?.84:["wax","bloom"].includes(e.variant)?.88:.68)*(1+((e.tier??1)-1)*.12),variant:e.variant};this.tracks.set(e.id,track);}
      // Sample the actual route in distance units, not the straight chord between frames.
      track.next=Math.max(track.next,e.progress-REACH);
      while(track.next<=e.progress+1e-6){const p=track.next;track.points.push({...routePoint(route,p),p,time:now,seed:e.id+Math.round(p/STEP)});track.next+=STEP;}
      track.progress=e.progress;track.current={...routePoint(route,e.progress),x:e.x,z:e.z};
    }
    this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
    for(const [id,tr] of this.tracks){
      const live=active.has(id);
      tr.points=tr.points.filter(p=>now-p.time<LIFE&&tr.progress-p.p<=REACH);
      for(const p of tr.points){
        const age=clamp((now-p.time)/LIFE,0,1),distance=clamp((tr.progress-p.p)/REACH,0,1);
        const alpha=.67*(1-age)**1.5*(1-distance*.75);
        this.draw(p,tr.scale*(.78+age*.22),alpha,p.seed,["serpent","burrower"].includes(tr.variant)?.45:.75);
      }
      if(live&&tr.current){const pulse=reduced?0:Math.sin(now*.009+id)*.045;this.draw(tr.current,tr.scale*(1+pulse),.82,id,["serpent","burrower"].includes(tr.variant)?.45:.75);}
      if(!live&&!tr.points.length)this.tracks.delete(id);
    }
    this.residuals=this.residuals.filter(p=>now-p.born<DEATH_INK_LIFE);
    for(const p of this.residuals){const age=clamp((now-p.born)/DEATH_INK_LIFE,0,1),spread=clamp(age*7,0,1);this.draw(p,p.scale*(.7+.55*spread)*(1-.28*age*age),.85*(1-age)**1.7,p.seed,.84);}
    const was=this.mesh.visible;this.mesh.visible=this.tracks.size>0||this.residuals.length>0;
    if(was||this.mesh.visible)this.texture.needsUpdate=true;
  }
}
