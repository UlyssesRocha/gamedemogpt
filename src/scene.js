import * as THREE from "three";
import { orbitOffset, TURN_DURATION_MS } from "./camera-motion.js?v=10";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { SIZE, STOPS, MATERIALS, keyOf, protectedTile, inside, occupiedCells, calculateRoute, bindingMarkerIds, bindingPool } from "./logic.js?v=10";

const paper = 0xe7d7ae, charcoal = 0x17243a, darkInk = 0x272443;
const box = (w,h,d,col) => new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:col,roughness:.86}));
const cylinder = (r1,r2,h,color,segments=8) => new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),new THREE.MeshStandardMaterial({color,roughness:.7}));
const cone = (r,h,color,n=4) => new THREE.Mesh(new THREE.ConeGeometry(r,h,n),new THREE.MeshStandardMaterial({color,roughness:.68}));
const sphere = (r,col) => new THREE.Mesh(new THREE.SphereGeometry(r,10,8),new THREE.MeshStandardMaterial({color:col,roughness:.45}));
const group = () => new THREE.Group();
function labelTexture(text) {
  const canvas=document.createElement("canvas");canvas.width=192;canvas.height=192;
  const ctx=canvas.getContext("2d");
  ctx.beginPath();ctx.arc(96,96,78,0,Math.PI*2);ctx.fillStyle="#b4584e";ctx.fill();
  ctx.lineWidth=10;ctx.strokeStyle="#f8db9d";ctx.stroke();
  ctx.fillStyle="#fff0d5";ctx.font="bold 76px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText(text,96,102);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
// A small camera-facing crafting rune, rendered above an eligible defender.
function bindRuneTexture() {
  const canvas=document.createElement("canvas");canvas.width=128;canvas.height=128;
  const ctx=canvas.getContext("2d");
  const glow=ctx.createRadialGradient(64,64,12,64,64,62);
  glow.addColorStop(0,"#f8d27d80");glow.addColorStop(1,"#f8d27d00");
  ctx.fillStyle=glow;ctx.fillRect(0,0,128,128);
  ctx.beginPath();ctx.arc(64,64,40,0,Math.PI*2);ctx.fillStyle="#403321";ctx.fill();
  ctx.lineWidth=5;ctx.strokeStyle="#ffe5a2";ctx.stroke();
  // Interlocking diamonds indicate a compatible combination.
  ctx.lineJoin="round";ctx.lineWidth=6;ctx.strokeStyle="#ffe5a2";
  for(const x of [51,77]) {
    ctx.beginPath();ctx.moveTo(x,43);ctx.lineTo(x+21,64);ctx.lineTo(x,85);ctx.lineTo(x-21,64);ctx.closePath();ctx.stroke();
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
function makeWall() {
  const g=group();const block=box(.89,.52,.89,0xe5d4a9);block.position.y=.29;g.add(block);
  const roof=cone(.59,.32,0xf6e7c6,4);roof.rotation.y=Math.PI/4;roof.position.y=.71;g.add(roof);
  const strip=box(.9,.03,.9,0xb0a083);strip.position.y=.54;g.add(strip);
  return g;
}
function makeTower(t) {
  const g=group(),type=t.type, color=t.color??MATERIALS[type]?.color??0xd7b66e;
  const plinth=cylinder(.40,.45,.22,0x6e6863,6);plinth.position.y=.14;g.add(plinth);
  const edge=cylinder(.34,.38,.06,0xd4b574,8);edge.position.y=.29;g.add(edge);
  if(t.crafted) {
    const tower=cylinder(.28,.34,.54,0xf2dfb2,6);tower.position.y=.57;g.add(tower);
    const upper=cone(.43,.54,color,5);upper.position.y=1.09;g.add(upper);
    const orb=sphere(.16,0xffedd2);orb.position.y=1.43;g.add(orb);
  } else if(type==="paper") {
    const c=cone(.37,.79,color,3);c.rotation.z=.17;c.position.y=.72;g.add(c);
    const page=box(.52,.025,.4,0xfff0cd);page.rotation.y=.6;page.position.y=.38;g.add(page);
  } else if(type==="ink") {
    const bottle=cylinder(.28,.32,.53,0x343454,7);bottle.position.y=.59;g.add(bottle);
    const lip=cylinder(.23,.23,.10,0xbfac8c);lip.position.y=.88;g.add(lip);
    const drop=sphere(.2,0x7861bb);drop.position.y=1.06;g.add(drop);
  } else if(type==="ember") {
    const brazier=cylinder(.31,.25,.18,0xa87d54);brazier.position.y=.42;g.add(brazier);
    const flame=cone(.27,.62,color,5);flame.position.y=.79;g.add(flame);
    const inner=cone(.12,.39,0xffefad,5);inner.position.y=.79;g.add(inner);
  } else if(type==="wax") {
    const seal=cylinder(.31,.31,.34,color,10);seal.position.y=.56;g.add(seal);
    const stamp=cone(.22,.22,0xe6ac88,6);stamp.position.y=.85;g.add(stamp);
  } else if(type==="compass") {
    const disk=cylinder(.32,.32,.12,color,12);disk.position.y=.57;g.add(disk);
    const needle=cone(.16,.53,0x46372e,3);needle.rotation.z=Math.PI/2;needle.position.y=.65;g.add(needle);
    const post=cylinder(.05,.05,.35,0xc8b590);post.position.y=.43;g.add(post);
  } else if(type==="thread") {
    const spindle=cylinder(.16,.16,.53,0xb49e72);spindle.position.y=.61;g.add(spindle);
    const reel=cylinder(.26,.26,.34,color,12);reel.position.y=.6;g.add(reel);
    for(const y of [.39,.82]) {const rim=cylinder(.3,.3,.06,0xdac7a4);rim.position.y=y;g.add(rim);}
  } else if(type==="glass") {
    const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.42),new THREE.MeshStandardMaterial({color,metalness:.15,roughness:.2,transparent:true,opacity:.87}));
    crystal.position.y=.72;g.add(crystal);
  } else if(type==="feather") {
    const shaft=box(.05,.80,.05,0xf7e6d9);shaft.position.y=.7;shaft.rotation.z=.3;g.add(shaft);
    const plume=cone(.19,.58,color,3);plume.rotation.z=-.32;plume.position.set(-.11,1.0,0);g.add(plume);
  }
  if(t.temp) {const halo=cylinder(.49,.49,.025,0x8eb8bd,16);halo.position.y=.06;g.add(halo);}
  return g;
}
function makeEnemy() {
  const g=group();
  const body=sphere(.30,darkInk);body.position.y=.31;g.add(body);
  for(const dx of [-.12,.12]) {const eye=sphere(.055,0xf1c0f4);eye.position.set(dx,.38,-.24);g.add(eye);}
  const bar=box(.64,.045,.055,0x66d9a6);bar.position.y=.8;g.add(bar);g.userData.healthBar=bar;
  return g;
}
function disposeChildren(g) {
  for(const child of [...g.children]) {
    g.remove(child);child.traverse(o=>{if(o.isMesh||o.isLine){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});
  }
}

export class AtlasScene {
  constructor(canvas,onTile,onTick) {
    this.canvas=canvas;this.onTile=onTile;this.onTick=onTick;this.game=null;
    this.orbit=null;this.turnQueue=0;this.savedControlState=null;
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x202c39);
    this.scene.fog=new THREE.Fog(0x202c39,45,90);
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.camera=new THREE.OrthographicCamera(-18,18,12,-12,.1,150);
    this.camera.position.set(23,30,23);this.camera.lookAt(0,0,0);
    this.controls=new OrbitControls(this.camera,canvas);
    this.controls.target.set(0,0,0);this.controls.enableRotate=false;
    this.controls.enableDamping=true;this.controls.dampingFactor=.08;this.controls.minZoom=.55;this.controls.maxZoom=3.8;
    this.controls.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};
    this.controls.touches={ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_PAN};
    this.controls.screenSpacePanning=true;
    this.controls.update();
    this.scene.add(new THREE.HemisphereLight(0xfff5df,0x536078,2));
    const sun=new THREE.DirectionalLight(0xffe5b7,2.6);sun.position.set(-9,24,12);this.scene.add(sun);
    const ground=box(18.1,.65,18.1,0x726453);ground.position.y=-.54;this.scene.add(ground);
    const top=box(17.45,.18,17.45,0xc9b58e);top.position.y=-.19;this.scene.add(top);
    const geo=new THREE.BoxGeometry(.98,.10,.98);
    const mats=[0xe9dcb9,0xe6d7b1,0xe0d0a7].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
    const protectedMat=new THREE.MeshStandardMaterial({color:0xf2dbad,roughness:1});
    for(let x=0;x<SIZE;x++) for(let z=0;z<SIZE;z++){
      const tile=new THREE.Mesh(geo, protectedTile(x,z)?protectedMat:mats[(x+z)%3]);
      tile.position.set(x-8,0,z-8);this.scene.add(tile);
    }
    this.markers=group();this.scene.add(this.markers);
    STOPS.forEach((p,i)=>{
      const g=group();
      const plinth=cylinder(.48,.5,.12,0x9c544a,12);plinth.position.y=.12;g.add(plinth);
      const tex=labelTexture(i===0?"S":i===STOPS.length-1?"E":String(i));
      const material=new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false});
      const sprite=new THREE.Sprite(material);sprite.position.y=.45;sprite.scale.set(.75,.75,1);g.add(sprite);
      g.position.set(p.x-8,0,p.z-8);this.markers.add(g);
    });
    this.objects=group();this.scene.add(this.objects);
    this.bindMarkers=group();this.scene.add(this.bindMarkers);
    this.bindMarkerMap=new Map();this.bindSignature="";
    this.bindTexture=bindRuneTexture();
    this.reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
    this.enemyObjects=group();this.scene.add(this.enemyObjects);this.enemyMap=new Map();
    this.mobRing=new THREE.Mesh(new THREE.RingGeometry(.35,.46,24),new THREE.MeshBasicMaterial({color:0xffdb87,side:THREE.DoubleSide}));
    this.mobRing.rotation.x=-Math.PI/2;this.mobRing.visible=false;this.scene.add(this.mobRing);
    this.fx=group();this.scene.add(this.fx);
    this.pathGroup=group();this.scene.add(this.pathGroup);
    this.showPath=true;this.previewRoute=null;this.routeKey="";
    this.hover=null;this.placementPreview=null;this.previewObjects=group();this.scene.add(this.previewObjects);
    this.hoverBox=box(.98,.035,.98,0x50e1bc);
    this.hoverBox.material.transparent=true;this.hoverBox.material.opacity=.52;this.hoverBox.position.y=.12;this.hoverBox.visible=false;this.scene.add(this.hoverBox);
    this.raycaster=new THREE.Raycaster();this.rayPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
    // A gesture is a tap only if exactly one pointer participated and never dragged.
    this.activePointers=new Map();this.tapCandidate=null;
    canvas.addEventListener("pointerdown",e=>{
      this.activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(!this.orbit&&this.activePointers.size===1&&e.button===0)
        this.tapCandidate={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
      else this.tapCandidate=null;
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener("pointermove",e=>{
      if(this.tapCandidate?.id===e.pointerId&&Math.hypot(e.clientX-this.tapCandidate.x,e.clientY-this.tapCandidate.y)>8)
        this.tapCandidate.moved=true;
    });
    const finish=(e,cancel=false)=>{
      const tap=this.tapCandidate;
      this.activePointers.delete(e.pointerId);
      this.tapCandidate=null;
      if(cancel||this.orbit||!tap||tap.id!==e.pointerId||tap.moved||this.activePointers.size>0||
        Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)return;
      // Refresh matrices after the camera controls have processed the gesture.
      this.camera.updateMatrixWorld(true);
      const tile=this.tileAt(e);this.onTile(tile?.x??null,tile?.z??null,tile?.mobId??null);
    };
    canvas.addEventListener("pointerup",e=>finish(e));
    canvas.addEventListener("pointercancel",e=>finish(e,true));
    canvas.addEventListener("lostpointercapture",e=>{this.activePointers.delete(e.pointerId);this.tapCandidate=null;});
    canvas.addEventListener("contextmenu",e=>e.preventDefault());
    this.last=performance.now();this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas.parentElement);
    this.resize();
    requestAnimationFrame(t=>this.tick(t));
  }
  resize() {
    const w=Math.max(1,this.canvas.parentElement.clientWidth),h=Math.max(1,this.canvas.parentElement.clientHeight);
    // Keep the full diamond-shaped board visible by default. Preserve the
    // user's zoom on resize; provide a little vertical room for floating HUD.
    const aspect=w/h, viewH=Math.max(22,25/aspect);
    this.camera.left=-viewH*aspect/2;this.camera.right=viewH*aspect/2;
    this.camera.top=viewH/2;this.camera.bottom=-viewH/2;
    this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);
  }
  rotate(dir) {
    if(dir!==1&&dir!==-1)return;
    if(this.orbit){
      this.turnQueue=Math.max(-4,Math.min(4,this.turnQueue+dir));
      return;
    }
    if(this.activePointers.size)return;
    // Flush any remaining pan damping before capturing the camera offset.
    this.savedControlState={enabled:this.controls.enabled,damping:this.controls.enableDamping};
    this.controls.enableDamping=false;
    this.controls.update();
    this.controls.enabled=false;
    this.tapCandidate=null;
    this.beginOrbit(dir,performance.now());
  }
  beginOrbit(dir,now) {
    const target=this.controls.target.clone();
    const start=this.camera.position.clone().sub(target);
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.orbit={target,start,dir,started:now,duration:reduced?0:TURN_DURATION_MS};
  }
  advanceOrbit(now) {
    const motion=this.orbit;
    if(!motion)return;
    const p=motion.duration===0?1:Math.min(1,Math.max(0,(now-motion.started)/motion.duration));
    const offset=orbitOffset(motion.start,motion.dir,p);
    this.camera.position.set(motion.target.x+offset.x,motion.target.y+offset.y,motion.target.z+offset.z);
    this.camera.lookAt(motion.target);
    this.camera.updateMatrixWorld(true);
    if(p===1){
      if(this.turnQueue!==0){
        const dir=Math.sign(this.turnQueue);this.turnQueue-=dir;this.beginOrbit(dir,now);
      }else this.finishOrbit();
    }
  }
  finishOrbit() {
    this.orbit=null;this.turnQueue=0;
    if(this.savedControlState){
      const state=this.savedControlState;this.savedControlState=null;
      this.controls.update();
      this.controls.enableDamping=state.damping;
      this.controls.enabled=state.enabled;
    }
  }
  resetCamera() {
    this.finishOrbit();this.tapCandidate=null;
    const damping=this.controls.enableDamping;
    this.controls.enableDamping=false;this.controls.update();
    this.controls.target.set(0,0,0);this.camera.position.set(23,30,23);
    this.camera.zoom=1;this.camera.updateProjectionMatrix();this.controls.update();
    this.controls.enableDamping=damping;
  }
  tileAt(event) {
    const rect=this.canvas.getBoundingClientRect();
    const coords=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height*2-1));
    this.camera.updateMatrixWorld(true);this.raycaster.setFromCamera(coords,this.camera);
    const targets=this.game?.phase==="combat"?this.enemyObjects.children:[...this.objects.children,...this.bindMarkers.children];
    const hit=this.raycaster.intersectObjects(targets,true)[0];
    if(hit){
      let node=hit.object;
      while(node&&node.parent!==this.enemyObjects&&node.parent!==this.objects&&node.parent!==this.bindMarkers)node=node.parent;
      if(node?.userData.mobId!=null)return {x:null,z:null,mobId:node.userData.mobId};
      if(node?.userData.tile)return node.userData.tile;
    }
    const p=new THREE.Vector3();if(!this.raycaster.ray.intersectPlane(this.rayPlane,p))return null;
    const x=Math.round(p.x+8),z=Math.round(p.z+8);return inside(x,z)?{x,z}:null;
  }
  setPlacementPreview(tile,type,valid) {
    this.placementPreview=tile?{...tile,type,valid}:null;
    this.previewRoute=tile&&valid&&this.game ? calculateRoute(this.game,keyOf(tile.x,tile.z)) : null;
    this.hover=tile;
    disposeChildren(this.previewObjects);
    this.hoverBox.visible=!!tile;
    if(tile) {
      this.hoverBox.position.set(tile.x-8,.12,tile.z-8);
      this.hoverBox.material.color.setHex(valid?0x49cda8:0xd88482);
      if(type&&valid){
        const ghost=makeTower({type,color:MATERIALS[type].color});
        ghost.position.set(tile.x-8,0,tile.z-8);
        ghost.traverse(o=>{if(o.isMesh){o.material.transparent=true;o.material.opacity=.50;o.material.depthWrite=false;}});
        this.previewObjects.add(ghost);
      }
    }
    this.updateRoute();
  }
  syncBindMarkers(game) {
    // Re-evaluate only when the crafting phase or retained roster changes.
    const pool=bindingPool(game);
    const key=game.phase+":"+pool.map(t=>t.id+","+t.type+","+t.x+","+t.z).join("|")+":selected:"+game.selectedTowers.join(",");
    if(key===this.bindSignature)return;
    this.bindSignature=key;
    const ids=bindingMarkerIds(game);
    for(const [id,marker] of this.bindMarkerMap){
      if(ids.has(id))continue;
      this.bindMarkers.remove(marker);marker.material.dispose();this.bindMarkerMap.delete(id);
    }
    for(const tower of pool){
      if(!ids.has(tower.id))continue;
      let marker=this.bindMarkerMap.get(tower.id);
      if(!marker){
        marker=new THREE.Sprite(new THREE.SpriteMaterial({map:this.bindTexture,transparent:true,depthTest:false,depthWrite:false}));
        marker.renderOrder=5;
        this.bindMarkers.add(marker);this.bindMarkerMap.set(tower.id,marker);
      }
      marker.userData.tile={x:tower.x,z:tower.z};
      marker.userData.baseY=tower.crafted?2.05:1.67;
      marker.userData.phase=tower.id*.7;
      marker.position.set(tower.x-8,marker.userData.baseY,tower.z-8);
      marker.scale.setScalar(.88);
    }
  }
  animateBindMarkers(time) {
    const reduced=this.reducedMotion.matches;
    for(const marker of this.bindMarkerMap.values()){
      const pulse=reduced?0:Math.sin(time*.0045+marker.userData.phase);
      marker.position.y=marker.userData.baseY+.10*pulse;
      marker.scale.setScalar(.88+.075*pulse);
      marker.material.opacity=reduced?1:.89+.11*pulse;
    }
  }
  attach(game) {
    this.game=game;this.signature="";this.bindSignature="";
    for(const marker of this.bindMarkerMap.values()){this.bindMarkers.remove(marker);marker.material.dispose();}
    this.bindMarkerMap.clear();this.setPlacementPreview(null);this.update(game);
  }
  update(game) {
    this.game=game;this.syncBindMarkers(game);
    const signature=JSON.stringify({walls:[...game.walls].sort(),towers:game.towers.map(t=>[t.id,t.type,t.x,t.z]),placements:game.placements.map(t=>t.id),selected:game.selectedTowers,keeper:game.selectedPlaced,inspected:game.inspectedTile});
    if(this.signature!==signature) {
      this.signature=signature;disposeChildren(this.objects);
      const inspected=game.inspectedTile;
      const ringFor=obj=>{
        const ring=new THREE.Mesh(new THREE.RingGeometry(.44,.56,24),new THREE.MeshBasicMaterial({color:0xffd47a,side:THREE.DoubleSide}));
        ring.rotation.x=-Math.PI/2;ring.position.y=.075;obj.add(ring);
      };
      for(const k of game.walls){const [x,z]=k.split(",").map(Number),obj=makeWall();obj.position.set(x-8,.04,z-8);obj.userData.tile={x,z};
        if(inspected?.x===x&&inspected?.z===z)ringFor(obj);this.objects.add(obj);}
      for(const t of [...game.towers,...game.placements.map(p=>({...p,color:p.color??MATERIALS[p.type]?.color,temp:true}))]) {
        const obj=makeTower(t);obj.position.set(t.x-8,0,t.z-8);
        obj.userData.id=t.id;obj.userData.tile={x:t.x,z:t.z};
        if(game.selectedTowers.includes(t.id)||game.selectedPlaced===t.id||(inspected?.x===t.x&&inspected?.z===t.z))ringFor(obj);
        this.objects.add(obj);
      }
    }
    for(const e of game.enemies) {
      if(!this.enemyMap.has(e.id)){const obj=makeEnemy();obj.userData.mobId=e.id;this.enemyMap.set(e.id,obj);this.enemyObjects.add(obj);}
      const visual=this.enemyMap.get(e.id);visual.position.set(e.x-8,.10,e.z-8);
      visual.userData.healthBar.scale.x=Math.max(0,e.hp/e.maxHp);
    }
    for(const [id,obj] of [...this.enemyMap])if(!game.enemies.some(e=>e.id===id)){
      this.enemyObjects.remove(obj);this.enemyMap.delete(id);
      obj.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
    }
    const mob=game.phase==="combat"?(game.enemies.find(e=>e.id===game.inspectedMob)||
      game.enemies.reduce((best,e)=>!best||e.progress>best.progress?e:best,null)):null;
    this.mobRing.visible=!!mob;
    if(mob)this.mobRing.position.set(mob.x-8,.12,mob.z-8);
    disposeChildren(this.fx);
    for(const shot of game.shots){
      const a=new THREE.Vector3(shot.from.x-8,.85,shot.from.z-8),b=new THREE.Vector3(shot.to.x-8,.35,shot.to.z-8);
      const geo=new THREE.BufferGeometry().setFromPoints([a,b]);
      const fx=new THREE.Line(geo,new THREE.LineBasicMaterial({color:shot.color,transparent:true,opacity:shot.ttl/.16}));
      this.fx.add(fx);
    }
    this.updateRoute();
  }
  updateRoute() {
    if(!this.game)return;
    const g=this.game,pending=this.placementPreview;
    const preview=pending?.valid&&g.phase==="place" ? this.previewRoute : null;
    const route=preview??g.route;
    const key=(this.showPath?"on":"off")+":"+(preview?"preview":"normal")+":"+(route??[]).map(p=>p.x+","+p.z).join("|");
    if(key===this.routeKey)return;
    this.routeKey=key;disposeChildren(this.pathGroup);
    if(!this.showPath||!route?.length)return;
    const vertices=route.map(p=>new THREE.Vector3(p.x-8,.145,p.z-8));
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(vertices),
      new THREE.LineBasicMaterial({color:preview?0x6ccdbf:0xecc47a,transparent:true,opacity:.85}));
    this.pathGroup.add(line);
  }
  tick(t) {
    const dt=Math.min(.1,(t-this.last)/1000||0);this.last=t;
    if(this.onTick)this.onTick(dt);
    if(this.orbit)this.advanceOrbit(t);else this.controls.update();
    this.animateBindMarkers(t);
    this.renderer.render(this.scene,this.camera);
    requestAnimationFrame(time=>this.tick(time));
  }
}
