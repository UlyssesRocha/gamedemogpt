import * as THREE from "three";
import { INK_COLOR, INK_LAYERS } from "./heat-palette.js?v=30";
import { orderedInkVisits, brushSamples } from "./ink-layout.js?v=32";
const PIXELS=96;
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function polygon(ctx,points){points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();}
function ellipse(ctx,x,y,rx,ry,angle){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
}
function brush(ctx,samples,rough,layer){
  const left=[],right=[];
  samples.forEach((p,i)=>{
    const w=p.half+layer*.55,edge=i===0||i===samples.length-1?0:rough[i];
    left.push([p.x-p.ty*(w+edge),p.y+p.tx*(w+edge)]);
    right.push([p.x+p.ty*(w-edge*.7),p.y-p.tx*(w-edge*.7)]);
  });
  ctx.beginPath();polygon(ctx,[...left,...right.reverse()]);ctx.fill();
}
function paintVisit(ctx,visit){
  const {x,z,entry,exit}=visit;
  // Stable seeded details: a route preview never makes existing pigment flicker.
  const rng=random((Math.imul(x+53,92837111)^Math.imul(z+101,689287499)^Math.imul((entry+2)*7+exit+2,83492791))>>>0);
  const samples=brushSamples(visit);
  ctx.save();ctx.translate(x*PIXELS,z*PIXELS);ctx.beginPath();ctx.rect(0,0,PIXELS,PIXELS);ctx.clip();
  ctx.fillStyle=INK_COLOR;
  if(!samples.length){ctx.globalAlpha=.22;ellipse(ctx,48,48,5,4,0);ctx.restore();return;}
  const rough=samples.map(()=> (rng()-.5)*3.3);
  // Continuous calligraphy: one transparent mark per traversal, not per frame.
  for(const [layer,alpha] of INK_LAYERS){ctx.globalAlpha=alpha;brush(ctx,samples,rough,layer);}
  // Narrow secondary bristle marks and elongated droplets follow the local tangent.
  for(let i=0;i<8;i++){
    const p=samples[3+Math.floor(rng()*19)],side=rng()<.5?-1:1;
    const offset=side*(p.half+1+rng()*4);
    ctx.globalAlpha=.045+rng()*.085;
    ellipse(ctx,p.x-p.ty*offset,p.y+p.tx*offset,2+rng()*5,.35+rng()*1.1,Math.atan2(p.ty,p.tx));
  }
  for(let i=0;i<17;i++){
    const p=samples[2+Math.floor(rng()*21)],side=rng()<.5?-1:1;
    const offset=side*(p.half+3+rng()*15),r=.65+rng()*2.2;
    ctx.globalAlpha=.09+rng()*.17;
    ellipse(ctx,p.x-p.ty*offset,p.y+p.tx*offset,r*(1.3+rng()),r*.65,Math.atan2(p.ty,p.tx)+(rng()-.5)*.55);
  }
  // Wet deposits gather on turns, reversals and route endpoints, with occasional straight-run blots.
  const bend=entry<0||exit<0||((entry+2)%4!==exit);
  if(bend||rng()<.28){
    const p=samples[entry<0?3:exit<0||entry===exit?21:12];
    ctx.globalAlpha=bend?.17:.09;
    ellipse(ctx,p.x,p.y,bend?9:6,bend?6:3,Math.atan2(p.ty,p.tx));
    for(let i=0;i<(bend?5:2);i++){
      const a=rng()*Math.PI*2,r=12+rng()*9;
      ctx.globalAlpha=.13+rng()*.13;
      ellipse(ctx,p.x+Math.cos(a)*r,p.y+Math.sin(a)*r,1+rng()*2.4,.7+rng()*1.2,a);
    }
  }
  ctx.restore();
}
// Cut subtle paper-grain and fine directional dry-brush scratches after compositing.
function grain(ctx,visit){
  const {x,z,entry,exit}=visit,samples=brushSamples(visit);
  if(!samples.length)return;
  const rng=random((Math.imul(x+17,73856093)^Math.imul(z+31,19349663)^Math.imul((entry+2)*7+exit+2,83492791))>>>0);
  ctx.save();ctx.translate(x*PIXELS,z*PIXELS);ctx.beginPath();ctx.rect(0,0,PIXELS,PIXELS);ctx.clip();
  ctx.globalCompositeOperation="destination-out";ctx.fillStyle=INK_COLOR;
  for(let i=0;i<12;i++){
    const p=samples[3+Math.floor(rng()*19)],offset=(rng()-.5)*p.half*1.6;
    ctx.globalAlpha=.07+rng()*.10;
    ellipse(ctx,p.x-p.ty*offset,p.y+p.tx*offset,2+rng()*5,.25+rng()*.6,Math.atan2(p.ty,p.tx));
  }
  ctx.restore();
}
export function makeInkRoute(route,size){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=size*PIXELS;
  const ctx=canvas.getContext("2d"),visits=orderedInkVisits(route);
  for(const visit of visits)paintVisit(ctx,visit);
  // One grain pass per direction per cell, so repeated ink still darkens.
  const seen=new Set();
  for(const visit of visits){
    const key=[visit.x,visit.z,visit.entry,visit.exit].join(",");
    if(!seen.has(key)){seen.add(key);grain(ctx,visit);}
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({
    map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false
  }));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=.074;mesh.renderOrder=2;
  mesh.userData.ownedTexture=texture;return mesh;
}
