import * as THREE from "three";
import { reflections } from "./atelier.js";
import { WALL_DIRECTIONS, WALL_CORNERS, wallMask, wallCornerMask, bindingOutline, wallStyle } from "./wall-layout.js?v=folio1";

const WALL_HEIGHT=.36,FOUNDATION_HEIGHT=.11;
const brass=0xd39c4c,light=0xffda85,bronze=0x845433;
// A small outer edge at an isolated diagonal is exposed, even though it
// lies on the grid boundary. Only suppress the long shared cardinal span.
const sharedEdge=(a,b)=>a.some((v,i)=>Math.abs(v)===.5&&b[i]===v)&&
  Math.hypot(a[0]-b[0],a.at(-1)-b.at(-1))>.35;
// One repeating illustration, with both ends of the stem at the same height.
let parchment;
function manuscript(){
  if(parchment)return parchment;
  const c=document.createElement("canvas");c.width=512;c.height=128;
  const ctx=c.getContext("2d");
  const wash=ctx.createLinearGradient(0,0,0,128);
  wash.addColorStop(0,"#fff3d2");wash.addColorStop(.7,"#ffdfac");wash.addColorStop(1,"#d39966");
  ctx.fillStyle=wash;ctx.fillRect(0,0,512,128);
  let seed=23;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<6000;i++){
    ctx.fillStyle=i%2?"#a5653620":"#fffae234";
    ctx.fillRect(rnd()*512,rnd()*128,rnd()*4,1);
  }
  const y=x=>64+23*Math.sin(x*Math.PI/256);
  ctx.beginPath();ctx.moveTo(0,y(0));
  for(let x=1;x<=512;x++)ctx.lineTo(x,y(x));
  ctx.strokeStyle="#85452c";ctx.lineWidth=3;ctx.stroke();
  for(let j=0;j<12;j++){
    const x=j*42+19;
    ctx.save();ctx.translate(x,y(x));ctx.rotate(j%2?.73:-.68);
    ctx.fillStyle=j%3?"#934229":"#b32024";
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(8,-14,36,0);
    ctx.quadraticCurveTo(12,11,0,0);ctx.fill();
    ctx.fillStyle="#ffd16c";ctx.fillRect(1,-1,19,1.6);ctx.restore();
  }
  ctx.fillStyle="white";ctx.fillRect(0,0,15,12);
  parchment=new THREE.CanvasTexture(c);parchment.colorSpace=THREE.SRGBColorSpace;
  parchment.anisotropy=4;return parchment;
}

const crimson=0xb72426,oxblood=0x761722,honey=0xffbe59,cream=0xffe3a4;
const tau=2*Math.PI;
function block(paper,wax,mask,corners,low,links,style){
  const h=low?FOUNDATION_HEIGHT:WALL_HEIGHT;
  const layers=low?[[0,.31],[.034,.364,oxblood],[.069,.35,crimson],[.087,.344,brass],[h,.32,bronze]]:
    [[0,.30],[.021,.353,oxblood],[.053,.364,crimson],[.084,.344,0xe04d32],
     [.095,.316,oxblood],[.108,.327,brass],[.124,.321,light],[.14,.311,bronze],
     [h-.014,.311,0xffffff],[h,.309,cream]];
  let last;
  for(const [y,r,c] of layers){
    const row=bindingOutline(mask,r,corners).map(([x,z])=>[x,y,z]);
    if(last)row.forEach((a,i)=>{
      const j=(i+1)%row.length,b=row[j];
      if(sharedEdge(a,b)){
        const bit=a[2]===b[2]?(a[2]<0?1:4):(a[0]>0?2:8);
        if(low||(links&bit)||y<FOUNDATION_HEIGHT)return;
      }
      const side=[last[i],a,b,last[j]];
      if(c===0xffffff)paper.face(side,c,Math.hypot(a[0]-b[0],a[2]-b[2])>.39);
      else wax.face(side,c);
    });
    last=row;
  }
  const contour=last.map(([x,,z])=>new THREE.Vector2(x,z));
  for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(contour,[]))
    paper.face([last[c],last[b],last[a]],low?0x7c3323:0xe5ac70);
  if(low)return;
  // Fold a pleated ridge between the edges. Every fold has a valley,
  // a raised tip and two different slopes that catch the key light.
  const alongX=!!(mask&10)&&(!(mask&5)||!!(style%2));
  const pt=(u,y,v)=>alongX?[u,y,v]:[-v,y,u];
  const start=mask&(alongX?8:1)?-.5:-.307,end=mask&(alongX?2:4)?.5:.307;
  const n=end-start>.9?3:2;
  for(let i=0;i<n;i++){
    const u=start+(end-start)*i/n,v=start+(end-start)*(i+1)/n;
    const tip=pt((u+v)/2,h+.115+.03*((style+i)%3),i%2?.058:-.058);
    for(const side of [-1,1]){
      const a=pt(u,h,side*.307),b=pt(v,h,side*.307);
      const fold=pt((u+v)*.5,h+.068,side*.218);
      paper.face([a,b,fold],0xffefcb);
      paper.face([a,fold,tip],0xffdda1);
      paper.face([b,tip,fold],0xffefd2);
      paper.face([a,tip,pt(u,h+.009,0)],0xe2aa74);
      paper.face([b,pt(v,h+.009,0),tip],0xf0c994);
    }
  }
}

// Emit the curved wax, jewellery and fine stitching into the same draw
// buffer. Local coordinates use u across the facade and v out towards the lane.
function ornament(mesh,mask,style,x,z){
  const open=WALL_DIRECTIONS.filter((_,i)=>!(mask&(1<<i)));
  const [dx,dz]=open.find(([,z])=>z>0)??open.find(([x])=>x>0)??open[0]??[0,1];
  const pt=([u,y,v])=>[u*dz+v*dx,y,v*dz-u*dx];
  const face=(points,c)=>mesh.face(points.map(pt),c);
  function turned(u,v,profile,n=12){
    let before;
    for(const [y,r,c] of profile){
      const row=Array.from({length:n},(_,i)=>[u+r*Math.cos(i*tau/n),y,v+r*Math.sin(i*tau/n)]);
      if(before)row.forEach((a,i)=>{
        const j=(i+1)%n;
        face([before[i],a,row[j],before[j]],c);
      });
      before=row;
    }
  }
  function bead(u,y,v,r,c,height=r,n=8){
    turned(u,v,[-1,-.74,0,.74,1].map(t=>[y+t*height,r*Math.sqrt(1-t*t),c]),n);
  }
  function strand(a,b,r,c){
    const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
    const s=new THREE.Vector3(Math.abs(dir.x)<.8?1:0,0,Math.abs(dir.x)<.8?0:1).cross(dir).normalize();
    const t=dir.clone().cross(s);
    const ring=p=>Array.from({length:6},(_,i)=>new THREE.Vector3(...p)
      .addScaledVector(s,r*Math.cos(i*tau/6)).addScaledVector(t,r*Math.sin(i*tau/6)).toArray());
    const one=ring(a),two=ring(b);
    one.forEach((v,i)=>face([v,one[(i+1)%6],two[(i+1)%6],two[i]],c));
  }
  function seal(v){
    for(const side of [-1,1]){
      face([[0,.33,v],[side*.09,.31,v],[side*.148,.053,v+.066],[side*.092,.097,v+.063],[side*.043,.052,v+.064]],crimson);
    }
    const polar=(i,n,r,d)=>[Math.sin(i*tau/n)*r,.335+Math.cos(i*tau/n)*r,v+d];
    for(let i=0;i<24;i++){
      face([polar(i,24,.153,0),polar(i+1,24,.153,0),polar(i+1,24,.133,.039),polar(i,24,.133,.039)],crimson);
      face([polar(i,24,.133,.039),polar(i+1,24,.133,.039),[0,.335,v+.033]],oxblood);
      if(i%2===0)face([polar(i,24,.11,.043),polar(i+1,24,.047,.046),polar(i-1,24,.047,.046)],light);
    }
    bead(0,.335,v+.046,.05,brass);
  }
  const straight=mask===5||mask===10;
  const candle=(!mask||open.length===3||(!straight&&open.length===2&&style%3!==0));
  if(candle){
    turned(0,.065,[[.01,.28],[.08,.305,oxblood],[.15,.253,crimson],[.53,.216,crimson],
      [.57,.214,0xe65830],[.581,.219,honey],[.621,.202,cream],[.637,.157,cream],[.607,.001,honey]],18);
    for(let i=0;i<9;i++){
      const a=i*tau/9,r=.205;
      const length=.05+.021*((i+style)%5);
      bead(Math.cos(a)*r,.604-length*.76,.065+Math.sin(a)*r,.036,honey,length);
    }
    seal(.313);
    strand([0,.61,.065],[0,.69,.065],.015,0x4c2822);
    turned(0,.065,[[.657,.005],[.704,.057,0xff941b],[.757,.049,0xffe05c],[.86,.001,0xffed8b]],10);
    bead(0,.699,.102,.029,0xffffbf,.047);
    if(style%2===0){
      // A pair of split quill vanes behind the seal.
      for(let j=0;j<2;j++){
        const spine=t=>[.089+t*(.211+j*.093),.324+t*(.282-j*.104),.329];
        for(let k=0;k<7;k++){
          const a=spine(k/7),b=spine((k+1)/7),w=.051*Math.sin((k+.5)*Math.PI/7);
          for(const s of [-1,1])face([a,b,[b[0]-s*w,b[1]+s*w,.325],[a[0]-s*w,a[1]+s*w+.009,.325]],s>0?0x9960bd:0x653891);
        }
        strand(spine(0),spine(1),.006,light);
      }
    }else{
      for(let j=0;j<5;j++)bead(-.19+j*.092,.056,.297,.079,0x3d3033,.043,6);
      strand([-.105,.08,.363],[-.04,.047,.38],.01,0xff7018);
    }
    return true;
  }
  if(!open.length)return;
  // A bead of wax bridges the ridge to the illustrated paper face.
  const u=style%2?.146:-.146;
  strand([u,.39,.311],[u,.48,.18],.042,crimson);
  bead(u,.351,.312,.035,crimson,.095);
  if(!straight){
    turned(0,.335,[[.12,.001],[.134,.114,brass],[.156,.106,light],[.16,.001,brass],
      [.18,.073,0xffc042],[.30,.009,0xffe3a2],[.415,.071,0xffcb5a],[.43,.113,brass],[.456,.108,light],[.465,.001,brass]]);
    for(const s of [-1,1])strand([s*.09,.146,.37],[s*.09,.44,.37],.013,brass);
  }else if((x+z)%3===0){
    const green=0x64ae3a;
    bead(0,.259,.351,.089,green,.094);
    turned(0,.351,[[.32,.035],[.376,.033,0xa6ed71],[.38,.044,brass],[.41,.04,light],[.412,.001,bronze]]);
    for(let i=0;i<4;i++){
      const x=.064*i-.04,y=.412+.073*Math.sin(i);
      bead(x,y,.306,.036,green,.058);
      if(i)strand([x-.064,.412+.073*Math.sin(i-1),.306],[x,y,.306],.011,0x48632a);
    }
  }else if((x+z)%3===1){
    for(const s of [-1,1]){
      strand([-.49,.113,.325*s],[.49,.113,.325*s],.025,0x37c8e3);
      bead(0,.086,.353*s,.035,0x78ecff,.061);
    }
  }else{
    for(const s of [-1,1])for(const y of [.196,.296]){
      strand([-.065,y,.325*s],[.065,y+.074,.325*s],.013,0x137675);
      strand([.065,y,.33*s],[-.065,y+.074,.33*s],.013,0x1fa6a1);
    }
  }
}

// Bake the individual layers and the hardware into two indexed surfaces.
// Keep the materials per tile so ink corruption can tint each one separately.
function surface(){
  const positions=[],colors=[],uv=[],indices=[],color=new THREE.Color();
  function face(vertices,tint,project=false){
    const start=positions.length/3;
    color.setHex(tint);
    for(const [i,[x,y,z]] of vertices.entries()){
      positions.push(x,y,z);colors.push(color.r,color.g,color.b);
      if(project)uv.push(i<2?0:1,i===1||i===2?1:0);else uv.push(.012,.96);
    }
    for(let i=1;i<vertices.length-1;i++)indices.push(start,start+i,start+i+1);
  }
  function finish(group,options){
    if(!positions.length)return;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({vertexColors:true,...options});
    group.add(new THREE.Mesh(geo,material));
  }
  return {face,finish};
}

function cornerStraps(g,x,z,wallCells,corners,h){
  const clasps=surface();
  WALL_CORNERS.forEach(([dx,dz],i)=>{
    if(dx<0||!(corners&(1<<i)))return;
    const other=wallCells.has((x+dx)+","+(z+dz))?WALL_HEIGHT:FOUNDATION_HEIGHT;
    // Carry the clasp horizontally to the step before it descends. The
    // strap remains cosmetic, including the small overhang across the seam.
    const pt=(u,v)=>{
      const q=h===other?0:THREE.MathUtils.clamp((h>other?u-.031:u+.099)/.068,0,1);
      return [.5+u-dz*v,h+(other-h)*q+.014,dz*(.5+u)+v];
    };
    const cuts=h===other?[-.14,.14]:h>other?[-.14,.031,.099,.14]:[-.14,-.099,-.031,.14];
    for(const [a,b,c] of [[-.043,-.03,light],[-.03,.03,bronze],[.03,.043,light]])
      for(let j=1;j<cuts.length;j++){
        const u=cuts[j-1],v=cuts[j];
        clasps.face([pt(u,a),pt(u,b),pt(v,b),pt(v,a)],c);
      }
  });
  const n=g.children.length;
  clasps.finish(g,{metalness:.55,roughness:.31,side:THREE.DoubleSide,envMap:reflections()});
  if(g.children.length>n)g.children[n].raycast=()=>{};
}

// A single shared clock drives just the vertices above the wick. No per-tile
// lights, extra draw calls or per-frame geometry uploads.
const flameTime={value:0};
export function animateWallFlames(time,reduced){
  flameTime.value=reduced?0:time*.001;
}
function candleShader(shader){
  shader.uniforms.flameTime=flameTime;
  shader.vertexShader="uniform float flameTime; varying float flame;\n"+shader.vertexShader.replace(
    "#include <begin_vertex>",`#include <begin_vertex>
    flame=step(.655,position.y);
    float seed=dot(modelMatrix[3].xz,vec2(2.7,5.1));
    float sway=sin(flameTime*6.0+seed)+.45*sin(flameTime*13.0+seed);
    float tip=smoothstep(.68,.86,position.y);
    transformed.x+=.022*tip*sway;
    transformed.y+=.014*tip*sin(flameTime*9.0+seed);`);
  shader.fragmentShader="varying float flame;\n"+shader.fragmentShader.replace(
    "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    totalEmissiveRadiance+=flame*vec3(1.0,.47,.04);`);
}

export function makeParchmentWall(occupied,x,z,wallCells=occupied,foundation=false){
  const g=new THREE.Group(),mask=wallMask(occupied,x,z),corners=wallCornerMask(occupied,x,z);
  if(foundation&&!mask&&!corners)return g;
  const paper=surface(),metal=surface(),style=wallStyle(x,z);
  block(paper,metal,mask,corners,foundation,wallMask(wallCells,x,z),style);
  const candle=!foundation&&ornament(metal,mask,style,x,z);
  paper.finish(g,{roughness:.72,side:THREE.DoubleSide,map:foundation?null:manuscript()});
  metal.finish(g,{roughness:.35,metalness:.17,envMap:reflections(),envMapIntensity:.45,side:THREE.DoubleSide});
  if(candle)g.children.at(-1).material.onBeforeCompile=candleShader;
  if(corners)cornerStraps(g,x,z,wallCells,corners,foundation?FOUNDATION_HEIGHT:WALL_HEIGHT);
  g.userData.wallMask=mask;g.userData.wallCornerMask=corners;
  return g;
}
export function makeTowerFoundation(occupied,wallCells,x,z){
  const g=makeParchmentWall(occupied,x,z,wallCells,true);
  g.position.y=.05;
  return g;
}
