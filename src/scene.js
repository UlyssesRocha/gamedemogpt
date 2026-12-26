import {evolutionPortrait} from "./evolution-art.js?v=painted2";
import {crownTower,animateCrown} from "./signature-art.js?v=illumination1";
import {portraitTile} from "./tower-atlas.js?v=painted2";
import { poseInk, inkModels } from "./ink-models.js?v=inkskills1";
import { lightAtlas, boardShadows } from "./atelier.js";
import { WorldCorruption } from "./corruption-art.js?v=parchment-floor1";
import { MAX_PURITY, stainPoint, stainSlot } from "./corruption-rules.js?v=inkskills1";
import * as THREE from "three";
import { makeInkRoute } from "./ink-art.js?v=32";
import { makeFloatingAtlas } from "./atlas-art.js?v=atelier1";
import { makeWritingDesk } from "./desk-art.js?v=atelier1";
import { makeTileHighlights } from "./tile-highlights.js?v=parchment-floor1";
import { animateWallFlames, makeParchmentWall, makeTowerFoundation } from "./wall-art.js?v=sealwall1";
import { makeChapterSeal, resetChapterSeal, animateChapterSeal } from "./seal-art.js?v=wax4";
import { towerIdentity } from "./tower-identity.js?v=illumination1";
import { AttackEffects, prepareTowerMotion, animateTower } from "./combat-art.js?v=illumination1";
import { makeMob, animateMob } from "./mob-art.js?v=rush1";
import { updateMobOverhead } from "./mob-overhead.js?v=inkskills1";
import { MobLifecycle } from "./mob-lifecycle.js?v=inkskills1";
import { MobInkTrails } from "./mob-ink-trails.js?v=rush1";
import { makeAtlasTower } from "./tower-art.js?v=illumination1";
import { orbitOffset, TURN_DURATION_MS } from "./camera-motion.js?v=17";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { SIZE, STOPS, MATERIALS, keyOf, protectedTile, inside, occupiedCells, calculateRoute, bindingMarkerGroups, bindingPool, rangeCells, elementInfo, inAttackRange, checkpointIndices, checkpointStates } from "./logic.js?v=illumination1";

const paper = 0xe7d7ae, charcoal = 0x17243a, darkInk = 0x272443;
const box = (w,h,d,col) => new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:col,roughness:.86}));
const cylinder = (r1,r2,h,color,segments=8) => new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),new THREE.MeshStandardMaterial({color,roughness:.7}));
const cone = (r,h,color,n=4) => new THREE.Mesh(new THREE.ConeGeometry(r,h,n),new THREE.MeshStandardMaterial({color,roughness:.68}));
const sphere = (r,col) => new THREE.Mesh(new THREE.SphereGeometry(r,10,8),new THREE.MeshStandardMaterial({color:col,roughness:.45}));
const group = () => new THREE.Group();
// A small camera-facing crafting rune, rendered above an eligible defender.
const bindSheets=new Map();
const badgeOverlays=new Map();
function badgeOverlay(portrait){
  if(!badgeOverlays.has(portrait.url)){
    const image=new Image();
    image.src=portrait.url;
    badgeOverlays.set(portrait.url,image);
  }
  return badgeOverlays.get(portrait.url);
}
function bindRuneTexture({result,upgrade,second,more,kept}) {
  if(kept){
    const canvas=document.createElement("canvas");
    canvas.width=256;canvas.height=96;
    const ctx=canvas.getContext("2d");
    ctx.beginPath();ctx.roundRect(4,4,248,74,26);
    ctx.fillStyle="#093c39";ctx.fill();
    ctx.lineWidth=6;ctx.strokeStyle="#ffdc87";ctx.stroke();
    ctx.fillStyle="#ffdc87";ctx.beginPath();ctx.moveTo(111,77);
    ctx.lineTo(128,96);ctx.lineTo(145,77);ctx.fill();
    ctx.font="bold 54px Georgia, serif";ctx.textAlign="center";
    ctx.fillStyle="#fff1bd";ctx.fillText("✓ Kept",128,59);
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    return texture;
  }
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=160;
  const ctx=canvas.getContext("2d");
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  function disc(x,y,r,edge,fill){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=5;ctx.strokeStyle=edge;ctx.stroke();
  }
  function badge(id,isUpgrade,x,y,r,edge){
    const info=elementInfo(id),tile=portraitTile(info),sheet=bindSheets.get(tile?.url);
    const ring=info.sig?"#ffd570":isUpgrade?"#62e3df":edge;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(r/57,r/57);
    ctx.translate(-80,-80);
    disc(80,80,57,ring,"#101932");
    if(isUpgrade){
      ctx.strokeStyle=ring;ctx.lineWidth=10;ctx.lineJoin=ctx.lineCap="round";
      for(const y of [72,98]){
        ctx.beginPath();ctx.moveTo(57,y);ctx.lineTo(80,y-18);ctx.lineTo(103,y);ctx.stroke();
      }
    }else if(sheet?.naturalWidth){
      const w=sheet.naturalWidth/tile.columns,h=sheet.naturalHeight/tile.rows;
      ctx.save();ctx.beginPath();ctx.arc(80,80,54,0,Math.PI*2);ctx.clip();
      ctx.globalCompositeOperation="screen";
      const portrait=evolutionPortrait(info);
      const size=108*(portrait?.scale??1);
      ctx.drawImage(sheet,tile.x*w,tile.y*h,w,h,80-size/2,80-size/2,size,size);
      if(portrait){
        const overlay=badgeOverlay(portrait);
        if(overlay.naturalWidth)ctx.drawImage(overlay,26,26,108,108);
      }
      ctx.restore();
    }else{
      ctx.fillStyle=ring;ctx.font="bold 54px Georgia";ctx.textAlign="center";
      ctx.fillText(towerIdentity(id,info).glyph??info.name[0],80,98);
    }
    ctx.restore();
  }
  function paint(){
    ctx.clearRect(0,0,160,160);
    if(second){
      badge(second,!!MATERIALS[second],109,51,46,"#d7a8ff");
      badge(result,upgrade,58,99,53,"#f6ce83");
    }else badge(result,upgrade,80,80,57,"#f6ce83");
    if(more){
      disc(124,119,22,"#ffe7b2","#503565");
      ctx.fillStyle="#fff7dc";ctx.fillRect(112,116,24,6);ctx.fillRect(121,107,6,24);
    }
    texture.needsUpdate=true;
  }
  // A refinement can share its marker with a crafted result on either sheet.
  const images=new Set();
  for(const id of [result,second]){
    if(!id||MATERIALS[id])continue;
    const info=elementInfo(id),tile=portraitTile(info);
    if(tile){
      if(!bindSheets.has(tile.url)){
        const image=new Image();
        image.src=tile.url;
        bindSheets.set(tile.url,image);
      }
      images.add(bindSheets.get(tile.url));
    }
    const portrait=evolutionPortrait(info);
    if(portrait)images.add(badgeOverlay(portrait));
  }
  for(const image of images)if(!image.complete){
    image.addEventListener("load",paint,{once:true});
    texture.addEventListener("dispose",()=>image.removeEventListener("load",paint));
  }
  paint();
  return texture;
}
function makeTower(t) {
  return makeAtlasTower({...t,color:t.color??MATERIALS[t.type]?.color});
}
function disposeChildren(g) {
  for(const child of [...g.children]) {
    g.remove(child);child.traverse(o=>{if(o.isSprite&&o.userData.gradeLabel){o.material.map.dispose();o.material.dispose();}if(o.isMesh||o.isLine){o.geometry?.dispose();o.userData.ownedTexture?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});
  }
}

// Soft world-space contact shadow follows the atlas through pan, zoom and turns.
function makeDeskContactShadow(size) {
  const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext("2d");
  ctx.shadowColor="rgba(28,14,8,.78)";ctx.shadowBlur=24;
  ctx.fillStyle="rgba(28,14,8,.38)";ctx.fillRect(37,37,182,182);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(size+6,size+6),
    new THREE.MeshBasicMaterial({map:texture,transparent:true,opacity:.78,depthWrite:false,fog:false,toneMapped:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(.12,-1.34,.18);
  return mesh;
}

export class AtlasScene {
  constructor(canvas,onTile,onTick,embedded=null) {
    this.canvas=canvas;this.onTile=onTile;this.onTick=onTick;this.game=null;
    this.orbit=null;this.turnQueue=0;this.savedControlState=null;
    this.embedded=!!embedded;
    if(embedded){this.scene=embedded.root;this.renderer=embedded.renderer;this.camera=embedded.camera;this.controls=embedded.controls;this.desk={animate(){}};}
    else{
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x24150e);
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,matchMedia("(pointer: coarse)").matches?1.5:2));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.camera=new THREE.OrthographicCamera(-18,18,12,-12,.1,150);
    this.camera.position.set(23,30,23);this.camera.lookAt(0,0,0);
    this.controls=new OrbitControls(this.camera,canvas);
    this.controls.target.set(0,0,0);this.controls.enableRotate=false;
    this.controls.enableDamping=true;this.controls.dampingFactor=.08;this.controls.minZoom=.85;this.controls.maxZoom=3.8;
    this.controls.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};
    this.controls.touches={ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_PAN};
    this.controls.screenSpacePanning=true;
    this.controls.update();
    lightAtlas(this.scene);
    this.desk=makeWritingDesk();this.scene.add(this.desk.root);
    }
    const atlas=embedded?.atlas?{root:embedded.atlas.root.clone()}:makeFloatingAtlas(SIZE);this.atlas=atlas;
    if(!embedded?.atlas)atlas.root.add(makeDeskContactShadow(SIZE));
    this.scene.add(atlas.root);this.corruption=new WorldCorruption(this.scene,SIZE);this.impacts=0;
    this.markers=group();this.scene.add(this.markers);
    this.goldTrail=group();this.goldTrail.visible=false;this.scene.add(this.goldTrail);
    const stroke=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    // A 2.4-tile stroke overlaps at most four route edges.
    for(let i=0;i<4;i++){
      const piece=new THREE.Mesh(stroke,new THREE.MeshBasicMaterial({
        color:0xffcf67,transparent:true,depthWrite:false,toneMapped:false
      }));
      piece.renderOrder=3;this.goldTrail.add(piece);
    }
    this.sealRoute=null;this.sealIndices=[];this.sealWave=null;
    this.scrollRitual=null;this.scrollObjects=group();this.scene.add(this.scrollObjects);
    STOPS.forEach((p,i)=>{
      const g=makeChapterSeal(i);g.position.set(p.x-8,0,p.z-8);this.markers.add(g);
    });
    this.shadows=boardShadows(SIZE);this.scene.add(this.shadows.mesh);
    this.objects=group();this.scene.add(this.objects);this.towerObjects=new Map();this.powerVisuals=group();this.scene.add(this.powerVisuals);this.powerVisualMap=new Map();
    this.bindMarkers=group();this.scene.add(this.bindMarkers);
    this.bindMarkerMap=new Map();this.bindSignature="";

    this.reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
    this.enemyObjects=group();this.scene.add(this.enemyObjects);this.enemyMap=new Map();
    this.mobInk=new MobInkTrails(SIZE);this.scene.add(this.mobInk.mesh);
    this.mobLifecycle=new MobLifecycle(this.scene,this.mobInk);
    this.mobRing=new THREE.Mesh(new THREE.RingGeometry(.35,.46,24),new THREE.MeshBasicMaterial({color:0xffdb87,side:THREE.DoubleSide}));
    this.mobRing.rotation.x=-Math.PI/2;this.mobRing.visible=false;this.scene.add(this.mobRing);
    this.fx=group();this.scene.add(this.fx);this.attacks=new AttackEffects(this.fx);
    this.pathGroup=group();this.scene.add(this.pathGroup);
    this.rangeGroup=group();this.scene.add(this.rangeGroup);this.rangeKey=null;
    this.showPath=true;this.previewRoute=null;this.routeKey="";
    this.hover=null;this.placementPreview=null;this.previewObjects=group();this.scene.add(this.previewObjects);
    this.tileHighlights=makeTileHighlights();this.scene.add(this.tileHighlights.root);
    this.raycaster=new THREE.Raycaster();this.rayPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-.05);
    // A gesture is a tap only if exactly one pointer participated and never dragged.
    this.activePointers=new Map();this.tapCandidate=null;
    if(!embedded){
    canvas.addEventListener("pointerdown",e=>{
      this.tileHighlights.hover(null);
      this.activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(!this.orbit&&this.activePointers.size===1&&e.button===0)
        this.tapCandidate={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
      else this.tapCandidate=null;
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener("pointermove",e=>{
      if(this.tapCandidate?.id===e.pointerId&&Math.hypot(e.clientX-this.tapCandidate.x,e.clientY-this.tapCandidate.y)>8)
        this.tapCandidate.moved=true;
      if(e.pointerType==="mouse"&&!this.activePointers.size&&!this.orbit&&this.game?.phase==="place"){
        const t=this.tileAt(e),p=this.placementPreview;
        this.tileHighlights.hover(t&&t.x!=null&&(!p||p.x!==t.x||p.z!==t.z)?t:null);
      }
    });
    canvas.addEventListener("pointerleave",()=>this.tileHighlights.hover(null));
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
    }else this.last=performance.now();
  }
  // Rotate each neighbour around the shared entrance. The local origin and
  // raycaster stay unchanged so only the foreground maze accepts input.
  shareTable(colors){
    if(this.neighbours)return;
    const corner=8.92;
    this.desk.root.position.set(-corner,0,-corner);
    for(const prop of this.desk.root.children.slice(1))prop.visible=false;
    this.controls.minZoom=.32;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));
    const pool=this.markers.children[0];
    pool.scale.set(2.37,1,2.37);
    pool.position.set(-corner-1.185,.13,-corner-1.185);
    this.neighbours=[1,2,3].map(turn=>{
      const root=group();
      root.rotation.y=turn*Math.PI/2;
      root.position.set(corner,0,corner).applyAxisAngle(new THREE.Vector3(0,1,0),root.rotation.y);
      root.position.add(new THREE.Vector3(-corner,0,-corner));
      this.scene.add(root);
      const view=new AtlasScene(this.canvas,null,null,{root,atlas:this.atlas,renderer:this.renderer,camera:this.camera,controls:this.controls});
      view.sharedPool=pool;
      return view;
    });
    [this,...this.neighbours].forEach((view,index)=>view.tintMaze(colors[index]));
    this.overview();
  }
  tintMaze(hex){
    const tint=new THREE.Color(hex);
    // Tint both the tile faces and their translucent cartography. Keep the
    // same wash for every viewer, with a small correction for yellow paper.
    const wash=new THREE.Color(0xffffff).lerp(tint,.30);
    wash.b*=1+.18*tint.b;
    const floor=this.atlas.root.children.find(child=>child.children.some(m=>m.isInstancedMesh));

    const tinted=new Map();
    floor?.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.material.map)return;
      const source=mesh.material;
      if(!tinted.has(source)){
        const face=source.clone();
        face.color.multiply(wash);
        face.emissive.copy(tint).multiplyScalar(.045);
        tinted.set(source,face);
      }
      mesh.material=tinted.get(source);
    });
    // A narrow enamel inlay on the gilded margin stays clear of playable tiles.
    const edge=SIZE/2+.18;
    const frame=new THREE.Shape();
    frame.moveTo(-edge,-edge);frame.lineTo(-edge,edge);frame.lineTo(edge,edge);
    frame.lineTo(edge,-edge);frame.closePath();
    const hole=new THREE.Path(),r=edge-.105;
    hole.moveTo(-r,-r);hole.lineTo(r,-r);hole.lineTo(r,r);hole.lineTo(-r,r);hole.closePath();
    frame.holes.push(hole);
    const inlay=new THREE.Mesh(new THREE.ShapeGeometry(frame),new THREE.MeshBasicMaterial({color:tint,toneMapped:false}));
    inlay.rotation.x=-Math.PI/2;
    inlay.position.y=.045;
    this.atlas.root.add(inlay);
  }
  overview(){
    this.resetCamera();
    const offset=new THREE.Vector3(-6.45,0,-6.45);
    this.camera.position.add(offset);this.controls.target.add(offset);
    this.camera.zoom=Math.min((this.camera.right-this.camera.left)/52,(this.camera.top-this.camera.bottom)/44);
    this.camera.updateProjectionMatrix();this.controls.update();
  }
  resize() {
    const w=Math.max(1,this.canvas.parentElement.clientWidth),h=Math.max(1,this.canvas.parentElement.clientHeight);
    // Keep the full diamond-shaped board visible by default. Preserve the
    // user's zoom on resize; provide a little vertical room for floating HUD.
    const aspect=w/h, viewH=Math.max(23.5,27/aspect);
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
    const targets=this.game?.phase==="combat"?[...this.enemyObjects.children,...this.towerObjects.values()]:[...this.objects.children,...this.bindMarkers.children];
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
    this.placementPreview=tile?{...tile,valid}:null;
    this.previewRoute=tile&&valid&&this.game ? calculateRoute(this.game,keyOf(tile.x,tile.z)) : null;
    this.hover=tile;
    disposeChildren(this.previewObjects);
    this.tileHighlights.preview(tile,valid);
    this.updateRoute();this.updateRange();
  }
  syncBindMarkers(game) {
    // Re-evaluate only when the crafting phase or retained roster changes.
    const pool=bindingPool(game);
    const key=game.phase+":"+game.firstKeeperId+":"+pool.map(t=>t.id+","+t.type+","+t.x+","+t.z).join("|")+":selected:"+game.selectedTowers.join(",");
    if(key===this.bindSignature)return;
    this.bindSignature=key;
    const hints=bindingMarkerGroups(game);
    if(game.firstKeeperId!=null)hints.set(game.firstKeeperId,{kept:true});
    for(const [id,marker] of this.bindMarkerMap){
      if(hints.has(id))continue;
      this.bindMarkers.remove(marker);marker.material.map.dispose();marker.material.dispose();this.bindMarkerMap.delete(id);
    }
    for(const tower of pool){
      const hint=hints.get(tower.id);if(!hint)continue;
      const hintKey=JSON.stringify(hint);
      let marker=this.bindMarkerMap.get(tower.id);
      if(!marker){
        marker=new THREE.Sprite(new THREE.SpriteMaterial({map:bindRuneTexture(hint),transparent:true,depthTest:false,depthWrite:false}));
        marker.renderOrder=5;
        this.bindMarkers.add(marker);this.bindMarkerMap.set(tower.id,marker);
      }else if(marker.userData.hintKey!==hintKey){
        marker.material.map.dispose();marker.material.map=bindRuneTexture(hint);marker.material.needsUpdate=true;
      }
      marker.userData.hintKey=hintKey;
      marker.userData.tile={x:tower.x,z:tower.z};
      marker.userData.baseY=tower.stage>=2?2.65:tower.crafted?2.05:1.92;
      marker.userData.phase=tower.id*.7;
      marker.position.set(tower.x-8,marker.userData.baseY,tower.z-8);
      marker.userData.kept=!!hint.kept;
      marker.renderOrder=hint.kept?8:5;
      marker.material.opacity=1;
      if(hint.kept)marker.scale.set(1.68,.63,1);
      else marker.scale.setScalar(.88);
    }
  }
  animateBindMarkers(time) {
    const reduced=this.reducedMotion.matches;
    for(const marker of this.bindMarkerMap.values()){
      if(marker.userData.kept)continue;
      const pulse=reduced?0:Math.sin(time*.0045+marker.userData.phase);
      marker.position.y=marker.userData.baseY+.10*pulse;
      marker.scale.setScalar(.88+.075*pulse);
      marker.material.opacity=reduced?1:.89+.11*pulse;
    }
  }
  attach(game) {
    disposeChildren(this.scrollObjects);this.scrollRitual=null;
    this.markers.children.forEach((m,i)=>{m.visible=i===0||i===6||!["select","attune"].includes(game.phase);});
    if(this.sharedPool)this.markers.children[0].visible=false;
    this.game=game;this.signature="";this.bindSignature="";this.rangeKey=null;this.attacks.clear();this.mobInk.clear();this.mobLifecycle.clear();this.corruption.reset();this.impacts=0;for(const m of this.markers.children)m.userData.endpoint?.reset();
    this.sealRoute=null;this.sealWave=null;for(const seal of this.markers.children)resetChapterSeal(seal);
    disposeChildren(this.enemyObjects);this.enemyMap.clear();
    for(const marker of this.bindMarkerMap.values()){this.bindMarkers.remove(marker);marker.material.map.dispose();marker.material.dispose();}
    this.bindMarkerMap.clear();this.setPlacementPreview(null);this.update(game);
  }
  update(game) {
    this.game=game;if(!game.remote)this.syncBindMarkers(game);
    // Floor seams are part of the parchment geometry; no separate grid material.
    this.tileHighlights.selection(game.inspectedTile);
    if(game.phase!=="place")this.tileHighlights.hover(null);
    const piece=t=>[t.id,t.type,t.x,t.z];
    const signature=JSON.stringify([[...game.walls].sort(),game.towers.map(piece),game.placements.map(piece)]);
    const highlightKey=JSON.stringify([game.selectedTowers,game.recipeHighlightIds,game.selectedPlaced,game.inspectedTile,game.bindingMoveSites]);
    if(this.signature!==signature) {
      const previousMotion=new Map([...this.towerObjects].map(([id,obj])=>[id,{firedAt:obj.userData.firedAt,lastTarget:obj.userData.lastTarget,motionYaw:obj.userData.motionYaw,boundAt:obj.userData.boundAt,castSequence:obj.userData.castSequence,castRadius:obj.userData.castRadius,summonCount:obj.userData.summonCount}]));
      this.signature=signature;disposeChildren(this.objects);this.towerObjects.clear();
      this.highlightKey=null;
      // Use exactly the cells blocked by the pathfinder, including new draws.
      const mazeCells=occupiedCells(game);
      for(const k of game.walls){const [x,z]=k.split(",").map(Number),obj=makeParchmentWall(mazeCells,x,z,game.walls);obj.position.set(x-8,.05,z-8);obj.userData.tile={x,z};
        this.objects.add(obj);}
      for(const t of [...game.towers,...game.placements.map(p=>({...p,color:p.color??MATERIALS[p.type]?.color,temp:true}))]) {
        const obj=makeTower(t);if(t.sig)crownTower(obj,t);obj.position.set(t.x-8,0,t.z-8);
        // The foundation is static and stays in this tower's logical tile.
        const foundation=makeTowerFoundation(mazeCells,game.walls,t.x,t.z);
        if(foundation.children.length)obj.add(foundation);
        if(!t.crafted){const canvas=document.createElement("canvas");canvas.width=64;canvas.height=64;const ctx=canvas.getContext("2d");ctx.fillStyle="#352b20";ctx.beginPath();ctx.arc(32,32,26,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#d6b770";ctx.lineWidth=3;ctx.stroke();ctx.font="bold 35px sans-serif";ctx.fillStyle="#fff0bf";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(t.grade??1),32,33);const texture=new THREE.CanvasTexture(canvas);const label=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));label.position.set(.32,.46,.30);label.scale.set(.29,.29,1);label.userData.gradeLabel=true;obj.add(label);}
 obj.userData.id=t.id;obj.userData.tile={x:t.x,z:t.z};prepareTowerMotion(obj);if(previousMotion.has(t.id))Object.assign(obj.userData,previousMotion.get(t.id));this.towerObjects.set(t.id,obj);
        obj.userData.ringHeight=foundation.children.length?.175:.075;
        this.objects.add(obj);
      }
      this.shadows.sync(this.objects,this.embedded?this.scene.rotation.y:0);
    }
    // Keep the model, its animation state and GPU buffers when only selection changes.
    if(this.highlightKey!==highlightKey){
      this.highlightKey=highlightKey;
      const selected=new Set([...game.selectedTowers,...(game.recipeHighlightIds??[]),game.selectedPlaced]);
      const at=game.inspectedTile;
      for(const obj of this.objects.children){
        const {tile,id,ringHeight}=obj.userData;
        const matches=t=>t?.x===tile.x&&t?.z===tile.z;
        const active=matches(at)||(id!=null&&selected.has(id));
        const destination=id==null&&game.bindingMoveSites?.some(matches);
        const showRing=(key,visible,height,color)=>{
          let ring=obj.userData[key];
          if(!ring&&visible){
            ring=new THREE.Mesh(new THREE.RingGeometry(.44,.56,32),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
            ring.rotation.x=-Math.PI/2;ring.position.y=height;
            obj.userData[key]=ring;obj.add(ring);
          }
          if(ring&&!visible){
            ring.removeFromParent();ring.geometry.dispose();ring.material.dispose();
            delete obj.userData[key];
          }
        };
        showRing("selectionRing",active,ringHeight??.409,0xffd47a);
        showRing("destinationRing",destination,.412,0x45ead8);
      }
    }
    const now=performance.now(),reduced=this.reducedMotion.matches;
    for(const e of game.enemies) {
      if(!this.enemyMap.has(e.id)){
        const obj=makeMob(e.variant,e.categoryColor,e.tier,e.boss);obj.userData.mobId=e.id;
        this.mobLifecycle.prepare(obj,e,now);const entry=this.markers.children[0];if(!e.summoned&&e.variant!=="shard"){
          const pool=this.sharedPool??entry;
          const point=new THREE.Vector3(e.x-8,0,e.z-8);
          if(this.embedded)point.applyEuler(this.scene.rotation).add(this.scene.position);
          point.sub(pool.position).divide(pool.scale);
          pool.userData.endpoint.spawn(point.x,point.z,now,e.boss);
        }this.enemyMap.set(e.id,obj);this.enemyObjects.add(obj);
      }
      const visual=this.enemyMap.get(e.id);
      if(this.embedded||game.race){if(!visual.userData.networkTarget)visual.position.set(e.x-8,.10,e.z-8);visual.userData.networkTarget=new THREE.Vector3(e.x-8,.10,e.z-8);}
      else visual.position.set(e.x-8,e.flying?.60:.10,e.z-8);
      visual.visible=!e.invisible||!!e.revealed;
      this.mobLifecycle.observe(visual,e,game.shots,now,reduced);
    }
    // Consume deaths once, including creatures killed on their first simulation tick.
    for(const e of (game.mobDeaths??[]).splice(0)){
      let obj=this.enemyMap.get(e.id);
      if(!obj){obj=makeMob(e.variant,e.categoryColor,e.tier,e.boss);this.mobLifecycle.prepare(obj,e,now);animateMob(obj,e,game.route,now,reduced);}
      this.enemyMap.delete(e.id);
      this.mobLifecycle.retire(obj,e,now,reduced);
    }
    for(const e of (game.mobEscapes??[]).splice(0)){
      let obj=this.enemyMap.get(e.id);
      if(!obj){obj=makeMob(e.variant,e.categoryColor,e.tier,e.boss);this.mobLifecycle.prepare(obj,e,now);animateMob(obj,e,game.route,now,reduced);}
      obj.position.set(e.x-8,.10,e.z-8);this.enemyMap.delete(e.id);
      const endpoint=this.markers.children.at(-1).userData.endpoint;
      this.mobLifecycle.arrive(obj,e,{...stainPoint(stainSlot(e.loss)),y:endpoint.landingHeight??.15},now,reduced,()=>{
        if(!this.embedded)this.impacts+=e.damage;const f=Math.min(1,this.impacts/MAX_PURITY);
        this.markers.children.at(-1).userData.endpoint.setCorruption(f);this.corruption.set(f);
      });
    }
    // Remove any other stale combat visuals.
    const liveIds=new Set(game.enemies.map(e=>e.id));
    for(const [id,obj] of [...this.enemyMap])if(!liveIds.has(id)){
      this.enemyObjects.remove(obj);this.enemyMap.delete(id);
      obj.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
    }
    const mob=game.phase==="combat"&&!game.inspectedTile?game.enemies.find(e=>e.id===game.inspectedMob&&e.hp>0&&!e.escaped):null;
    this.mobRing.visible=!!mob;
    if(mob){this.mobRing.position.set(mob.x-8,.12,mob.z-8);this.mobRing.scale.setScalar((mob.boss?1.35:1)*(1+((mob.tier??1)-1)*.12));}
    this.attacks.ingest(game.shots,now,this.enemyMap,(id,now,target)=>{
      const tower=this.towerObjects.get(id);if(!tower)return;
      if(tower.userData.firedAt!==now){tower.userData.firedAt=now;tower.userData.lastTarget=target;}
      return tower;
    });
    if(this.embedded){this.impacts=MAX_PURITY-game.lives;const loss=Math.max(0,Math.min(1,1-game.lives/MAX_PURITY));this.corruption.set(loss);this.markers.children.at(-1).userData.endpoint.setCorruption(loss);}
    this.syncPowerVisuals(game,now);this.updateRoute();this.updateRange();
  }

  syncPowerVisuals(game,now){
    const active=new Set(),draw=(key,x,z,r,color,opacity,kind="ring")=>{
      active.add(key);let m=this.powerVisualMap.get(key);
      if(!m){let geo;
       if(kind==="unit"){geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute([0,.10,-.18,-.21,0,.08,0,.02,.05,0,.10,-.18,0,.02,.05,.21,0,.08,-.04,.03,.04,0,.02,.19,.04,.03,.04],3));geo.computeVertexNormals();}
       else if(kind==="field")geo=new THREE.CircleGeometry(1,40);
       else if(kind==="flame")geo=new THREE.ConeGeometry(.11,.32,5);
       else if(kind==="grain")geo=new THREE.IcosahedronGeometry(.055,0);
       else if(kind==="toxin")geo=new THREE.SphereGeometry(.08,8,5);
       else if(kind==="ripple")geo=new THREE.RingGeometry(.75,1,20);
       else if(kind==="trap")geo=new THREE.RingGeometry(.68,1,4);
       else geo=new THREE.RingGeometry(.91,1,40);
       m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide}));if(!["unit","flame","grain","toxin"].includes(kind))m.rotation.x=-Math.PI/2;this.powerVisuals.add(m);this.powerVisualMap.set(key,m);}
      m.position.set(x-8,kind==="unit"?.43:kind==="flame"?.20:kind==="grain"?.15:kind==="toxin"?.14:.105,z-8);m.scale.setScalar(r);m.material.opacity=opacity;m.visible=opacity>0;m.material.color.setHex(color);if(kind==="unit")m.rotation.z=reduced?0:Math.sin(now*.01)*.25;
    };
    const reduced=this.reducedMotion.matches;
    for(const t of game.towers){
      if(t.haze>0)draw(t.id+":haze",t.x,t.z,.46,0xda9bff,.59);
      const model=this.towerObjects.get(t.id),data=model?.userData;
      const c=data?.signature?.color??t.color??0xe7c784;
      if(data&&t.fieldCast&&data.castSequence!==t.fieldCast.sequence){
        data.castSequence=t.fieldCast.sequence;
        data.firedAt=now;
        data.castRadius=t.fieldCast.radius;
      }
      if(data&&t.power==="summoner"){
        const count=t.summons?.length??0;
        if(count>(data.summonCount??0))data.firedAt=now;
        data.summonCount=count;
      }
      if(t.power==="area"||t.power==="pulse"){
        const age=(now-(data?.firedAt??-Infinity))/1000;
        const radius=data?.castRadius??Math.min(t.range,t.effectRadius);
        const period=t.power==="pulse"?.56:Math.min(t.interval,.46);
        const progress=Math.min(1,Math.max(0,age/period));
        const alive=age>=0&&progress<1,fade=alive?1-progress:0;
        if(t.power==="area")draw(t.id+":field",t.x,t.z,radius,c,.055+.07*fade,"field");
        // Keep one reusable wave and a few accent meshes per field.
        const spread=reduced?1:1-(1-progress)**2;
        draw(t.id+":wave",t.x,t.z,radius*(.24+.76*spread),c,fade*(reduced?.17:.54));
        const kind=({fire:"flame",poison:"toxin",sand:"grain",water:"ripple",ink:"toxin"})[data?.signature?.ink]??"ripple";
        const n=t.power==="pulse"?6:7;
        for(let i=0;i<n;i++){
          const angle=i*Math.PI*2/n+(reduced?0:now*.0012);
          const rr=radius*(t.power==="pulse"?.29+.65*spread:.59+.18*Math.sin(angle*3+i));
          const alpha=t.power==="pulse"?fade:.4+.4*fade;
          draw(t.id+":motif:"+i,t.x+Math.cos(angle)*rr,t.z+Math.sin(angle)*rr,
            kind==="ripple"?.09+.11*spread:1,c,alpha,kind);
        }
      }
      if(t.pendingImpact)draw(t.id+":impact",t.pendingImpact.x,t.pendingImpact.z,t.effectRadius,c,.48);
      if(t.trap)draw(t.id+":trap",t.trap.x,t.trap.z,t.effectRadius,0xc8a76d,.48,"trap");
      else if(t.fixedTarget&&game.inspectedTile?.x===t.x&&game.inspectedTile?.z===t.z)draw(t.id+":aim",t.fixedTarget.x,t.fixedTarget.z,t.effectRadius??.45,0xffdb83,.40);
      if(t.design==="tempest-engine"&&data){
        if(t.vortex&&!data.spinning)data.firedAt=now;
        data.spinning=!!t.vortex;
        if(t.vortex){
          const {x,z}=t.vortex;
          draw(t.id+":vortex",x,z,1.1,c,.19,"field");
          for(let i=0;i<6;i++){
            const angle=i*2.4+(reduced?0:now*.007),r=.17+i*.15;
            draw(t.id+":eddy:"+i,x+r*Math.cos(angle),z+r*Math.sin(angle),.12+i*.016,
              i%2?0xffb256:0x81e7ff,.8,"ripple");
          }
        }
      }
      // Global support: show recipients only while inspecting this booster, without map-spanning links.
      if(t.power==="boost"&&game.inspectedTile?.x===t.x&&game.inspectedTile?.z===t.z){
        for(const n of game.towers.filter(n=>n.id!==t.id&&!["boost","curse","vision"].includes(n.power)))draw(t.id+":boost:"+n.id,n.x,n.z,.43,0x7bc4a1,.35);
      }
      if(t.detection>0&&(t.power==="vision"||t.power==="boost"))draw(t.id+":vision",t.x,t.z,t.detection,0xeacb7c,.16);
      const r=t.relic;
      if(r&&game.phase==="combat"){
        const other=game.towers.find(v=>v.id===r.partner);
        if(other){
          const key="wire:"+t.id;active.add(key);
          let line=this.powerVisualMap.get(key);
          if(!line){
            const geo=new THREE.BufferGeometry();
            geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(39),3));
            line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0x45faff,transparent:true}));
            line.frustumCulled=false;this.powerVisuals.add(line);this.powerVisualMap.set(key,line);
          }
          const pos=line.geometry.attributes.position;
          for(let i=0;i<=12;i++){
            const f=i/12,jitter=reduced||!i||i===12?0:.076*Math.sin(i*19.7+now*.022);
            pos.setXYZ(i,t.x-8+(other.x-t.x)*f,.35+.42*Math.abs(2*f-1)+jitter,t.z-8+(other.z-t.z)*f+jitter);
          }
          pos.needsUpdate=true;line.material.opacity=r.flash>game.time?1:.68;
          line.material.color.setHex(r.flash>game.time?0xffffff:0x49efff);
        }
        r.spirits.forEach((u,i)=>{
          draw(t.id+":ghost:"+i,u.x,u.z,1.45,0xffdf62,.94,"unit");
          draw(t.id+":halo:"+i,u.x,u.z,.23,0xffcc42,.83);
        });
        const p=r.patch;
        if(p?.until>game.time){
          draw(t.id+":seal",p.x,p.z,.69,c,.74,"trap");
          if(t.artifact==="guard")draw(t.id+":beast",p.x,p.z,2,0xffefad,1,"unit");
          else for(let i=-1;i<=1;i++)draw(t.id+":teeth:"+i,p.x+i*.24,p.z,1.3,c,.93,"flame");
        }
      }
      (t.summons??[]).forEach((u,i)=>draw(t.id+":summon:"+i,u.x,u.z,1,c,.9,"unit"));
    }
    for(const e of game.enemies){
      const cue=e.shield>0?0xffcb66:e.healing?0x96ef8a:e.dash>0?0x87f8ff:e.resist>0?0xb6baff:0;
      if(cue)draw("ability:"+e.id,e.x,e.z,.42,cue,.8);
      if(e.curse>0)draw("curse:"+e.id,e.x,e.z,.35,0xa879d2,.52);
      if(e.possessed>0){draw("ally:"+e.id,e.x,e.z,.40,0x8bdeb6,.65);const t=game.towers.find(t=>t.id===e.possessedBy);if(t){const key="puppet:"+e.id;active.add(key);let line=this.powerVisualMap.get(key);if(!line){line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0x82cfad,transparent:true,opacity:.8}));this.powerVisualMap.set(key,line);this.powerVisuals.add(line);}const pos=line.geometry.attributes.position;pos.setXYZ(0,t.x-8,1.05,t.z-8);pos.setXYZ(1,e.x-8,.45,e.z-8);pos.needsUpdate=true;line.frustumCulled=false;}}
    }
    for(const [key,m] of this.powerVisualMap)if(!active.has(key)){this.powerVisuals.remove(m);m.geometry.dispose();m.material.dispose();this.powerVisualMap.delete(key);}
  }

  bindingEffect(pieces,result){if(!result)return;const now=performance.now();this.attacks.bind(pieces,result,now,result.color);const visual=this.towerObjects.get(result.id);if(visual)visual.userData.boundAt=now;}
  updateRange(){
    const g=this.game;if(!g)return;
    const cell=g.inspectedTile;
    const piece=cell&&[...g.towers,...g.placements].find(t=>t.x===cell.x&&t.z===cell.z);
    const pending=this.placementPreview;
    const chosen=piece; // Only revealed elements have attack ranges.
    const stats=chosen&&elementInfo(chosen.type);
    const tower=chosen&&stats?{...stats,...chosen}:null;
    const key=tower?[tower.x,tower.z,tower.type,tower.range].join(":"):"none";
    if(key===this.rangeKey)return;
    this.rangeKey=key;disposeChildren(this.rangeGroup);
    if(!tower||tower.power==="boost")return;
    const color=towerIdentity(tower.type,stats).color;
    // Outline each tile without obscuring route heat; the circle shows continuous reach.
    const points=[],wash=[];
    for(const {x,z} of rangeCells(tower)){
      const wx=x-8,wz=z-8,wy=.086,dw=.47;wash.push(wx-dw,wy,wz-dw,wx-dw,wy,wz+dw,wx+dw,wy,wz+dw,wx-dw,wy,wz-dw,wx+dw,wy,wz+dw,wx+dw,wy,wz-dw);
      const a=x-8,b=z-8,h=.094,d=.445;
      for(const [u,v] of [[[a-d,b-d],[a+d,b-d]],[[a+d,b-d],[a+d,b+d]],[[a+d,b+d],[a-d,b+d]],[[a-d,b+d],[a-d,b-d]]]){
        points.push(new THREE.Vector3(u[0],h,u[1]),new THREE.Vector3(v[0],h,v[1]));
      }
    }
    if(wash.length){const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(wash,3));const tint=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x46b4a1,transparent:true,opacity:.105,depthWrite:false,side:THREE.DoubleSide}));tint.renderOrder=2;this.rangeGroup.add(tint);}
    if(points.length){
      const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x287f72,transparent:true,opacity:.56,depthWrite:false}));
      lines.renderOrder=3;this.rangeGroup.add(lines);
    }
    const circle=[];
    for(let i=0;i<=96;i++){
      const a=i/96*Math.PI*2;
      circle.push(new THREE.Vector3(tower.x-8+Math.cos(a)*tower.range,.115,tower.z-8+Math.sin(a)*tower.range));
    }
    const edge=new THREE.Line(new THREE.BufferGeometry().setFromPoints(circle),new THREE.LineBasicMaterial({color:0x287f72,transparent:true,opacity:.58,depthWrite:false}));
    edge.renderOrder=3;this.rangeGroup.add(edge);
    const ring=new THREE.Mesh(new THREE.RingGeometry(.42,.48,32),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;ring.position.set(tower.x-8,.15,tower.z-8);this.rangeGroup.add(ring);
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
    this.pathGroup.add(makeInkRoute(route,SIZE));
    if(preview){
      const vertices=route.map(p=>new THREE.Vector3(p.x-8,.083,p.z-8));
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(vertices),
        new THREE.LineDashedMaterial({color:0x80f4d9,dashSize:.19,gapSize:.13,transparent:true,opacity:.82,depthWrite:false,toneMapped:false}));
      line.computeLineDistances();line.renderOrder=3;this.pathGroup.add(line);
    }
  }
  // Each chosen scroll materialises above the book and lands its numbered waypoint.
  startScrollRitual(roots,done){
    const reduced=this.reducedMotion.matches;
    const scrolls=roots.map((root,i)=>{
      const marker=this.markers.children[i+1],color=MATERIALS[root].color;
      marker.userData.seal.ripple.material.color.setHex(color);
      marker.visible=reduced;
      if(reduced)return null;
      const g=group(),paper=box(.94,.045,.60,0xf4dfad);g.add(paper);
      for(const z of [-.31,.31]){
        const roll=cylinder(.105,.105,1.04,0xe3c18b,16);roll.rotation.z=Math.PI/2;roll.position.z=z;g.add(roll);
        for(const x of [-.54,.54]){const cap=sphere(.105,0xa17a42);cap.position.set(x,0,z);g.add(cap);}
      }
      const ribbon=box(.16,.055,.64,color);ribbon.position.y=.035;g.add(ribbon);
      const stamp=cylinder(.13,.13,.045,color,16);stamp.position.y=.073;g.add(stamp);
      const ring=new THREE.Mesh(new THREE.RingGeometry(.38,.49,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));
      ring.rotation.x=-Math.PI/2;ring.position.copy(marker.position);ring.position.y=.13;this.scrollObjects.add(ring);
      g.visible=false;this.scrollObjects.add(g);
      return {g,marker,ring,from:new THREE.Vector3((i-2)*1.32,5.8,-.7),to:marker.position.clone().add(new THREE.Vector3(0,.23,0)),landed:false};
    });
    if(reduced){done();return;}
    this.controls.enabled=false;
    this.scrollRitual={scrolls,done,start:performance.now()};
  }
  animateScrollRitual(t){
    const ritual=this.scrollRitual;if(!ritual)return;
    let finished=true;
    ritual.scrolls.forEach((s,i)=>{
      const elapsed=t-ritual.start-i*190,p=THREE.MathUtils.clamp(elapsed/850,0,1);
      if(elapsed<1170)finished=false;
      if(elapsed<0)return;
      const k=p*p*(3-2*p);
      if(p<1){s.g.visible=true;s.g.position.lerpVectors(s.from,s.to,k);s.g.position.y+=Math.sin(p*Math.PI)*2.1;s.g.rotation.set(.35*Math.sin(p*Math.PI),i*.55+(1-p)*2.3,.24*Math.sin(p*Math.PI));s.g.scale.setScalar(1.25-.35*p);}
      else{
        s.g.visible=false;
        if(!s.landed){s.landed=true;s.marker.visible=true;}
        const age=THREE.MathUtils.clamp((elapsed-850)/320,0,1);
        s.ring.material.opacity=(1-age)*.8;s.ring.scale.setScalar(1+age*2.2);
      }
    });
    if(finished){
      disposeChildren(this.scrollObjects);this.scrollRitual=null;this.controls.enabled=true;ritual.done();
    }
  }
  animateGoldTrail(target,t,reduced){
    const trail=this.goldTrail;
    trail.visible=false;
    if(target!==this.goldTarget){
      this.goldTarget=target;
      this.goldStart=t;
    }
    if(target<1||reduced||!this.showPath)return;
    const start=this.sealIndices[target-1],end=this.sealIndices[target];
    if(start<0||end<=start)return;

    // A single tapered brushstroke, measured along the ordered route even at crossings.
    const length=end-start,tail=Math.min(2.4,length*.6);
    const duration=Math.min(1450,400+length*55);
    const head=start+(t-this.goldStart)*length/duration;
    if(head-tail>=end)return;
    trail.visible=true;
    const route=this.sealRoute;
    trail.children.forEach((piece,j)=>{
      const i=Math.floor(head)-j;
      const lo=Math.max(head-tail,i),hi=Math.min(head,i+1);
      piece.visible=i>=start&&i<end&&hi>lo;
      if(!piece.visible)return;
      const a=route[i],b=route[i+1],u=(lo+hi)/2-i;
      const dx=b.x-a.x,dz=b.z-a.z;
      const strength=1-(head-(lo+hi)/2)/tail;
      piece.position.set(a.x+dx*u-8,.087,a.z+dz*u-8);
      piece.rotation.y=-Math.atan2(dz,dx);
      piece.scale.set((hi-lo)*Math.hypot(dx,dz),1,.045+.065*strength);
      piece.material.opacity=.78*strength;
    });
  }
  animateSeals(t,reduced){
    const game=this.game;if(!game)return;
    if(this.sealWave!==game.wave){
      this.sealWave=game.wave;this.goldTarget=-1;
      for(const seal of this.markers.children)resetChapterSeal(seal);
    }
    if(this.sealRoute!==game.route){
      this.sealRoute=game.route;this.sealIndices=checkpointIndices(game.route);

    }
    const states=checkpointStates(game.race&&game.enemies.length?{...game,phase:"combat",waveFrontier:Math.max(...game.enemies.map(e=>e.progress))}:game,this.sealIndices);
    this.animateGoldTrail(states.indexOf("focus"),t,reduced);
    this.markers.children.forEach((seal,i)=>animateChapterSeal(seal,states[i],t,reduced,game.wave===1&&(!this.embedded||i!==0)));
  }
  tick(t) {
    const dt=Math.min(.1,(t-this.last)/1000||0);this.last=t;
    if(this.onTick)this.onTick(dt);
    if(!this.embedded){if(this.orbit)this.advanceOrbit(t);else this.controls.update();}
    this.animateBindMarkers(t);
    const reduced=this.reducedMotion.matches;
    if(!this.embedded)animateWallFlames(t,reduced);
    this.desk.animate(t,reduced);this.tileHighlights.animate(t,reduced);
    this.animateSeals(t,reduced);this.animateScrollRitual(t);
    const combat=this.game?.phase==="combat"||!!this.game?.race&&this.game.enemies.length>0,enemies=combat?(this.game.enemies??[]).filter(e=>e.hp>0&&!e.escaped):[],states=new Map([...(this.game?.towers??[]),...(this.game?.placements??[])].map(x=>[x.id,x]));
    for(const [id,tower] of this.towerObjects){const state=states.get(id);let target=null;
      if(combat&&state&&!state.temp&&!["boost","vision","area","pulse"].includes(state.power)){for(const e of enemies)if(inAttackRange(state,e.x,e.z)&&(!target||e.progress>target.progress))target=e;}
      if(combat&&state?.fixedTarget&&target)target=state.fixedTarget;
      if(combat&&(state?.power==="area"||state?.power==="pulse")){
        const radius=state.fieldCast?.radius??Math.min(state.range,state.effectRadius);
        target=enemies.find(e=>Math.hypot(e.x-state.x,e.z-state.z)<=radius);
      }
      if(tower.userData.regalia)animateCrown(tower,t,reduced,state);
      animateTower(tower,t,reduced,{dt,target,cooldown:state?.cooldown,interval:state?.interval});
    }
    for(const e of this.game?.enemies??[]){
      const visual=this.enemyMap.get(e.id);if(visual){
        if((this.embedded||this.game.race)&&visual.userData.networkTarget)visual.position.lerp(visual.userData.networkTarget,reduced?1:1-Math.exp(-dt*15));
        const route=e.segment?.length===2?e.segment:this.game.activeRoutes?.get(e.wave)??this.game.route;
        // Integrate pose time and stride separately so changes never snap the feet.
        const rate=this.game.turbo?(this.game.rushSpeed===1.5?1.25:.7):1;
        const motion=visual.userData.motionClock??={time:t,last:e.progress,stride:e.progress};
        motion.time+=dt*1000*rate;
        motion.stride+=(e.progress-motion.last)*(this.game.turbo?(rate>1?1:.7):1);
        motion.last=e.progress;
        const pose=this.game.turbo?{...e,progress:motion.stride}:e;
        const poseTime=this.game.turbo?motion.time:t;
        animateMob(visual,e,route,poseTime,reduced,pose);this.mobLifecycle.animate(visual,e,t,reduced);
        if(Object.hasOwn(inkModels,e.variant)||e.flying||e.crossing)poseInk(visual,pose,poseTime,reduced);
        visual.position.y=e.flying?.60:.10;
        if(e.flying)visual.userData.lifecycle.shadow.position.y=-.508;
        const selected=this.game.phase==="combat"&&!this.game.inspectedTile&&this.game.inspectedMob===e.id;
        const facing=this.embedded?visual.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(this.camera.quaternion):this.camera.quaternion;
        updateMobOverhead(visual,e,facing,selected);
      }
    }
    this.mobLifecycle.update(t);
    this.corruption.animate(t,reduced,this.objects,this.markers);
    this.mobInk.update(this.game,t,reduced);
    this.attacks.animate(t,this.enemyMap,reduced,this.camera.zoom>=(this.embedded?3.1:1.65));
    if(!this.embedded){
      for(const view of this.neighbours??[])if(view.game)view.tick(t);
      this.renderer.render(this.scene,this.camera);
    requestAnimationFrame(time=>this.tick(time));}
  }
}
