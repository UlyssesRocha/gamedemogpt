import * as THREE from "three";

// Original, deterministic illustrated cartography. The artwork never changes
// the flat gameplay plane, tile coordinates, or collision/pathfinding.
function random(seed) {
  return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; };
}
function canvasTexture(canvas) {
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=4;return t;
}
function canvas(w,h=w) {const c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function polygon(ctx,points,fill,stroke,width=1){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function ink(ctx,points,color,width=1){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.stroke();
}
function paperGrain(ctx,w,h,rng){
  for(let i=0;i<18000;i++){
    const v=rng();ctx.fillStyle=v>.5?"rgba(105,70,37,.048)":"rgba(255,250,221,.13)";
    ctx.fillRect(rng()*w,rng()*h,1+rng()*5,1+rng()*3);
  }
}
function mapTexture(){
  const n=1536,c=canvas(n),g=c.getContext("2d"),r=random(8319);
  const wash=g.createLinearGradient(0,0,n,n);wash.addColorStop(0,"#e4c99b");wash.addColorStop(.45,"#f0dfb9");wash.addColorStop(1,"#d9b986");
  g.fillStyle=wash;g.fillRect(0,0,n,n);
  // Large overlapping pages, not an artificial checkerboard.
  const patches=[
    [[[0,0],[505,0],[493,246],[416,408],[0,438]],"#d9c6a0"],
    [[[1020,0],[1536,0],[1536,511],[1360,462],[1082,484]],"#e4c59b"],
    [[[0,886],[305,818],[442,1030],[424,1536],[0,1536]],"#dac0aa"],
    [[[1053,1092],[1310,1050],[1536,1089],[1536,1536],[1012,1536]],"#e4cfaa"],
    [[[585,580],[899,561],[1003,800],[841,1030],[563,942]],"#ead7ad"],
    [[[0,438],[157,425],[176,781],[0,820]],"#e1cca1"]
  ];
  for(const [p,col] of patches){
    g.save();g.shadowColor="#63452442";g.shadowBlur=9;g.shadowOffsetX=4;g.shadowOffsetY=5;
    polygon(g,p,col,"#a58a63",2);g.restore();
    for(let j=0;j<p.length;j++){
      const [x,y]=p[j],[xx,yy]=p[(j+1)%p.length];
      if(Math.abs(x-xx)+Math.abs(y-yy)<110)continue;
      g.save();g.setLineDash([6,11]);ink(g,[[x,y],[xx,yy]],"#9c775579",1.4);g.restore();
    }
  }
  // Decorative ink rivers, mountain ranges, forests, and compass roses.
  g.save();g.globalAlpha=.53;
  g.beginPath();g.moveTo(0,760);g.bezierCurveTo(112,700,197,800,260,686);g.bezierCurveTo(357,518,457,729,504,580);
  g.strokeStyle="#6c8790";g.lineWidth=19;g.stroke();g.strokeStyle="#a9bec2";g.lineWidth=12;g.stroke();
  g.beginPath();g.moveTo(1536,660);g.bezierCurveTo(1360,590,1315,810,1189,777);g.bezierCurveTo(1060,742,1130,937,1065,986);
  g.strokeStyle="#718b94";g.lineWidth=16;g.stroke();g.strokeStyle="#b3c2be";g.lineWidth=10;g.stroke();g.restore();
  function mountain(x,y,s){
    polygon(g,[[x-s*.64,y+s*.38],[x,y-s*.75],[x+s*.60,y+s*.40]],"#ab94734d","#8b7559aa",2);
    ink(g,[[x,y-s*.75],[x-s*.08,y-s*.09],[x+s*.18,y+s*.14],[x+s*.08,y+s*.37]],"#887052aa",1.7);
    ink(g,[[x-s*.27,y-s*.28],[x-s*.08,y-s*.13],[x+s*.04,y-s*.31]],"#f4e5c0",2);
  }
  for(const [x,y] of [[300,220],[1165,215],[315,1120],[1220,1200]]){
    for(let j=0;j<8;j++)mountain(x+(j%4)*43-65,y+Math.floor(j/4)*40+r()*20,43+r()*28);
  }
  function tree(x,y,s){
    polygon(g,[[x,y-s],[x-s*.48,y],[x-s*.23,y],[x-s*.53,y+s*.28],[x+s*.53,y+s*.28],[x+s*.23,y],[x+s*.48,y]],"#85916b82","#6b775580",1.3);
    ink(g,[[x,y+s*.28],[x,y+s*.45]],"#826c47aa",1.7);
  }
  for(const [x,y] of [[165,410],[1250,440],[560,120],[925,1320],[180,1350],[1430,920]]){
    for(let j=0;j<16;j++)tree(x+(r()-.5)*145,y+(r()-.5)*100,15+r()*13);
  }
  function compass(x,y,rad){
    g.save();g.translate(x,y);g.globalAlpha=.53;
    for(const rr of [rad,rad*.82,rad*.17]){g.beginPath();g.arc(0,0,rr,0,Math.PI*2);g.strokeStyle="#956637";g.lineWidth=2;g.stroke();}
    for(let j=0;j<8;j++){g.save();g.rotate(j*Math.PI/4);polygon(g,[[0,-rad],[rad*.12,-rad*.12],[0,0],[-rad*.12,-rad*.12]],j%2?"#b39a65":"#94683b","#956637",1);g.restore();}
    g.restore();
  }
  compass(105,140,80);compass(1400,1380,80);
  // Faint survey contours and handwritten cartographer annotations.
  g.save();g.globalAlpha=.26;
  for(let j=0;j<10;j++){g.beginPath();g.ellipse(765,765,205+j*10,150+j*9,-.4,0,Math.PI*2);g.strokeStyle="#9a805b";g.lineWidth=1.1;g.stroke();}
  g.font="italic 17px Georgia, serif";g.fillStyle="#765d3c";
  for(const [x,y,t] of [[335,80,"The North Leaves"],[1100,580,"Meridian of Ink"],[50,1020,"Western Reaches"],[1020,1440,"The Last Folio"]])g.fillText(t,x,y);
  g.restore();paperGrain(g,n,n,r);
  const cell=n/17;for(let z=0;z<17;z++)for(let x=0;x<17;x++){const a=x*cell,b=z*cell;g.strokeStyle="#fff3cb65";g.lineWidth=1.5;g.beginPath();g.moveTo(a+3,b+cell-3);g.lineTo(a+3,b+3);g.lineTo(a+cell-3,b+3);g.stroke();g.strokeStyle="#72503434";g.beginPath();g.moveTo(a+cell-3,b+3);g.lineTo(a+cell-3,b+cell-3);g.lineTo(a+3,b+cell-3);g.stroke();}
  const edge=g.createRadialGradient(n/2,n/2,n*.30,n/2,n/2,n*.71);edge.addColorStop(0,"#76502d00");edge.addColorStop(1,"#76502d27");g.fillStyle=edge;g.fillRect(0,0,n,n);
  return canvasTexture(c);
}
function material(color,options={}){return new THREE.MeshStandardMaterial({color,roughness:.92,...options});}
function cuboid(parent,w,h,d,x,y,z,mat){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;
}
function slab(parent,points,bottom,height,mat){
  const shape=new THREE.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});geo.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(geo,mat);m.position.y=bottom;parent.add(m);return m;
}
function folioOutline(side,w,d,seed){
  const r=random(seed),outer=side*w,inner=side*.025,half=d/2,p=[];
  p.push([inner,-half+.09]);
  for(let j=0;j<=12;j++)p.push([inner+(outer-inner)*j/12,-half+(r()-.5)*.09]);
  for(let j=1;j<=12;j++)p.push([outer+(r()-.5)*.08,-half+d*j/12]);
  for(let j=1;j<=12;j++)p.push([outer+(inner-outer)*j/12,half+(r()-.5)*.09]);
  p.push([inner,half-.09]);return p;
}
function ribbon(parent,x,z,color,length){
  const s=new THREE.Shape();s.moveTo(-.24,0);s.lineTo(.24,0);s.lineTo(.24,-length);s.lineTo(0,-length+.16);s.lineTo(-.24,-length);s.closePath();
  const mesh=new THREE.Mesh(new THREE.ShapeGeometry(s),material(color,{side:THREE.DoubleSide}));
  mesh.position.set(x,-.75,z);mesh.rotation.x=-.16;parent.add(mesh);
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.16,-.02,.007),new THREE.Vector3(-.16,-length+.14,.007),new THREE.Vector3(0,-length+.25,.007),new THREE.Vector3(.16,-length+.14,.007),new THREE.Vector3(.16,-.02,.007)]),new THREE.LineBasicMaterial({color:0xcfaa66}));
  mesh.add(line);
}
export function makeFloatingAtlas(size=17){
  const root=new THREE.Group(),half=size/2;
  const leather=material(0x512a25),leatherEdge=material(0x2c1b19),brass=material(0xb68743,{metalness:.42,roughness:.48});
  const pages=[0xc9ad7e,0xe1c795,0xb99a6b,0xe8d4aa].map(c=>material(c));
  for(const side of [-1,1]){
    slab(root,folioOutline(side,half+.69,size+1.24,20),-1.18,.21,leatherEdge);
    slab(root,folioOutline(side,half+.64,size+1.12,20),-1.01,.13,leather);
    for(let j=0;j<16;j++){
      slab(root,folioOutline(side,half+.38+j*.0055,size+.62+j*.0175,100+j*7),-.90+j*.048,.048,pages[j%4]);
    }
    // Brass corner fittings outside the playable map.
    for(const z of [-1,1]){
      cuboid(root,.66,.20,.11,side*(half+.29),-.82,z*(half+.52),brass);
      cuboid(root,.11,.20,.66,side*(half+.62),-.82,z*(half+.19),brass);
    }
  }
  const spine=new THREE.Mesh(new THREE.CylinderGeometry(.46,.46,size+1.18,12),leather);
  spine.rotation.x=Math.PI/2;spine.position.y=-.92;root.add(spine);
  for(const z of [-1,1]){
    const band=new THREE.Mesh(new THREE.CylinderGeometry(.475,.475,.16,12),brass);
    band.rotation.x=Math.PI/2;band.position.set(0,-.92,z*(half+.51));root.add(band);
  }
  ribbon(root,-2.7,half+.43,0x8b3e38,.97);ribbon(root,2.0,half+.43,0x394d70,1.24);
  // Underlaid scraps with irregular outlines make the map appear laid over a book.
  const scraps=[[-1,-1,0xd5ba89],[1,-1,0xe5cd9f],[-1,1,0xe2c39a],[1,1,0xd3bd9b]];
  for(const [x,z,col] of scraps){
    const a=x*half,b=z*half;
    slab(root,[[a-x*2.1,b-z*.17],[a+x*.35,b-z*.25],[a+x*.42,b+z*.25],[a-x*.35,b+z*.42],[a-x*2.2,b+z*.12]],-.13,.10,material(col));
  }
  const backing=material(0xcdb184);
  cuboid(root,size+.82,.16,size+.82,0,-.052,0,backing);
  const border=canvas(1536),bg=border.getContext("2d"),br=random(351);bg.fillStyle="#d9ba81";bg.fillRect(0,0,1536,1536);paperGrain(bg,1536,1536,br);
  bg.strokeStyle="#916132";bg.lineWidth=3;bg.strokeRect(10,10,1516,1516);bg.strokeStyle="#edcf8e";bg.lineWidth=2;bg.strokeRect(15,15,1506,1506);
  for(const [x,y,a] of [[22,22,0],[1514,22,Math.PI/2],[1514,1514,Math.PI],[22,1514,-Math.PI/2]]){bg.save();bg.translate(x,y);bg.rotate(a);bg.strokeStyle="#a57337";bg.lineWidth=2;for(const n of [0,1,2]){bg.beginPath();bg.moveTo(0,6+n*4);bg.quadraticCurveTo(19+n*3,22,70+n*15,0);bg.stroke();bg.beginPath();bg.moveTo(6+n*4,0);bg.quadraticCurveTo(22,19+n*3,0,70+n*15);bg.stroke();}bg.restore();}
  const margin=new THREE.Mesh(new THREE.PlaneGeometry(size+.79,size+.79),material(0xffffff,{map:canvasTexture(border)}));margin.rotation.x=-Math.PI/2;margin.position.y=.039;root.add(margin);
  const top=new THREE.Mesh(new THREE.PlaneGeometry(size,size),material(0xffffff,{map:mapTexture()}));
  top.rotation.x=-Math.PI/2;top.position.y=.05;root.add(top);
  // Thin world-space ink strips are more readable than one-pixel WebGL
  // lines on high-density mobile screens, but preserve the continuous map.
  const vertices=[];
  function quad(out,x0,z0,x1,z1,y){
    out.push(x0,y,z0,x0,y,z1,x1,y,z1,x0,y,z0,x1,y,z1,x1,y,z0);
  }
  for(let i=0;i<=size;i++){
    const a=i-half,w=i===0||i===size?.039:.026;
    quad(vertices,a-w/2,-half,a+w/2,half,.059);
    quad(vertices,-half,a-w/2,half,a+w/2,.060);
  }
  const gridGeometry=new THREE.BufferGeometry();gridGeometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  const grid=new THREE.Mesh(gridGeometry,new THREE.MeshBasicMaterial({color:0x795738,transparent:true,opacity:.54,depthWrite:false,side:THREE.DoubleSide}));
  const tintVertices=[];
  for(let x=0;x<size;x++)for(let z=0;z<size;z++)if((x+z)%2===0)quad(tintVertices,x-half+.026,z-half+.026,x-half+.974,z-half+.974,.053);
  const tintGeometry=new THREE.BufferGeometry();tintGeometry.setAttribute("position",new THREE.Float32BufferAttribute(tintVertices,3));
  const tileTint=new THREE.Mesh(tintGeometry,new THREE.MeshBasicMaterial({color:0x977c54,transparent:true,opacity:.075,depthWrite:false,side:THREE.DoubleSide}));
  tileTint.renderOrder=0;grid.renderOrder=1;root.add(tileTint,grid);
  return {root,grid,tileTint};
}
export function makeAtlasSky(){
  const c=canvas(512,512),g=c.getContext("2d"),r=random(519);
  const grad=g.createLinearGradient(0,0,0,512);grad.addColorStop(0,"#7186a0");grad.addColorStop(.54,"#a8b7c6");grad.addColorStop(1,"#d8c5b5");
  g.fillStyle=grad;g.fillRect(0,0,512,512);
  // Very soft clouds: deliberately secondary to the board.
  for(let i=0;i<17;i++){
    const x=r()*512,y=165+r()*347,rx=65+r()*125,ry=22+r()*44;
    g.save();g.translate(x,y);g.scale(rx,ry);
    const puff=g.createRadialGradient(0,0,0,0,0,1);puff.addColorStop(0,"#fff2dd4d");puff.addColorStop(1,"#fff2dd00");
    g.fillStyle=puff;g.fillRect(-1,-1,2,2);g.restore();
  }
  return canvasTexture(c);
}
