import * as THREE from "three";
import { INK_COLOR, INK_LAYERS } from "./heat-palette.js?v=30";
import { inkCells, INK_DIRECTIONS, edgeInkWidth } from "./ink-layout.js?v=30";
const PIXELS=96;
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function polygon(ctx,points){points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();}
function arm(ctx,dx,dz,width,variation,layer){
  const point=(u,v)=>[48+dx*u-dz*v,48+dz*u+dx*v],a=[],b=[];
  for(let j=0;j<=8;j++){
    const t=j/8,u=j===8?50:48*t,half=(.51*(1-t)+width*t)*48+layer;
    const rough=j===8?0:variation[j],offset=j===0||j===8?0:Math.sin(t*Math.PI)*variation[(j+4)%9]*.7;
    a.push(point(u,half+rough+offset));b.push(point(u,-half+rough*.7+offset));
  }
  polygon(ctx,[...b,...a.reverse()]);
}
function centre(ctx,radii,layer){
  polygon(ctx,radii.map((n,i)=>{const a=i/radii.length*Math.PI*2,r=25+layer+n;return [48+Math.cos(a)*r,48+Math.sin(a)*r];}));
}
function paintCell(ctx,{x,z,visits}){
  const rng=random((Math.imul(x+53,92837111)^Math.imul(z+101,689287499))>>>0);
  const variations=Array.from({length:4},()=>Array.from({length:9},()=> (rng()-.5)*5));
  const radii=Array.from({length:32},()=> (rng()-.5)*5);
  ctx.save();ctx.translate(x*PIXELS,z*PIXELS);ctx.beginPath();ctx.rect(0,0,PIXELS,PIXELS);ctx.clip();
  ctx.fillStyle=INK_COLOR;
  // A single visit is one compound brush mark; only separate visits accumulate.
  // At a junction, shared centres and arms darken, while unused arms stay pale.
  ctx.globalCompositeOperation="source-over";
  for(const mask of visits)for(const [layer,alpha] of INK_LAYERS){
    ctx.globalAlpha=alpha;ctx.beginPath();centre(ctx,radii,layer);
    INK_DIRECTIONS.forEach(([dx,dz],d)=>{if(mask&(1<<d))arm(ctx,dx,dz,edgeInkWidth(x,z,d),variations[d],layer);});
    ctx.fill();
  }
  // Dry-brush scratches and paper grain show through the pigment.
  ctx.globalCompositeOperation="destination-out";
  for(let i=0;i<150;i++){
    const px=rng()*96,py=rng()*96;ctx.globalAlpha=.08+rng()*.27;ctx.fillRect(px,py,.7+rng()*2.2,.5+rng()*1.5);
  }
  for(let i=0;i<11;i++){
    const px=20+rng()*56,py=20+rng()*56;ctx.globalAlpha=.11+rng()*.10;ctx.fillRect(px,py,1+rng()*8,.5+rng()*.8);
  }
  ctx.restore();
}
export function makeInkRoute(route,size){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=size*PIXELS;
  const ctx=canvas.getContext("2d");
  for(const cell of inkCells(route).values())paintCell(ctx,cell);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({
    map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false
  }));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=.074;mesh.renderOrder=2;
  mesh.userData.ownedTexture=texture;return mesh;
}
