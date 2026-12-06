import * as THREE from "three";

// The top remains at y=.05: route art, hit testing, foundations and seals
// continue to share exactly the same logical board plane.
const TOP=.05, HALF=.49, CAP=.468, BOTTOM=-.062, COUNT=16, ATLAS=2048, CELL=ATLAS/4;
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function canvas(n){const c=document.createElement("canvas");c.width=c.height=n;return c;}
function texture(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function atlasTexture(){
 const c=canvas(ATLAS),g=c.getContext("2d");
 const palette=["#e9ddc5","#e7dac1","#eaddc6","#e5d8bf","#e8dbc2","#e6d9c0","#ebdfc7","#e7dbc4","#e8dcc3","#e6dac2","#eaddc4","#e5d8c0","#e9ddc6","#e7d9c1","#e8dac2","#e9dcc4"];
 for(let i=0;i<COUNT;i++){
  const x=i%4*CELL,y=Math.floor(i/4)*CELL,r=rng(9137+i*721);
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,CELL,CELL);g.clip();
  g.fillStyle=palette[i];g.fillRect(0,0,CELL,CELL);
  // Broad translucent washes, not random high-contrast patches.
  for(let j=0;j<14;j++){
   const px=r()*CELL,py=r()*CELL,rad=45+r()*150;
   const q=g.createRadialGradient(px,py,0,px,py,rad);
   q.addColorStop(0,j%2?"rgba(120,94,61,.033)":"rgba(255,251,232,.15)");
   q.addColorStop(1,"rgba(180,160,125,0)");g.fillStyle=q;g.fillRect(0,0,CELL,CELL);
  }
  // Fine embedded fibres, in both light and dark tones, and small flecks.
  g.lineCap="round";
  for(let j=0;j<4200;j++){
   const px=r()*CELL,py=r()*CELL,a=r()*Math.PI*2,len=2+r()*10;
   g.strokeStyle=j%3?"rgba(102,80,49,.065)":"rgba(255,252,237,.22)";
   g.lineWidth=.45+r()*.75;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(a)*len,py+Math.sin(a)*len);g.stroke();
  }
  for(let j=0;j<1600;j++){g.fillStyle=j%2?"#866b4110":"#fff8df45";g.fillRect(r()*CELL,r()*CELL,.5+r()*2,.5+r()*2);}
  // Restrained traces of manuscript engraving, on just one variant.
  if(i===11){
   g.save();g.translate(325,345);g.rotate(-.17);g.strokeStyle="rgba(112,88,50,.13)";g.lineWidth=1.5;
   for(const rad of [35,49]){g.beginPath();g.arc(0,0,rad,0,Math.PI*2);g.stroke();}
   g.beginPath();g.moveTo(-43,0);g.lineTo(0,-43);g.lineTo(43,0);g.lineTo(0,43);g.closePath();g.stroke();
   for(let j=0;j<8;j++){g.save();g.rotate(j*Math.PI/4);g.beginPath();g.moveTo(0,-49);g.lineTo(0,-56);g.stroke();g.restore();}
   g.restore();
  }
  // Baked contact shading at the edges, subtle enough to avoid a checkerboard.
  const edge=18;
  for(const [x0,y0,x1,y1,bx,by,bw,bh] of [[0,0,edge,0,0,0,edge,CELL],[CELL,0,CELL-edge,0,CELL-edge,0,edge,CELL],[0,0,0,edge,0,0,CELL,edge],[0,CELL,0,CELL-edge,0,CELL-edge,CELL,edge]]){
   const q=g.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,"rgba(105,77,41,.10)");q.addColorStop(1,"rgba(105,77,41,0)");g.fillStyle=q;g.fillRect(bx,by,bw,bh);
  }
  g.restore();
 }
 return texture(c);
}
// Clockwise in X/Z. The cap fan reverses the order to face +Y.
function ring(h,c){return [[-h,-h+c],[-h+c,-h],[h-c,-h],[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c]];}
function geo(p,uv,colors){
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
 if(uv)g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
 if(colors)g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();return g;
}
function sideGeometry(){
 const rings=[[BOTTOM,HALF,.020],[-.047,HALF,.020],[-.041,HALF,.020],[-.024,HALF,.020],[-.018,HALF,.020],[.028,HALF,.020],[TOP,CAP,.018]];
 const shades=[0xbba98b,0x9d8969,0xd2bfa0,0xb09a79,0xd8c6a7,0xe6d7ba];
 const p=[],colors=[];
 for(let k=0;k<rings.length-1;k++){
  const [y,h,c]=rings[k],[yy,hh,cc]=rings[k+1],lo=ring(h,c),hi=ring(hh,cc),col=new THREE.Color(shades[k]);
  for(let j=0;j<8;j++){
   const n=(j+1)%8,a=[lo[j][0],y,lo[j][1]],b=[hi[j][0],yy,hi[j][1]],d=[lo[n][0],y,lo[n][1]],e=[hi[n][0],yy,hi[n][1]];
   p.push(...a,...b,...e,...a,...e,...d);for(let v=0;v<6;v++)colors.push(col.r,col.g,col.b);
  }
 }
 return geo(p,null,colors);
}
function capGeometry(variant){
 const p=[],uv=[],r=ring(CAP,.018),col=variant%4,row=Math.floor(variant/4);
 function vertex(x,z){
  p.push(x,TOP,z);
  // A four-pixel inset prevents neighbouring atlas patches bleeding at close zoom.
  uv.push((col*CELL+4+(x/CAP+1)*.5*(CELL-8))/ATLAS,1-(row*CELL+4+(z/CAP+1)*.5*(CELL-8))/ATLAS);
 }
 for(let j=0;j<8;j++){vertex(0,0);vertex(...r[(j+1)%8]);vertex(...r[j]);}
 return geo(p,uv);
}
function instanced(parent,geometry,material,positions){
 const mesh=new THREE.InstancedMesh(geometry,material,positions.length),m=new THREE.Matrix4();
 positions.forEach(([x,z],i)=>mesh.setMatrixAt(i,m.makeTranslation(x,0,z)));
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.raycast=()=>{};parent.add(mesh);return mesh;
}
export function makeParchmentFloor(size,cartography){
 const root=new THREE.Group(),half=size/2,all=[],groups=Array.from({length:COUNT},()=>[]),r=rng(87301);
 const p=[],uv=[],outline=ring(CAP,.018);
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){
  const wx=x-half+.5,wz=z-half+.5,variant=Math.floor(r()*COUNT);all.push([wx,wz]);groups[variant].push([wx,wz]);
  // Keep the original illustrated atlas as a faint continuous ink underprint.
  function v(dx,dz){const xx=wx+dx,zz=wz+dz;p.push(xx,TOP+.001,zz);uv.push((xx+half)/size,1-(zz+half)/size);}
  for(let j=0;j<8;j++){v(0,0);v(...outline[(j+1)%8]);v(...outline[j]);}
 }
 const seam=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshStandardMaterial({color:0xb9a789,roughness:.95,metalness:0}));
 seam.rotation.x=-Math.PI/2;seam.position.y=BOTTOM-.001;seam.raycast=()=>{};root.add(seam);
 instanced(root,sideGeometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0}),all);
 const mat=new THREE.MeshStandardMaterial({map:atlasTexture(),roughness:.91,metalness:0});
 for(let i=0;i<COUNT;i++)if(groups[i].length)instanced(root,capGeometry(i),mat,groups[i]);
 const print=new THREE.Mesh(geo(p,uv),new THREE.MeshStandardMaterial({map:cartography,transparent:true,opacity:.16,depthWrite:false,roughness:.93,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 print.renderOrder=.5;print.raycast=()=>{};root.add(print);
 return root;
}
