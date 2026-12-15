import * as THREE from "three";

// A small linear HDR panorama: parchment bounce, a tall window and two narrow
// reflection strips. Three prefilters it once per renderer for glossy surfaces.
let studio;
export function reflections(){
  if(studio)return studio;
  const w=256,h=128,data=new Uint16Array(w*h*4);
  const half=THREE.DataUtils.toHalfFloat;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,i=(y*w+x)*4;
    const sky=.055+.19*Math.max(0,v-.48);
    const table=v<.46?.23:0;
    const windowLight=v>.53&&v<.88&&u>.26&&u<.46&&Math.abs(u-.36)>.004?4.2:0;
    const strip=v>.44&&v<.76&&(Math.abs(u-.86)<.019||Math.abs(u-.63)<.01)?6:0;
    data[i]=half(sky+table+windowLight+.68*strip);
    data[i+1]=half(sky+.58*table+.88*windowLight+.84*strip);
    data[i+2]=half(1.4*sky+.28*table+.68*windowLight+strip);
    data[i+3]=half(1);
  }
  studio=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
  studio.mapping=THREE.EquirectangularReflectionMapping;
  studio.minFilter=studio.magFilter=THREE.LinearFilter;
  studio.needsUpdate=true;
  return studio;
}

export function lightAtlas(scene,portrait=false){
  const sky=new THREE.HemisphereLight(0xfff5ea,0x927488,portrait?1.36:1.02);
  const key=new THREE.DirectionalLight(0xffdfae,portrait?2.65:2.05);
  key.position.set(-13,18,9);
  const rim=new THREE.DirectionalLight(0xb4d9ff,portrait?2.35:1.34);
  rim.position.set(6,6,-14);
  scene.add(sky,key,rim);
}

// Combine rigid opaque parts with matching finishes in the local space of
// their nearest animated pivot. Keep moving meshes and their materials intact.
export function batchDetails(root){
  const batches=new Map();
  root.updateMatrixWorld(true);
  function collect(o,pivot){
    if(o.userData.atlasMotion||o.userData.motion||o===root.userData.motionCore)pivot=o;
    const m=o.material;
    if(o.isMesh&&o!==pivot&&!o.children.length&&m.isMeshStandardMaterial&&
       !m.transparent&&!m.map&&!m.vertexColors&&!m.emissive.getHex()){
      const key=[pivot.id,m.roughness,m.metalness,m.flatShading,m.side,m.envMap?.id,m.envMapIntensity].join('/');
      if(!batches.has(key))batches.set(key,{pivot,parts:[]});
      batches.get(key).parts.push(o);
    }
    for(const child of o.children)collect(child,pivot);
  }
  collect(root,root);
  for(const {pivot,parts} of batches.values()){
    if(parts.length<2)continue;
    const inv=pivot.matrixWorld.clone().invert(),matrix=new THREE.Matrix4();
    const total=parts.reduce((n,o)=>n+o.geometry.attributes.position.count,0);
    const pos=new Float32Array(total*3),norm=new Float32Array(total*3);
    const colors=new Float32Array(total*3),indices=[];
    let offset=0;
    const mat=parts[0].material.clone();
    mat.color.setHex(0xffffff);mat.vertexColors=true;
    for(const part of parts){
      const geo=part.geometry;
      geo.applyMatrix4(matrix.multiplyMatrices(inv,part.matrixWorld));
      const {position,normal}=geo.attributes;
      pos.set(position.array,offset*3);norm.set(normal.array,offset*3);
      for(let i=0;i<position.count;i++)part.material.color.toArray(colors,(offset+i)*3);
      const count=geo.index?.count??position.count;
      for(let i=0;i<count;i++)indices.push(offset+(geo.index?geo.index.getX(i):i));
      offset+=position.count;
      part.removeFromParent();geo.dispose();part.material.dispose();
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
    geo.setAttribute("normal",new THREE.BufferAttribute(norm,3));
    geo.setAttribute("color",new THREE.BufferAttribute(colors,3));
    geo.setIndex(indices);pivot.add(new THREE.Mesh(geo,mat));
  }
}

// One instanced pass for the whole board. The broad lobe follows the key
// light, while the tight contact lobe sits immediately under each piece.
let shadowMap;
export function boardShadows(size){
  if(!shadowMap){
    const canvas=document.createElement("canvas");canvas.width=canvas.height=128;
    const ctx=canvas.getContext("2d");
    function shade(x,y,w,h,opacity){
      ctx.save();ctx.translate(x,y);ctx.rotate(-.60);ctx.scale(w,h);
      const falloff=ctx.createRadialGradient(0,0,.22,0,0,1);
      falloff.addColorStop(0,'rgba(30,16,37,'+opacity+')');
      falloff.addColorStop(.55,'rgba(38,19,32,'+opacity*.56+')');
      falloff.addColorStop(1,'rgba(34,17,28,0)');
      ctx.fillStyle=falloff;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    shade(78,54,54,25,.39);shade(64,64,36,36,.77);
    shadowMap=new THREE.CanvasTexture(canvas);
    shadowMap.colorSpace=THREE.SRGBColorSpace;
  }
  const shape=new THREE.PlaneGeometry(2.4,2.4).rotateX(-Math.PI/2);
  const mat=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,toneMapped:false});
  const mesh=new THREE.InstancedMesh(shape,mat,size*size);
  mesh.count=0;mesh.raycast=()=>{};mesh.renderOrder=.75;
  const matrix=new THREE.Matrix4();
  function sync(objects,boardAngle=0){
    mesh.count=0;
    const scale=new THREE.Vector3();
    for(const obj of objects.children){
      const s=obj.userData.motionCore?1:.85;
      matrix.makeRotationY(-boardAngle).scale(scale.set(s,1,s)).setPosition(obj.position.x,.057,obj.position.z);
      mesh.setMatrixAt(mesh.count++,matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
  }
  return {mesh,sync};
}

// Scale each transverse ring about its centreline, preserving the transported
// frame and UV layout generated by Three for a curved ink or water surface.
export function taperedTube(curve,steps,sides,radiusAt){
  const geo=new THREE.TubeGeometry(curve,steps,1,sides,false);
  const pos=geo.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<=steps;i++){
    const t=i/steps,center=curve.getPointAt(t),radius=radiusAt(t);
    for(let j=0;j<=sides;j++){
      const k=i*(sides+1)+j;
      v.fromBufferAttribute(pos,k).lerp(center,1-radius);
      pos.setXYZ(k,v.x,v.y,v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}
