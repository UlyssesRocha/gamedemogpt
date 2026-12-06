import { makeInkEndpoint } from "./corruption-art.js?v=49";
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
export function makeChapterSeal(index){
  if(index===0||index===6)return makeInkEndpoint(index===6);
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
  if(endpoint)return;
  const s=g.userData.seal;s.state="dormant";s.reachedAt=-Infinity;
}
export function animateChapterSeal(g,state,now,reduced=false,showEndpointLabel=true){
  const endpoint=g.userData.endpoint;
  if(endpoint){endpoint.animate(now,reduced,showEndpointLabel);return;}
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
