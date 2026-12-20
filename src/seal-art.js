import { makeInkEndpoint } from "./corruption-art.js?v=60";
import * as THREE from "three";
function annulus(parent,inner,outer,y,color,opacity=1){
  const mesh=new THREE.Mesh(new THREE.RingGeometry(inner,outer,48),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=y;parent.add(mesh);return mesh;
}
// A low, uneven wax lip surrounds the stamped face. Keep the numeral
// camera-facing so it stays upright when the player rotates the book.
function waxLip(index){
  const geometry=new THREE.TorusGeometry(.414,.063,10,80);
  const positions=geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),angle=Math.atan2(y,x);
    const wave=Math.sin(7*angle+index)+.55*Math.cos(13*angle-index);
    const scale=1+.035*wave;
    positions.setXYZ(i,x*scale,y*scale,positions.getZ(i)*.66+.008*wave);
  }
  geometry.computeVertexNormals();
  return geometry;
}
function label(index){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
  const ctx=canvas.getContext("2d");
  ctx.font="bold 218px Georgia, serif";
  const digit=String(index),metrics=ctx.measureText(digit);
  ctx.fillStyle="#ffffff";
  ctx.fillText(digit,128+(metrics.actualBoundingBoxLeft-metrics.actualBoundingBoxRight)/2,
    128+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
export function makeChapterSeal(index){
  if(index===0||index===6)return makeInkEndpoint(index===6);
  const g=new THREE.Group();
  const lip=new THREE.Mesh(waxLip(index),new THREE.MeshStandardMaterial({roughness:.42}));
  lip.rotation.x=-Math.PI/2;lip.position.y=.11;g.add(lip);
  const face=new THREE.Mesh(new THREE.CylinderGeometry(.39,.405,.06,64),
    new THREE.MeshBasicMaterial({toneMapped:false}));
  face.position.y=.085;g.add(face);
  annulus(g,.312,.327,.118,0xe7bc70);
  const diamond=new THREE.Mesh(new THREE.OctahedronGeometry(.052),
    new THREE.MeshBasicMaterial({color:0xffdc89}));
  diamond.position.set(-.222,.144,-.222);diamond.rotation.y=Math.PI/4;diamond.scale.set(.72,.47,1.3);g.add(diamond);
  const glow=annulus(g,.473,.51,.09,0xffcf65,0);
  const ripple=annulus(g,.43,.46,.10,0xffefcb,0);
  const badge=new THREE.Sprite(new THREE.SpriteMaterial({
    map:label(index),toneMapped:false,transparent:true,depthTest:false,depthWrite:false
  }));
  badge.position.y=.135;badge.scale.set(.60,.53,1);badge.renderOrder=4;g.add(badge);
  g.userData.seal={lip,face,glow,ripple,badge,state:null,reachedAt:-Infinity};
  return g;
}
export function resetChapterSeal(g){
  const endpoint=g.userData.endpoint;
  if(endpoint)return;
  const s=g.userData.seal;s.state=null;s.reachedAt=-Infinity;
}
export function animateChapterSeal(g,state,now,reduced=false,showEndpointLabel=true){
  const endpoint=g.userData.endpoint;
  if(endpoint){endpoint.animate(now,reduced,showEndpointLabel);return;}
  const s=g.userData.seal;
  const focus=state==="focus",reached=state==="reached";
  if(s.state!==state){
    if(reached)s.reachedAt=now;
    s.state=state;
    s.face.material.color.setHex(focus?0xffc442:0x171d35);
    s.lip.material.color.setHex(focus?0xcf7712:0x28304b);
    s.lip.material.emissive.setHex(focus?0x702c00:0x060817);
    s.badge.material.color.setHex(focus?0x3b2009:reached?0xfff2ce:0x97958e);
  }
  const pulse=reduced?.5:(Math.sin(now*.004)+1)*.5;
  s.glow.material.opacity=focus?.32+.48*pulse:0;
  s.glow.scale.setScalar(focus?1+.08*pulse:1);
  const age=(now-s.reachedAt)/650;
  const rippleOn=reached&&!reduced&&age>=0&&age<1;
  s.ripple.material.opacity=rippleOn?.72*(1-age):0;
  s.ripple.scale.setScalar(rippleOn?1+age*.65:1);
}
