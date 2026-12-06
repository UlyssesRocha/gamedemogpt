import * as THREE from "three";
// Ground-level brass and wax landmarks: the number never disappears, even when dormant.
const colors=[0x76bca0,0x82bca0,0x73b7cf,0xd4ae64,0xa38cc9,0xc67170,0xe0b66c];
const romans=["S","I","II","III","IV","V","E"];
function disc(parent,rTop,rBottom,height,y,color,metalness=0){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rTop,rBottom,height,24),new THREE.MeshStandardMaterial({color,roughness:.7,metalness}));
  m.position.y=y;parent.add(m);return m;
}
function annulus(parent,inner,outer,y,color,opacity=1){
  const mesh=new THREE.Mesh(new THREE.RingGeometry(inner,outer,48),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=y;parent.add(mesh);return mesh;
}
function label(index){
  const canvas=document.createElement("canvas");canvas.width=192;canvas.height=192;
  const ctx=canvas.getContext("2d");
  ctx.beginPath();ctx.arc(96,96,68,0,Math.PI*2);
  ctx.fillStyle="#242731";ctx.fill();ctx.strokeStyle="#d2b98c";ctx.lineWidth=4;ctx.stroke();
  ctx.font="bold "+(index===3?65:82)+"px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#fff1d0";ctx.fillText(romans[index],96,100);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
// The outer-edge landmarks are portals, not numbered chapter seals.
// Their colors and camera-facing text stay visible even when dormant.
function endpointLabel(isExit){
  const c=document.createElement("canvas");c.width=256;c.height=96;
  const g=c.getContext("2d");
  g.beginPath();g.roundRect(7,9,242,78,14);g.fillStyle=isExit?"#3b291c":"#272037";g.fill();
  g.strokeStyle=isExit?"#e7bd70":"#a7bde9";g.lineWidth=5;g.stroke();
  g.textAlign="center";g.textBaseline="middle";g.font="bold 38px Georgia";
  g.fillStyle="#fff2d2";g.fillText(isExit?"EXIT":"ENTRY",128,48);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function portalTexture(isExit){
  const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d");
  const fill=g.createRadialGradient(128,128,5,128,128,125);
  fill.addColorStop(0,isExit?"#fff6c5":"#101121");
  fill.addColorStop(.46,isExit?"#ebc780":"#37254e");
  fill.addColorStop(.82,isExit?"#c78332":"#68548f");
  fill.addColorStop(1,isExit?"#ffe3a0":"#bbafe3");
  g.fillStyle=fill;g.fillRect(0,0,256,256);
  for(let i=0;i<5;i++){
    g.beginPath();for(let j=0;j<=100;j++){
      const a=j/100*Math.PI*2.4+i*Math.PI*2/5,r=6+j*1.12;
      const x=128+Math.cos(a)*r,y=128+Math.sin(a)*r;
      if(j===0)g.moveTo(x,y);else g.lineTo(x,y);
    }
    g.strokeStyle=isExit?"rgba(255,251,213,.72)":"rgba(202,186,246,.64)";
    g.lineWidth=2.4;g.stroke();
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function makeEndpoint(isExit){
  const g=new THREE.Group(),accent=isExit?0xefb750:0x8d83cc;
  const stone=isExit?0xa57a43:0x655780, trim=isExit?0xe6c083:0xc3b3dd;
  // Unrotated plaza occupies exactly the 2×2 tiles extending inward from
  // the logical corner. Keep the floor below the creature movement plane.
  const offset=isExit?-.5:.5;
  const plaza=new THREE.Mesh(new THREE.BoxGeometry(1.94,.018,1.94),new THREE.MeshStandardMaterial({color:isExit?0xc7a46e:0x8f819f,roughness:.88}));
  plaza.position.set(offset,.059,offset);g.add(plaza);
  const borderPoints=[];
  const min=offset-.95,max=offset+.95;
  for(const [x,z] of [[min,min],[max,min],[max,max],[min,max],[min,min]])borderPoints.push(new THREE.Vector3(x,.071,z));
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(borderPoints),new THREE.LineBasicMaterial({color:trim})));
  const floorRing=annulus(g,.69,.72,.073,accent,.78);floorRing.position.x=offset;floorRing.position.z=offset;
  // The enlarged gateway moves to the selected spawn/exit cell.
  // Rotation affects only this group, never the square plaza footprint.
  const gateway=new THREE.Group();g.add(gateway);
  const arch=new THREE.Group();arch.position.set(0,.77,0);arch.rotation.y=Math.PI/2;arch.scale.setScalar(1.52);gateway.add(arch);
  const backing=new THREE.Mesh(new THREE.TorusGeometry(.32,.078,6,24),new THREE.MeshStandardMaterial({color:stone,roughness:.7}));
  arch.add(backing);
  const border=new THREE.Mesh(new THREE.TorusGeometry(.32,.027,6,32),new THREE.MeshStandardMaterial({color:trim,metalness:.3,roughness:.54}));
  border.position.z=.056;arch.add(border);
  const rear=border.clone();rear.material=border.material.clone();rear.position.z=-.056;arch.add(rear);
  const aperture=new THREE.Mesh(new THREE.CircleGeometry(.293,40),new THREE.MeshBasicMaterial({map:portalTexture(isExit),side:THREE.DoubleSide}));
  arch.add(aperture);
  const aura=new THREE.Mesh(new THREE.TorusGeometry(.37,.018,6,32),new THREE.MeshBasicMaterial({color:accent,transparent:true,opacity:.8,depthWrite:false}));
  arch.add(aura);
  for(const side of [-1,1]){
    const pillar=new THREE.Mesh(new THREE.BoxGeometry(.12,.32,.13),new THREE.MeshStandardMaterial({color:stone,roughness:.8}));
    pillar.position.set(side*.25,-.26,0);arch.add(pillar);
    const cap=new THREE.Mesh(new THREE.OctahedronGeometry(.074),new THREE.MeshStandardMaterial({color:trim,roughness:.6}));
    cap.position.set(side*.25,-.08,0);arch.add(cap);
  }
  // Board-space arrow: the start points into the board, exit points out.
  const arrow=new THREE.Shape();arrow.moveTo(-.15,-.075);arrow.lineTo(.02,-.075);arrow.lineTo(.02,-.14);arrow.lineTo(.18,0);arrow.lineTo(.02,.14);arrow.lineTo(.02,.075);arrow.lineTo(-.15,.075);arrow.closePath();
  const arrowMesh=new THREE.Mesh(new THREE.ShapeGeometry(arrow),new THREE.MeshBasicMaterial({color:trim,side:THREE.DoubleSide}));
  arrowMesh.rotation.x=-Math.PI/2;arrowMesh.position.set(isExit?-.28:.28,.075,0);gateway.add(arrowMesh);
  const badge=new THREE.Sprite(new THREE.SpriteMaterial({map:endpointLabel(isExit),depthTest:false,depthWrite:false,transparent:true}));
  badge.position.set(0,1.55,0);badge.scale.set(1.35,.49,1);badge.renderOrder=4;gateway.add(badge);
  // Low-cost orbiting motes occupy the reserved space and stay out of the
  // neighbouring buildable cells. Shared geometry and material per portal.
  const motes=new THREE.Group();motes.position.set(offset,0,offset);g.add(motes);
  const moteGeo=new THREE.OctahedronGeometry(.033);
  const moteMat=new THREE.MeshBasicMaterial({color:accent,transparent:true,opacity:.8,depthWrite:false});
  for(let i=0;i<8;i++){
    const m=new THREE.Mesh(moteGeo,moteMat);motes.add(m);
  }
  g.userData.endpoint={aperture,aura,isExit,gateway,motes,floorRing,badge};return g;
}
export function makeChapterSeal(index){
  if(index===0||index===6)return makeEndpoint(index===6);
  const g=new THREE.Group(),color=colors[index];
  disc(g,.465,.49,.075,.087,0x675641);
  const brass=disc(g,.445,.465,.055,.15,0xa48b60,.24);
  const wax=disc(g,.34,.36,.045,.19,color);
  const ring=new THREE.Group();g.add(ring);
  annulus(ring,.37,.43,.184,0xbca477,.9);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,tick=new THREE.Mesh(new THREE.BoxGeometry(.038,.018,.074),new THREE.MeshStandardMaterial({color:0xe4cba0,roughness:.75}));
    tick.position.set(Math.sin(a)*.40,.191,Math.cos(a)*.40);tick.rotation.y=a;ring.add(tick);
  }
  const glow=annulus(g,.448,.485,.086,color,0);
  const ripple=annulus(g,.43,.46,.10,color,0);
  const badge=new THREE.Sprite(new THREE.SpriteMaterial({map:label(index),transparent:true,depthTest:false,depthWrite:false}));
  badge.position.y=.32;badge.scale.set(.62,.62,1);badge.renderOrder=4;g.add(badge);
  const dormant=new THREE.Color(color).lerp(new THREE.Color(0x5a554e),.75);
  const active=new THREE.Color(color);
  const brassDim=new THREE.Color(0x8c7858),brassBright=new THREE.Color(0xe0bb79);
  g.userData.seal={ring,wax,brass,glow,ripple,badge,dormant,active,brassDim,brassBright,state:"dormant",reachedAt:-Infinity};
  return g;
}
export function resetChapterSeal(g){
  const endpoint=g.userData.endpoint;
  if(endpoint){endpoint.aperture.rotation.z=0;endpoint.aura.material.opacity=.8;return;}
  const s=g.userData.seal;s.state="dormant";s.reachedAt=-Infinity;
}
export function animateChapterSeal(g,state,now,reduced=false,showEndpointLabel=true){
  const endpoint=g.userData.endpoint;
  if(endpoint){
    endpoint.badge.visible=showEndpointLabel;
    const pulse=reduced?.5:(Math.sin(now*.003)+1)*.5;
    endpoint.aperture.rotation.z=reduced?0:now*.00045*(endpoint.isExit?1:-1);
    endpoint.aura.material.opacity=state==="focus"?.7+.3*pulse:.55+.25*pulse;
    endpoint.floorRing.material.opacity=.48+.24*pulse;
    endpoint.motes.children.forEach((m,i)=>{
      const a=i*Math.PI/4+(reduced?0:now*.001*(endpoint.isExit?-1:1));
      const phase=i*1.7+(reduced?0:now*.002);
      m.position.set(Math.cos(a)*.68,.22+.19*(1+Math.sin(phase)),Math.sin(a)*.68);
      m.visible=!reduced;
    });
    return;
  }
  const s=g.userData.seal;
  if(s.state!==state){if(state==="reached"&&s.state!=="reached")s.reachedAt=now;s.state=state;}
  const focus=state==="focus",reached=state==="reached",pulse=reduced?.5:(Math.sin(now*.004)+1)*.5;
  const intensity=focus?.6+.35*pulse:reached?.67:.12;
  s.wax.material.color.copy(s.dormant).lerp(s.active,intensity);
  s.wax.material.emissive.copy(s.active);s.wax.material.emissiveIntensity=focus?.16+.23*pulse:reached?.10:0;
  s.brass.material.color.copy(s.brassDim).lerp(s.brassBright,focus?.65+.35*pulse:reached?.65:.15);
  s.badge.material.opacity=focus?1:reached?.90:.68;
  s.ring.rotation.y=reduced||state==="dormant"?0:now*.00035;
  s.glow.material.opacity=focus?.22+.55*pulse:reached?.20:0;
  s.glow.scale.setScalar(focus?1+.08*pulse:1);
  const age=(now-s.reachedAt)/650;
  const rippleOn=reached&&!reduced&&age>=0&&age<1;
  s.ripple.material.opacity=rippleOn?.72*(1-age):0;
  s.ripple.scale.setScalar(rippleOn?1+age*.65:1);
}
