import * as THREE from "three";
import { reflections } from "./atelier.js";
import { WALL_DIRECTIONS, WALL_CORNERS, wallMask, wallCornerMask, bindingOutline, wallStyle } from "./wall-layout.js?v=folio1";

const WALL_HEIGHT=.36,FOUNDATION_HEIGHT=.11;
const brass=0xd39c4c,light=0xffda85,bronze=0x845433,ink=0x122338;
// A small outer edge at an isolated diagonal is exposed, even though it
// lies on the grid boundary. Only suppress the long shared cardinal span.
const sharedEdge=(a,b)=>a.some((v,i)=>Math.abs(v)===.5&&b[i]===v)&&
  Math.hypot(a[0]-b[0],a.at(-1)-b.at(-1))>.35;
const stampCache=new Map();

// A continuous foil impression follows the outline of the joined covers.
// A given neighbour mask shares one texture across all four boards.
function coverStamp(mask){
  if(stampCache.has(mask))return stampCache.get(mask);
  const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
  const ctx=canvas.getContext("2d");
  const bg=ctx.createRadialGradient(128,120,22,128,128,172);
  bg.addColorStop(0,"#23606b");bg.addColorStop(.65,"#14394a");bg.addColorStop(1,"#0e2435");
  ctx.fillStyle=bg;ctx.fillRect(0,0,256,256);
  let seed=47;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  // Irregular clusters of tiny light and dark marks give the hide a grain.
  for(let i=0;i<9500;i++){
    const x=rand()*256,y=rand()*256;
    ctx.fillStyle="#06182755";ctx.fillRect(x,y,2,1.4);
    ctx.fillStyle="#c5e9da18";ctx.fillRect(x+.5,y+1,2,1);
  }
  ctx.translate(128,128);ctx.scale(256,256);
  ctx.lineJoin="round";ctx.lineCap="round";
  const foil="#efc677",shadow="#091a29";
  function stroke(color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function line(x,z,u,v){ctx.moveTo(x,z);ctx.lineTo(u,v);}
  function arc(r){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);}
  for(const [r,width] of [[.298,.013],[.267,.005]]){
    const outline=bindingOutline(mask,r);
    ctx.beginPath();
    outline.forEach((a,i)=>{
      const b=outline[(i+1)%outline.length];
      if(!sharedEdge(a,b))line(...a,...b);
    });
    stroke(shadow,width+.014);stroke(foil,width);
  }
  if(mask===5||mask===10){
    // The slender line of gilding follows the spine. Keep the elaborate
    // compass rose for junctions where the player has a change of direction.
    ctx.save();
    if(mask===10)ctx.rotate(Math.PI/2);
    ctx.beginPath();line(0,-.5,0,.5);
    stroke(shadow,.032);stroke("#cf9450",.009);
    for(const side of [-1,1]){
      ctx.beginPath();ctx.moveTo(0,-.32);
      ctx.bezierCurveTo(side*.026,-.15,side*.16,-.13,side*.16,0);
      ctx.bezierCurveTo(side*.16,.13,side*.026,.15,0,.32);
      stroke("#e1b463",.009);
      for(const dir of [-1,1]){
        ctx.save();ctx.scale(side,dir);
        ctx.beginPath();ctx.moveTo(.018,.096);ctx.quadraticCurveTo(.087,.127,.066,.186);
        ctx.quadraticCurveTo(.018,.166,.018,.096);
        ctx.fillStyle="#b88a53";ctx.fill();ctx.restore();
      }
    }
    ctx.restore();
  }else{
    for(let i=0;i<4;i++){
      ctx.save();ctx.rotate(i*Math.PI/2);
      const linked=mask&(1<<i);
      ctx.beginPath();
      if(linked){
        line(0,-.114,0,-.5);
        for(const side of [-1,1]){
          ctx.moveTo(side*.058,-.095);
          ctx.bezierCurveTo(side*.03,-.21,side*.146,-.254,side*.081,-.39);
          ctx.quadraticCurveTo(side*.056,-.435,side*.057,-.5);
        }
      }else{
        ctx.moveTo(-.213,-.221);
        ctx.quadraticCurveTo(0,-.088,.213,-.221);
        line(0,-.239,0,-.168);
      }
      stroke(shadow,.016);stroke("#dbab57",.007);
      for(const side of [-1,1]){
        ctx.save();ctx.translate(side*.122,-.19);ctx.rotate(-side*.74);
        ctx.beginPath();ctx.ellipse(0,0,.011,.044,0,0,Math.PI*2);
        ctx.fillStyle=foil;ctx.fill();ctx.restore();
      }
      ctx.restore();
    }
    arc(.13);stroke(shadow,.025);stroke(foil,.009);
    arc(.103);stroke("#8abbb0",.006);
    for(let i=0;i<16;i++){
      ctx.rotate(Math.PI/8);ctx.fillStyle=foil;ctx.fillRect(-.004,-.143,.008,i%2?.009:.021);
    }
  }
  // Reserved white texel area for the vertex-coloured page block.
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#fff";ctx.fillRect(3,3,12,12);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  stampCache.set(mask,map);return map;
}

// Bake the individual layers and the hardware into two indexed surfaces.
// Keep the materials per tile so ink corruption can tint each one separately.
function surface(){
  const positions=[],colors=[],uv=[],indices=[],color=new THREE.Color();
  function face(vertices,tint,project=false){
    const start=positions.length/3;
    color.setHex(tint);
    for(const [x,y,z] of vertices){
      positions.push(x,y,z);colors.push(color.r,color.g,color.b);
      if(project)uv.push(x+.5,.5-z);else uv.push(.035,.965);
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

function bindPages(paper,metal,mask,corners,style,low,wallLinks){
  const h=low?FOUNDATION_HEIGHT:WALL_HEIGHT;
  const pages=[0xeac792,0xf2d6a8,0xdab47d,0xeacfa0];
  const layers=low?[
    [0,.314],[.012,.36,bronze],[.036,.36,ink],[.044,.348,brass,true],
    [.076,.336,0xe7c689],[.083,.36,bronze],[.101,.36,ink],[h,.348,brass,true]
  ]:[
    [0,.32],[.016,.36,bronze],[.048,.36,ink],[.056,.355,brass,true],
    [.066,.325,0x47342f],[.081,.325,0xa97a52],
    [.127,.327,pages[style%4]],[.132,.322,0x9b6a39],
    [.183,.327,0xf4d5a3],[.188,.32,0xb98549],
    [.201,.331,0xbe8545,true],[.207,.323,0x664732],
    [.251,.327,pages[(style+1)%4]],[.256,.323,0xb88a59],
    [.286,.325,0xe3bd83],[.296,.33,0x725034],
    [.301,.357,0x422c22],[.312,.362,brass,true],[.341,.362,0x102237],
    [.355,.352,0x39707c],[h,.341,light,true]
  ];
  let last;
  for(const [y,r,c,gilt] of layers){
    const row=bindingOutline(mask,r,corners).map(([x,z])=>[x,y,z]);
    if(last)row.forEach((a,i)=>{
      const j=(i+1)%row.length,b=row[j];
      // Hide internal faces against equal-height neighbours.
      if(sharedEdge(a,b)&&sharedEdge(last[i],last[j])){
        const bit=a[2]===b[2]?(a[2]<0?1:4):(a[0]>0?2:8);
        if(low||wallLinks&bit||y<FOUNDATION_HEIGHT)return;
      }
      (gilt?metal:paper).face([last[i],a,b,last[j]],c);
    });
    last=row;
  }
  const contour=last.map(([x,,z])=>new THREE.Vector2(x,z));
  for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(contour,[]))
    paper.face([last[c],last[b],last[a]],low?0x172937:0xffffff,!low);
}

// Radial coordinates make the same moulding work on all four edges.
function furniture(metal,mask,corners,style,low){
  const h=low?FOUNDATION_HEIGHT:WALL_HEIGHT;
  WALL_DIRECTIONS.forEach(([dx,dz],i)=>{
    const linked=mask&(1<<i);
    const pt=(x,y,z)=>[dx*z-dz*x,y,dz*z+dx*x];
    if(linked){
      // A short arched strap sits on each side of the seam.
      const bands=[[.398,h+.002],[.416,h+.019],[.429,h+.019],[.438,h+.011],
        [.467,h+.011],[.477,h+.019],[.486,h+.019],[.497,h+.001]];
      for(let k=1;k<bands.length;k++){
        const [a,y]=bands[k-1],[b,v]=bands[k];
        metal.face([pt(-.314,y,a),pt(-.314,v,b),pt(.314,v,b),pt(.314,y,a)],
          [0,bronze,light,brass,0x683e32,light,brass,bronze][k]);
      }
    }
    if(low)return;
    const prev=mask&(1<<((i+3)%4));
    if(!linked&&!prev&&!(corners&(1<<i))){
      // Folded metal protectors on exposed leather corners.
      const corner=[[-.345,.196],[-.345,.289],[-.289,.345],[-.196,.345],[-.213,.213]];
      const top=corner.map(([x,z])=>pt(x,h+.012,z));
      const center=pt(-.275,h+.035,.275);
      top.forEach((a,k)=>metal.face([a,top[(k+1)%top.length],center],k%2?brass:light));
      for(let k=0;k<3;k++){
        const j=k+1;
        metal.face([pt(corner[k][0],.291,corner[k][1]),pt(corner[j][0],.291,corner[j][1]),top[j],top[k]],brass);
      }
    }
  });
  if(low)return;
  // A small star on straight runs, a compass clasp at bends and termini.
  const through=mask===5||mask===10;
  const radius=through?.079:mask?.15:.191;
  const dial=[];
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,r=radius*(i%2?.31:i%4?.64:1);
    dial.push([r*Math.sin(a),h+.006,r*Math.cos(a)]);
  }
  dial.forEach((p,i)=>metal.face([p,dial[(i+1)%16],[0,h+.043,0]],i%2?brass:light));
  if(!through){
    const gem=[0x56d4c6,0x469dbe,0x599fc2,0x359f95][style%4];
    const seat=[[-.045,h+.033,0],[0,h+.033,.045],[.045,h+.033,0],[0,h+.033,-.045]];
    seat.forEach((p,i)=>metal.face([p,seat[(i+1)%4],[0,h+.071,0]],i%2?gem:0x81ecdf));
  }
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

export function makeParchmentWall(occupied,x,z,wallCells=occupied,foundation=false){
  const g=new THREE.Group(),mask=wallMask(occupied,x,z),corners=wallCornerMask(occupied,x,z);
  if(foundation&&!mask&&!corners)return g;
  const paper=surface(),metal=surface(),style=wallStyle(x,z);
  bindPages(paper,metal,mask,corners,style,foundation,wallMask(wallCells,x,z));
  furniture(metal,mask,corners,style,foundation);
  paper.finish(g,{roughness:.72,map:foundation?null:coverStamp(mask)});
  metal.finish(g,{roughness:.36,metalness:.63,envMap:reflections(),envMapIntensity:.72,side:THREE.DoubleSide});
  if(corners)cornerStraps(g,x,z,wallCells,corners,foundation?FOUNDATION_HEIGHT:WALL_HEIGHT);
  g.userData.wallMask=mask;g.userData.wallCornerMask=corners;
  return g;
}
export function makeTowerFoundation(occupied,wallCells,x,z){
  const g=makeParchmentWall(occupied,x,z,wallCells,true);
  g.position.y=.05;
  return g;
}
