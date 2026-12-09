import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {AtlasScene} from "../scene.js?v=atlas-powers1";
import {makeWritingDesk} from "../desk-art.js?v=2";
import {makeInkEndpoint} from "../corruption-art.js?v=parchment-floor1";
import {inside,MATERIALS} from "../logic.js?v=atlas-powers1";
import {raceSeatTransform} from "./race-layout.js";
const colors=[0x8eb9e6,0x9ab98b,0xcd996f,0xb49ed6];
function labelTexture(text,color){
  const c=document.createElement("canvas");c.width=512;c.height=96;
  const g=c.getContext("2d");g.fillStyle="#211a18e8";g.fillRect(0,8,512,80);
  g.strokeStyle=color;g.lineWidth=3;g.strokeRect(2,10,508,76);
  g.fillStyle="#fff0d3";g.font="bold 28px Georgia";g.textAlign="center";g.textBaseline="middle";g.fillText(text,256,48,480);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export class RaceScene{
  constructor(canvas,onTile){
    this.canvas=canvas;this.onTile=onTile;this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x24150e);
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true});this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.camera=new THREE.OrthographicCamera(-24,24,24,-24,.1,240);
    this.camera.position.set(50,64,50);
    this.controls=new OrbitControls(this.camera,canvas);this.controls.enableRotate=false;this.controls.enableDamping=true;
    this.controls.minZoom=.75;this.controls.maxZoom=4.6;this.controls.screenSpacePanning=true;
    this.controls.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};this.controls.touches={ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_PAN};
    this.scene.add(new THREE.HemisphereLight(0xffe9cb,0x65402b,1.65));
    const sun=new THREE.DirectionalLight(0xffe6c5,2.1);sun.position.set(-20,48,24);this.scene.add(sun);
    this.desk=makeWritingDesk();
    for(const child of this.desk.root.children.slice(1)){child.position.x*=2.25;child.position.z*=2.25;}
    this.scene.add(this.desk.root);
    this.boards=[];this.reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    this.pool=makeInkEndpoint(false);this.pool.scale.set(3.2,1,3.2);this.pool.position.set(-1.6,.015,-1.6);this.scene.add(this.pool);
    const channelMaterial=new THREE.MeshStandardMaterial({color:0x241d2d,roughness:.23,metalness:.18});
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.065,0),new THREE.Vector3(sx*1.5,.075,sz*1.5),new THREE.Vector3(sx*3,.08,sz*3)]);
      const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,20,.58,12,false),channelMaterial);
      mesh.scale.y=.16;mesh.position.y=.085;this.scene.add(mesh);
    }
    this.pulse=new THREE.Mesh(new THREE.RingGeometry(1.6,1.7,64),new THREE.MeshBasicMaterial({color:0x9476bc,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));
    this.pulse.rotation.x=-Math.PI/2;this.pulse.position.y=.16;this.scene.add(this.pulse);
    this.pulseAt=-Infinity;this.chapter=-1;this.seat=null;this.pointer=null;this.active=new Set();
    this.ray=new THREE.Raycaster();this.plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.05);
    canvas.addEventListener("pointerdown",e=>{this.active.add(e.pointerId);this.pointer=this.active.size===1&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;});
    canvas.addEventListener("pointermove",e=>{if(this.pointer?.id===e.pointerId&&Math.hypot(e.clientX-this.pointer.x,e.clientY-this.pointer.y)>8)this.pointer=null;});
    canvas.addEventListener("pointerup",e=>{const t=this.pointer;this.active.delete(e.pointerId);this.pointer=null;if(t?.id===e.pointerId&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<=8)this.pick(e);});
    for(const event of ["pointercancel","lostpointercapture"])canvas.addEventListener(event,e=>{this.active.delete(e.pointerId);this.pointer=null;});
    canvas.addEventListener("contextmenu",e=>e.preventDefault());
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas.parentElement);this.resize();this.overview();
    requestAnimationFrame(t=>this.frame(t));
  }
  resize(){
    const w=Math.max(1,this.canvas.parentElement.clientWidth),h=Math.max(1,this.canvas.parentElement.clientHeight),aspect=w/h;
    const view=Math.max(53,60/aspect);this.camera.left=-view*aspect/2;this.camera.right=view*aspect/2;this.camera.top=view/2;this.camera.bottom=-view/2;
    this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);
  }
  aim(target,zoom){
    this.controls.enableDamping=false;this.controls.update();
    this.controls.target.copy(target);this.camera.position.copy(target).add(new THREE.Vector3(50,64,50));
    this.camera.zoom=zoom;this.camera.updateProjectionMatrix();this.controls.update();this.controls.enableDamping=true;
  }
  overview(){this.aim(new THREE.Vector3(),1);}
  focus(seat){const board=this.boards.find(b=>b.seat===seat);if(board)this.aim(board.root.position,2.5);}
  pick(event){
    const own=this.boards.find(b=>b.seat===this.seat);if(!own)return;
    const r=this.canvas.getBoundingClientRect();this.camera.updateMatrixWorld(true);
    this.ray.setFromCamera(new THREE.Vector2((event.clientX-r.left)/r.width*2-1,-((event.clientY-r.top)/r.height*2-1)),this.camera);
    const hit=this.ray.intersectObjects(own.view.objects.children,true)[0];
    if(hit){let node=hit.object;while(node&&node.parent!==own.view.objects)node=node.parent;if(node?.userData.tile){this.onTile(node.userData.tile.x,node.userData.tile.z);return;}}
    const point=new THREE.Vector3();if(!this.ray.ray.intersectPlane(this.plane,point))return;
    own.root.worldToLocal(point);const x=Math.round(point.x+8),z=Math.round(point.z+8);if(inside(x,z))this.onTile(x,z);
  }
  update(state,selected=[],tile=null){
    this.seat=state.seat;
    if(this.boards.length===0){
      for(const player of state.players){
        const {x,z,angle,relative}=raceSeatTransform(player.seat,state.seat);
        const root=new THREE.Group();root.position.set(x,0,z);root.rotation.y=angle;this.scene.add(root);
        const view=new AtlasScene(this.canvas,null,null,{root,renderer:this.renderer,camera:this.camera,controls:this.controls});
        const banner=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,depthTest:false}));banner.position.set(0,2.5,9.8);banner.scale.set(7,1.31,1);root.add(banner);
        const frame=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-9.1,-9.1],[9.1,-9.1],[9.1,9.1],[-9.1,9.1]].map(([x,z])=>new THREE.Vector3(x,.1,z))),new THREE.LineBasicMaterial({color:colors[relative],transparent:true,opacity:.8}));root.add(frame);
        this.boards.push({seat:player.seat,root,view,banner,relative,caption:null,lastEvent:0});
      }
    }
    for(const p of state.players){
      const entry=this.boards.find(b=>b.seat===p.seat),b=p.board;if(!b)continue;const own=p.seat===state.seat;
      const events=entry.view.game?(b.events??[]).filter(e=>e.seq>entry.lastEvent):[];
      entry.lastEvent=Math.max(entry.lastEvent,b.eventSeq??0);
      const g={...b,race:true,remote:!own,scrollRoots:p.roots,walls:new Set(b.walls),olderTiles:new Set(b.olderTiles??[]),selectedTowers:own?selected:[],selectedPlaced:null,inspectedTile:own?tile:null,recipeHighlightIds:[],activeRoutes:new Map(b.activeWaves.map(w=>[w.wave,w.route??b.route])),mobDeaths:events.filter(e=>e.kind==="death").map(e=>e.mob),mobEscapes:events.filter(e=>e.kind==="escape").map(e=>e.mob)};
      if(!entry.view.game){entry.view.attach(g);p.roots?.forEach((r,i)=>{const seal=entry.view.markers.children[i+1].userData.seal;seal.active.setHex(MATERIALS[r].color);seal.dormant.copy(seal.active).lerp(new THREE.Color(0x5a554e),.65);});}
      else entry.view.update(g);
      const caption=(own?"YOU · ":"")+p.name+" · "+b.lives+"%"+(b.lives<=0?" · LOST":"");
      if(entry.caption!==caption){entry.banner.material.map?.dispose();entry.banner.material.map=labelTexture(caption,"#"+colors[entry.relative].toString(16));entry.banner.material.needsUpdate=true;entry.caption=caption;}
    }
    if(state.chapter!==this.chapter){if(state.chapter>0){this.pulseAt=performance.now();this.pool.userData.endpoint.spawn(.5,.5,this.pulseAt,true);}this.chapter=state.chapter;}
  }
  frame(t){
    this.controls.update();
    const reduced=this.reduced.matches;
    this.desk.animate(t,reduced);this.pool.userData.endpoint.animate(t,reduced,false);
    const age=(t-this.pulseAt)/850;this.pulse.material.opacity=!reduced&&age>=0&&age<1?(1-age)*.65:0;this.pulse.scale.setScalar(1+Math.max(0,Math.min(1,age))*2.1);
    for(const b of this.boards)b.view.tick(t);
    this.renderer.render(this.scene,this.camera);requestAnimationFrame(time=>this.frame(time));
  }
}
