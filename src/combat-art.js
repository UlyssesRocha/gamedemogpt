import * as THREE from "three";
import { attackProfile, projectilePoint } from "./combat-motion.js?v=atlas100";
const up=new THREE.Vector3(0,1,0);
const point=(p,y)=>({x:p.x-8,y,z:p.z-8});
const vector=p=>new THREE.Vector3(p.x,p.y,p.z);
function shape(group,geo,color,alpha=1){
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false,side:THREE.DoubleSide}));
  mesh.userData.alpha=alpha;group.add(mesh);return mesh;
}
function dispose(g){g.removeFromParent();g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
function beam(g,c,alpha){return shape(g,new THREE.CylinderGeometry(1,1,1,6),c,alpha);}
function stretch(m,a,b,width){
  const v=vector(a),delta=vector(b).sub(v);
  m.position.copy(v).addScaledVector(delta,.5);m.scale.set(width,Math.max(.001,delta.length()),width);
  if(delta.lengthSq()>.000001)m.quaternion.setFromUnitVectors(up,delta.normalize());
}
function projectile(p){
  const g=new THREE.Group(),c=p.color;
  let m;
  switch(p.kind){
    case "paper":shape(g,new THREE.ConeGeometry(.13,.38,3),c);break;
    case "ink":
      m=shape(g,new THREE.IcosahedronGeometry(.15,0),c);m.scale.y=1.5;
      shape(g,new THREE.IcosahedronGeometry(.065,0),0xd9ceff).position.y=.11;break;
    case "fire":
      m=shape(g,new THREE.OctahedronGeometry(.19),c);m.scale.set(.8,1.3,.8);
      shape(g,new THREE.OctahedronGeometry(.09),0xfff0b0).position.y=.12;break;
    case "seal":
      shape(g,new THREE.TorusGeometry(.13,.035,5,12),c).rotation.x=Math.PI/2;
      shape(g,new THREE.OctahedronGeometry(.07),0xffdbbd);break;
    case "spark":
      shape(g,new THREE.OctahedronGeometry(.12),c).scale.y=2;
      shape(g,new THREE.OctahedronGeometry(.055),0xfff5cf).scale.y=2.6;break;
    case "thread":
      for(let i=0;i<3;i++){m=shape(g,new THREE.TorusGeometry(.10,.023,4,10),c);m.rotation.x=Math.PI/2;m.position.y=i*.11-.11;}break;
    case "crystal":
      m=shape(g,new THREE.OctahedronGeometry(.15),c);m.scale.set(.7,1.65,.7);break;
    case "feather":
      m=shape(g,new THREE.ConeGeometry(.10,.40,3),c);m.scale.x=.65;
      for(const x of [-.075,.075]){m=shape(g,new THREE.ConeGeometry(.065,.25,3),0xf7e7ff);m.position.set(x,-.09,0);m.rotation.z=x<0?-.34:.34;}break;
  }
  if(p.legendary)shape(g,new THREE.TorusGeometry(.20,.025,5,12),0xffd080).rotation.x=Math.PI/2;
  g.scale.setScalar(p.size);return g;
}
function destination(shot,enemies,secondary=false){
  const p=secondary?shot.secondary:shot.to,id=secondary?shot.secondary?.targetId:shot.targetId;
  const enemy=enemies.get(id);
  return enemy?{x:enemy.position.x,y:.39,z:enemy.position.z}:point(p,.39);
}
export class AttackEffects{
  constructor(parent){this.parent=parent;this.active=[];this.seen=new WeakSet();}
  clear(){for(const fx of this.active)dispose(fx.group);this.active=[];this.seen=new WeakSet();}
  ingest(shots,now,enemies,onFire){
    for(const shot of shots){
      if(this.seen.has(shot))continue;
      this.seen.add(shot);onFire?.(shot.towerId,now,shot.to);
      const p=attackProfile(shot),group=new THREE.Group();this.parent.add(group);
      const start=point(shot.from,p.muzzle),target=destination(shot,enemies),isBeam=p.kind==="beam";
      const body=isBeam?null:projectile(p);if(body)group.add(body);
      const trail=isBeam?[beam(group,p.color,.45),beam(group,0xfff7e1,.95)]:[0,1,2].map(i=>shape(group,new THREE.OctahedronGeometry(.07*(1-i*.2)),p.color,.65-i*.15));
      const impact=shape(group,new THREE.RingGeometry(.10,.17,12),p.color,.85);impact.rotation.x=-Math.PI/2;impact.visible=false;
      const chain=shot.secondary?beam(group,p.color,.85):null;if(chain)chain.visible=false;
      this.active.push({shot,p,group,start,target,body,trail,impact,chain,started:now});
      if(this.active.length>96)dispose(this.active.shift().group);
    }
  }
  animate(now,enemies,reduced=false){
    for(let i=this.active.length-1;i>=0;i--){
      const fx=this.active[i],{shot,p,start,body,trail,impact,chain}=fx;
      const travel=reduced?.06:p.travel,age=Math.max(0,(now-fx.started)/1000),duration=travel+.12;
      if(age>=duration){dispose(fx.group);this.active.splice(i,1);continue;}
      const progress=Math.min(1,age/travel),fade=Math.max(0,1-Math.max(0,age-travel)/.12);
      if(!fx.arrived){fx.target=destination(shot,enemies);if(progress===1)fx.arrived=true;}
      const target=fx.target;
      if(body){
        const pos=projectilePoint(start,target,progress,p.arc),prev=projectilePoint(start,target,Math.max(0,progress-.05),p.arc);
        body.position.set(pos.x,pos.y,pos.z);
        const dir=vector(pos).sub(vector(prev));if(dir.lengthSq()>.000001)body.quaternion.setFromUnitVectors(up,dir.normalize());
        body.visible=progress<1;
        trail.forEach((m,j)=>{const q=projectilePoint(start,target,Math.max(0,progress-(j+1)*.13),p.arc);m.position.set(q.x,q.y,q.z);m.visible=progress<1&&!reduced&&progress>(j+1)*.13;});
      }else{
        stretch(trail[0],start,target,.065*p.size);stretch(trail[1],start,target,.023*p.size);
      }
      impact.visible=progress===1;impact.position.set(target.x,.12,target.z);impact.scale.setScalar((1+(1-fade)*1.7)*p.size);
      if(chain){chain.visible=progress===1;stretch(chain,target,destination(shot,enemies,true),.035*p.size);}
      fx.group.traverse(o=>{if(o.isMesh)o.material.opacity=(o.userData.alpha??1)*fade;});
    }
  }
}
export function prepareTowerMotion(root){
  const parts=[];root.traverse(o=>{
    const kind=o.userData.atlasMotion;if(kind)parts.push({o,kind,x:o.position.x,y:o.position.y,z:o.position.z,rx:o.rotation.x,ry:o.rotation.y,rz:o.rotation.z,sx:o.scale.x,sy:o.scale.y,sz:o.scale.z});
  });root.userData.motionParts=parts;root.userData.firedAt=-Infinity;
}
export function animateTower(root,now,reduced=false){
  const t=now*.001+(root.userData.id??0)*.63;
  const recoil=reduced?0:Math.max(0,1-(now-root.userData.firedAt)/180);
  for(const m of root.userData.motionParts??[]){
    const {o,kind}=m,s=reduced?0:Math.sin(t*2.4);
    o.position.set(m.x,m.y,m.z);o.rotation.set(m.rx,m.ry,m.rz);o.scale.set(m.sx,m.sy,m.sz);
    switch(kind){
      case "page":o.rotation.z+=s*.06-recoil*.13;break;
      case "quill":o.rotation.z+=s*.10-recoil*.18;break;
      case "float":o.position.y+=s*.06+recoil*.05;o.rotation.y+=reduced?0:t*.8;break;
      case "flame":o.scale.y*=1+s*.12+recoil*.25;o.scale.x*=1-s*.07;break;
      case "stamp":o.position.y-=recoil*.16;break;
      case "needle":o.rotation.y+=reduced?0:t*.6+recoil*.5;break;
      case "spool":o.rotation.y+=reduced?0:t*1.3+recoil*.4;break;
      case "lens":o.rotation.y+=s*.20;o.scale.multiplyScalar(1+recoil*.12);break;
      case "crystal":o.rotation.y+=reduced?0:t*.75;o.position.y+=s*.045;o.scale.multiplyScalar(1+recoil*.10);break;
      case "wing":o.rotation.z+=s*.07;o.position.y+=s*.045+recoil*.06;break;
      case "orbit":o.rotation.y+=s*.28;break;
    }
  }
}
