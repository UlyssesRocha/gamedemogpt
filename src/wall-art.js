import * as THREE from "three";
import { WALL_DIRECTIONS, WALL_CORNERS, wallMask, wallCornerMask, wallOutline, wallStyle } from "./wall-layout.js?v=24";

// Paper fragments share textures; per-wall geometries/materials are disposed
// by AtlasScene when the maze changes. Textures remain cached for the session.
const textures=new Map();
const styles=[
  ["#ead2a3","#ae8e5a","map"],["#f1dfb7","#aa8556","writing"],
  ["#d9b785","#93744b","map"],["#e8d0a8","#a48660","writing"],
  ["#d1c7a0","#7e8864","map"],["#e5c9a0","#b18c62","writing"],
  ["#d4c1a1","#8e7558","writing"],["#d0b4a3","#9c665d","map"],
  ["#e8d8b2","#a98b61","map"],["#c6c8b3","#72838b","map"],
  ["#d7b98b","#8c744d","writing"],["#a5a9b0","#ad8d57","stars"]
];
function texture(index){
  if(textures.has(index))return textures.get(index);
  const [base,ink,kind]=styles[index],c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");
  g.fillStyle=base;g.fillRect(0,0,128,128);
  let seed=index+53;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<850;i++){g.fillStyle=i%2?"#fff8df22":"#72533112";g.fillRect(rnd()*128,rnd()*128,1+rnd()*4,1+rnd()*3);}
  g.strokeStyle=ink;g.fillStyle=ink;g.lineWidth=1.2;g.globalAlpha=.65;
  if(kind==="writing"){
    for(let y=15;y<122;y+=16){g.beginPath();g.moveTo(5,y);for(let x=5;x<120;x+=5)g.lineTo(x,y+(rnd()-.5)*7);g.stroke();}
  }else if(kind==="stars"){
    for(let i=0;i<16;i++){const x=rnd()*128,y=rnd()*128;g.fillRect(x,y,2.5,2.5);}
    g.beginPath();g.moveTo(8,22);g.lineTo(39,61);g.lineTo(71,40);g.lineTo(119,103);g.stroke();
  }else{
    for(let i=0;i<5;i++){const x=12+i*25,y=30+rnd()*65;g.beginPath();g.moveTo(x-14,y+11);g.lineTo(x,y-15);g.lineTo(x+14,y+11);g.lineTo(x-14,y+11);g.stroke();}
    g.beginPath();g.moveTo(0,95);g.bezierCurveTo(34,40,72,132,128,78);g.stroke();
  }
  g.globalAlpha=1;g.strokeStyle="#8e6b403d";g.strokeRect(1,1,126,126);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.offset.set(.5,.5);textures.set(index,t);return t;
}
function paperBody(outline,depth,mat,y){
  const shape=new THREE.Shape();outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false});geo.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(geo,mat);m.position.y=y;return m;
}
function mat(color,extra={}){return new THREE.MeshStandardMaterial({color,roughness:.94,...extra});}
// Every occupied cell participates in the same visible maze network. Tower
// foundations are much lower than walls so tower identity stays readable.
const WALL_HEIGHT=.36,FOUNDATION_HEIGHT=.11;
export function makeParchmentWall(occupied,x,z,wallCells=occupied,foundation=false){
  const g=new THREE.Group(),mask=wallMask(occupied,x,z),corners=wallCornerMask(occupied,x,z),style=wallStyle(x,z),outline=wallOutline(mask,.36,corners);
  if(foundation&&!mask&&!corners)return g;
  const height=foundation?FOUNDATION_HEIGHT:WALL_HEIGHT;
  const foot=foundation?.025:.045,cap=foundation?.015:.025;
  const tex=texture(style),paper=mat(0xffffff,{map:tex}),edge=mat(0xf0dbb4,{map:tex}),glue=mat(0xf1dbab);
  // Low laminated footing on a tower cell, full paper barricade on wall cells.
  g.add(paperBody(outline,foot,mat(0xa68a60),0));
  g.add(paperBody(outline,height-foot-cap,[paper,edge],foot));
  g.add(paperBody(outline,cap,mat(0xf2dfb8,{map:tex}),height-cap));
  // Pasted strips mark the shared edges of cardinal neighbours.
  WALL_DIRECTIONS.forEach(([dx,dz],i)=>{
    if(!(mask&(1<<i)))return;
    const patch=new THREE.Mesh(new THREE.BoxGeometry(dx?.09:.52,.013,dz?.09:.52),glue);
    patch.position.set(dx*.44,height+.009,dz*.44);g.add(patch);
  });
  // Each isolated diagonal pair gets one thin shared paper strap. Its tiny
  // cosmetic overhang is not a solid obstacle or a selection target.
  WALL_CORNERS.forEach(([dx,dz],i)=>{
    if(dx<0||!(corners&(1<<i)))return;
    const neighborHeight=wallCells.has((x+dx)+","+(z+dz))?WALL_HEIGHT:FOUNDATION_HEIGHT;
    // A pasted strap follows the step down to a tower foundation instead of
    // hovering above it. Only the positive-x owner draws the shared strap.
    const delta=new THREE.Vector3(dx*.30/Math.SQRT2,neighborHeight-height,dz*.30/Math.SQRT2);
    const seam=new THREE.Mesh(new THREE.BoxGeometry(delta.length(),.018,.13),mat(0xead5a4));
    seam.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),delta.normalize());
    seam.position.set(dx*.5,(height+neighborHeight)/2+.013,dz*.5);
    seam.raycast=()=>{};g.add(seam);
    const fold=new THREE.Mesh(new THREE.BoxGeometry(.8*Math.hypot(.30,neighborHeight-height),.007,.016),mat(0xa88657));
    fold.position.copy(seam.position);fold.position.y+=.012;fold.quaternion.copy(seam.quaternion);
    fold.raycast=()=>{};g.add(fold);
  });
  // Folded ridge and a small paper repair, within the logical tile footprint.
  const ridge=new THREE.Mesh(new THREE.BoxGeometry(.48,.017,.055),mat(0xd2b486));
  ridge.position.set(0,height+.009,0);ridge.rotation.y=style%2?Math.PI/2:0;g.add(ridge);
  if(style===7||style===11){
    const patch=new THREE.Mesh(new THREE.BoxGeometry(.20,.018,.23),mat(style===7?0xb98c78:0x9aa1a7));
    patch.position.set(.12,height+.014,-.10);patch.rotation.y=.12;g.add(patch);
  }
  g.userData.wallMask=mask;g.userData.wallCornerMask=corners;return g;
}
export function makeTowerFoundation(occupied,wallCells,x,z){
  const g=makeParchmentWall(occupied,x,z,wallCells,true);
  g.position.y=.05;
  return g;
}
