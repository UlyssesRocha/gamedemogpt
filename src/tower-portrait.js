import * as THREE from "three";
import { makeAtlasTower } from "./tower-art.js?v=atlas-powers1";
// One reusable offscreen renderer. Cache only requested portraits, not all 260.
let renderer=null,unavailable=false;
const cache=new Map(),pending=new Map();
function dispose(model){
 model.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();});
}
function imageFor(t){
 if(unavailable)return null;
 let model=null;
 try{
  if(!renderer){
   renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
   renderer.setSize(192,192,false);renderer.setPixelRatio(1);renderer.setClearColor(0x000000,0);
   renderer.outputColorSpace=THREE.SRGBColorSpace;
  }
  const scene=new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffedcf,0x7a6771,2.5));
  const key=new THREE.DirectionalLight(0xffe0ad,3);key.position.set(3,5,4);scene.add(key);
  const rim=new THREE.DirectionalLight(0xb6d4ff,1.7);rim.position.set(-3,2,-3);scene.add(rim);
  model=makeAtlasTower({...t,type:t.type??t.id,temp:false});
  scene.add(model);model.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  const span=Math.max(size.x,size.y,size.z)*.83;
  if(!Number.isFinite(span)||span<=0)return null;
  const camera=new THREE.OrthographicCamera(-span,span,span,-span,.01,30);
  camera.position.copy(center).add(new THREE.Vector3(2.9,2.25,3.5));camera.lookAt(center);camera.updateProjectionMatrix();
  renderer.render(scene,camera);return renderer.domElement.toDataURL("image/png");
 }catch(error){console.warn("Tower portrait unavailable",error);if(!renderer)unavailable=true;return null;}
 finally{if(model)dispose(model);}
}
export function requestTowerPortrait(t,callback){
 const id=t.type??t.id;if(!id||unavailable)return;
 if(cache.has(id)){const url=cache.get(id);requestAnimationFrame(()=>callback(url));return;}
 if(pending.has(id)){pending.get(id).push(callback);return;}
 pending.set(id,[callback]);
 // Render after the current UI update; fallback emblem remains visible immediately.
 requestAnimationFrame(()=>{
  const url=imageFor(t);const listeners=pending.get(id)??[];pending.delete(id);
  if(url){if(cache.size>=96)cache.delete(cache.keys().next().value);cache.set(id,url);}
  for(const listener of listeners)listener(url);
 });
}
