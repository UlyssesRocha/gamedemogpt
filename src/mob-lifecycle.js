import * as THREE from "three";
import { statusTime } from "./mob-status.js?v=40";
import { mobAnimationProfile,isSpectralDeath,isShatterDeath,clamp01,smooth,easeOut,angleDelta,smoothHeading,spawnDuration,deathDuration,deathStyle,crawlerGait } from "./mob-motion.js?v=40";

const INK=0x211a34, HIT=new THREE.Color(0xe0ecff);
const CAP=384, DEATH_CAP=72;
function dispose(root){root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}
function shadowTexture(){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=64;const ctx=canvas.getContext("2d");
  const grad=ctx.createRadialGradient(32,32,2,32,32,31);grad.addColorStop(0,"rgba(20,15,32,.95)");grad.addColorStop(.5,"rgba(20,15,32,.55)");grad.addColorStop(1,"rgba(20,15,32,0)");
  ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);return new THREE.CanvasTexture(canvas);
}
// Stable per-creature uniform, shared by its materials, not its neighbours.
// Local surface noise erodes irregular patches instead of scaling the model to nothing.
function dissolveMaterial(material,uniform,birth){
  const before=material.onBeforeCompile;
  material.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    shader.uniforms.uMobDissolve=uniform;shader.uniforms.uMobBirth=birth;
    shader.vertexShader="varying vec3 vMobSurface;\nvarying float vInkHeight;\n"+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvMobSurface = position;\nvInkHeight = (modelMatrix * vec4(transformed,1.0)).y;");
    shader.fragmentShader="uniform float uMobDissolve;\nuniform float uMobBirth;\nvarying vec3 vMobSurface;\nvarying float vInkHeight;\n"+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
      if(uMobBirth > 0.0){
        float grain=fract(sin(dot(floor(vMobSurface*32.0),vec3(12.9898,78.233,37.719)))*43758.5453);
        float lip=.102+(grain-.5)*.035*uMobBirth;
        if(vInkHeight < lip) discard;
        float wet=clamp(uMobBirth*.86+(1.0-smoothstep(lip,lip+.11,vInkHeight))*uMobBirth,0.0,1.0);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.019,.029),wet);
      }
      if(uMobDissolve > 0.0){
        vec3 cell=floor(vMobSurface*20.0);
        float grain=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453);
        if(grain < uMobDissolve) discard;
        float rim=1.0-smoothstep(0.0,0.085,grain-uMobDissolve);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.34,0.22,0.49),rim*0.65);
      }`);
  };
  material.customProgramCacheKey=()=>"mazequill-mob-dissolve-v2";
  material.needsUpdate=true;
}
function profileColor(e){return new THREE.Color(e.categoryColor??0xa995e5);}
export class MobLifecycle{
  constructor(parent,ink){
    this.parent=parent;this.ink=ink;this.shadowMap=shadowTexture();this.dead=[];this.arrivals=[];this.particles=[];
    this.remains=new THREE.Group();parent.add(this.remains);
    this.batch=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:0xffffff}),CAP);
    this.batch.count=0;this.batch.frustumCulled=false;this.batch.raycast=()=>{};this.batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);parent.add(this.batch);
    this.dummy=new THREE.Object3D();this.color=new THREE.Color();
  }
  clear(){for(const d of [...this.dead,...this.arrivals])dispose(d.root);this.dead=[];this.arrivals=[];this.particles=[];this.batch.count=0;}
  prepare(root,e,now){
    const state={born:now,last:now,progress:e.progress,yaw:null,lean:0,hitAt:-Infinity,hp:e.maxHp,dx:0,dz:0,uniform:{value:0},birth:{value:0},materials:[],accent:profileColor(e)};
    root.userData.lifecycle=state;
    root.userData.body.traverse(o=>{
      if(!o.isMesh||!o.material?.emissive)return;
      const m=o.material;dissolveMaterial(m,state.uniform,state.birth);
      state.materials.push({m,base:m.emissive.clone(),intensity:m.emissiveIntensity});
    });
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(.95,.95),new THREE.MeshBasicMaterial({map:this.shadowMap,transparent:true,opacity:.43,depthWrite:false,toneMapped:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=-.008;shadow.renderOrder=4;shadow.raycast=()=>{};root.add(shadow);state.shadow=shadow;
  }
  observe(root,e,shots,now,reduced){
    const s=root.userData.lifecycle;if(!s)return;
    const lost=s.hp-e.hp;
    if(lost>.25&&now-s.hitAt>90){
      const shot=shots.findLast(x=>x.targetId===e.id||x.secondary?.targetId===e.id);
      // DOT ticks need not produce a hit flash every frame.
      if(shot||lost>=1){
        s.hitAt=now;
        const dx=shot?e.x-shot.from.x:0,dz=shot?e.z-shot.from.z:0,len=Math.hypot(dx,dz)||1;
        s.dx=dx/len;s.dz=dz/len;
        if(!reduced)this.burst(e,now,"hit",3);
      }
    }
    s.hp=e.hp;
  }
  animate(root,e,now,reduced){
    const s=root.userData.lifecycle;if(!s)return;
    const body=root.userData.body,kind=e.variant,size=root.userData.visualSize??1;
    const dt=Math.min(.12,Math.max(0,(now-s.last)/1000));s.last=now;
    const stopped=statusTime(e,"freeze")>0||statusTime(e,"stun")>0;
    const moving=!reduced&&!stopped&&e.progress-s.progress>.0001;s.progress=e.progress;
    const target=body.rotation.y;
    s.yaw=s.yaw===null||reduced?target:smoothHeading(s.yaw,target,dt);
    const turn=reduced?0:angleDelta(s.yaw,target);
    s.lean+=(turn*.13-s.lean)*(1-Math.exp(-dt*12));
    body.rotation.y=s.yaw;body.rotation.z=-s.lean;body.rotation.x=0;body.position.x=0;body.position.z=0;
    const phase=e.progress*Math.PI*2/.72, idle=now*.003+e.id*.63;
    const profile=mobAnimationProfile(kind);
    let x=body.scale.x/size,y=body.scale.y/size,z=body.scale.z/size;
    if(kind==="blot"){
      const stride=moving?Math.sin(phase):0;
      y=1+.13*stride;x=1-.065*stride;z=1+.09*(moving?Math.cos(phase):0);
      body.position.y=.012+Math.max(0,stride)*.025;body.rotation.x=moving?.09*Math.cos(phase):0;
    }else if(kind==="crawler"){
      const gait=moving?Math.sin(phase*2):0;x=y=z=1;body.position.y=.018+Math.abs(gait)*.027;
      body.rotation.x=.045*gait;body.rotation.z+=gait*.045;
      let legIndex=0;
      for(const p of root.userData.parts)if(p.kind==="leg"){
        const side=Math.sign(p.x)||1,g=crawlerGait(e.progress,legIndex++%3,side);
        p.o.rotation.y=p.ry+(moving?g.sweep*side:0);p.o.rotation.z=p.rz+(moving?g.lift*side*2.4:0);
        p.o.position.y=p.y+(moving?g.lift:0);
      }
    }else if(kind==="wisp"){
      x=z=1;
      const hover=!reduced&&!stopped?Math.sin(idle):0;body.position.y=.09+hover*.065;
      body.rotation.x=moving?-.14:0;body.rotation.z+=hover*.045;
      for(const [i,p] of root.userData.parts.entries())if(p.kind==="tail"){
        const wave=!reduced&&!stopped?Math.sin(idle*1.5-i*.65):0;
        p.o.rotation.x=p.rx+wave*.25+(moving?-.19:0);p.o.rotation.z=p.rz+wave*.12;
        p.o.position.y=p.y+wave*.018;
      }
      y=1+hover*.035;
    }else if(profile.motion==="walker"){
      const stride=moving?Math.sin(phase):0;
      body.position.y=.012+Math.abs(stride)*.025;body.rotation.x=stride*.055;
      let leg=0;for(const p of root.userData.parts)if(p.kind==="leg"){
        const side=Math.sign(p.x)||1,g=crawlerGait(e.progress,leg++%(kind==="quill"?2:3),side);
        p.o.rotation.y=p.ry+(moving?g.sweep*side:0);
        p.o.rotation.z=p.rz+(moving?g.lift*side*2:0);p.o.position.y=p.y+(moving?g.lift:0);
      }
    }else if(profile.motion==="hover"){
      const hover=reduced||stopped?0:Math.sin(idle);
      body.position.y=.08+hover*.055;body.rotation.x=moving?-.08:0;body.rotation.z+=hover*.04;
      for(const [i,p] of root.userData.parts.entries()){
        const wave=reduced||stopped?0:Math.sin(idle*1.8-i*.7);
        if(p.kind==="tail"){p.o.rotation.x=p.rx+wave*.18-(moving?.14:0);p.o.rotation.z=p.rz+wave*.10;}
        if(p.kind==="orbitShard"){p.o.position.y=p.y+wave*.055;p.o.rotation.z=p.rz+wave*.15;}
      }
    }else if(profile.motion==="slither"){
      body.rotation.x=moving?Math.sin(phase)*.035:0;
    }else if(profile.motion==="heavy"){
      const stride=moving?Math.sin(e.progress*Math.PI*2/.95):0;
      body.position.y=.008+Math.abs(stride)*.025;body.rotation.x=stride*.055;
      body.rotation.z+=stride*.075;y=1-.035*Math.abs(stride);x=1+.022*Math.abs(stride);
      for(const p of root.userData.parts)if(p.kind==="heavyArm")p.o.rotation.x=p.rx+(p.o.userData.side??1)*stride*.29;
    }else{
      body.rotation.x=moving?Math.sin(phase)*.055:0;
      for(const [i,p] of root.userData.parts.entries())if(p.kind==="petal")p.o.rotation.z=p.rz+(moving?Math.sin(phase-i*.65)*.19:0);
    }
    // Brief anticipation, an accelerating rise, then a damped settle. Gameplay position is untouched.
    const elapsed=now-s.born,duration=spawnDuration(kind),phaseIn=reduced?1:clamp01(elapsed/duration);
    const appear=smooth((phaseIn-.10)/.78),release=smooth((phaseIn-.67)/.33);
    const swell=reduced?0:Math.sin(Math.PI*appear)*.065;
    const hit=clamp01(1-(now-s.hitAt)/170),impact=reduced?0:Math.sin(hit*Math.PI/2)*.085;
    body.scale.set(size*x*(.88+.12*appear+swell),size*y*(.72+.28*appear),size*z*(.88+.12*appear+swell));
    body.position.x+=s.dx*impact;body.position.z+=s.dz*impact;
    body.position.y=body.position.y*appear-(1-appear)*size*(e.boss?1.35:1.0);
    s.birth.value=1-release;s.uniform.value=0;
    root.userData.healthBar.visible=appear>.68;
    const hp=clamp01(e.hp/e.maxHp),low=hp<.25?.65+.35*hp/.25:1;
    for(const m of s.materials){
      m.m.emissive.copy(m.base).lerp(HIT,hit*.52);
      m.m.emissiveIntensity=m.intensity*low+hit*.62;
    }
    s.shadow.material.opacity=.43*(.5+.5*appear)*(profile.motion==="hover"?.65:1);
    s.shadow.scale.setScalar(size*(profile.motion==="hover"?1+body.position.y*.45:1));
  }
  burst(e,now,style,count){
    const accent=profileColor(e),size=1+((e.tier??1)-1)*.12;
    const color=style==="frozen"?new THREE.Color(0xa6e9ff):style==="burning"?new THREE.Color(0xffac58):accent;
    for(let i=0;i<count&&this.particles.length<CAP;i++){
      const seed=e.id*31+i*17+Math.floor(now),r=n=>{const v=Math.sin(seed*12.9898+n*78.233)*43758.5453;return v-Math.floor(v);};
      const a=r(1)*Math.PI*2,speed=(.35+r(2)*.9)*size,shard=isShatterDeath(style),spectral=isSpectralDeath(style);
      this.particles.push({born:now,life:style==="hit"?210+r(3)*100:960+r(3)*660,x:e.x-8,z:e.z-8,y:style==="hit"?.29:.25+r(4)*.2,vx:Math.cos(a)*speed,vz:Math.sin(a)*speed,vy:spectral?.65+r(5)*.65:.55+r(5)*.9,gravity:spectral?.35:3.5,r:(shard?.045:.026)+r(6)*.027,color:shard||spectral||i%4===0?color:new THREE.Color(INK),shard,spectral,spin:r(7)*9-4.5});
    }
  }
  retire(root,e,now,reduced){
    const s=root.userData.lifecycle;if(!s){dispose(root);return;}
    s.birth.value=0;root.userData.healthBar.visible=false;
    for(const g of Object.values(root.userData.statusVisuals))g.visible=false;
    root.position.set(e.x-8,.10,e.z-8);this.remains.add(root);delete root.userData.mobId;
    const style=deathStyle(e),duration=deathDuration(e.variant,style,reduced),body=root.userData.body;
    const parts=body.children.map((o,i)=>({o,p:o.position.clone(),r:o.rotation.clone(),s:o.scale.clone(),angle:i*2.39996}));
    this.dead.push({root,e,s,style,duration,born:now,bodyScale:body.scale.clone(),bodyPos:body.position.clone(),parts,burst:false,reduced});
    if(this.dead.length>DEATH_CAP)dispose(this.dead.shift().root);
    this.ink.depositDeath(e,now,style);
    if(!reduced)this.burst(e,now,style,e.boss?26:isShatterDeath(style)?15:11);
  }
  arrive(root,e,point,now,reduced,onImpact){
 const s=root.userData.lifecycle;if(!s){dispose(root);onImpact();return;}
 s.birth.value=0;root.userData.healthBar.visible=false;for(const g of Object.values(root.userData.statusVisuals))g.visible=false;
 this.remains.add(root);delete root.userData.mobId;
 const body=root.userData.body;this.arrivals.push({root,e,s,point,born:now,duration:reduced?220:e.boss?1500:1050,start:root.position.clone(),scale:body.scale.clone(),onImpact,impacted:false,reduced});
 }
 update(now){
 for(let i=this.arrivals.length-1;i>=0;i--){
 const d=this.arrivals[i],p=clamp01((now-d.born)/d.duration),fly=smooth(p/.55),melt=smooth((p-.48)/.52),body=d.root.userData.body;
 d.root.position.set(d.start.x+(d.point.x-8-d.start.x)*fly,d.start.y+((d.point.y??.15)-d.start.y)*fly+(d.reduced?0:Math.sin(fly*Math.PI)*.46),d.start.z+(d.point.z-8-d.start.z)*fly);
 body.position.set(0,0,0);body.scale.set(d.scale.x*(1+.35*melt),d.scale.y*(1-.97*melt),d.scale.z*(1+.35*melt));d.s.uniform.value=melt;d.s.shadow.material.opacity=.3*(1-melt);
 if(!d.impacted&&p>=.55){d.impacted=true;d.onImpact();if(!d.reduced)this.burst({...d.e,x:d.point.x,z:d.point.z},now,"liquid",d.e.boss?25:12);}
 if(p>=1){dispose(d.root);this.arrivals.splice(i,1);}
 }
    for(let i=this.dead.length-1;i>=0;i--){
      const d=this.dead[i],p=clamp01((now-d.born)/d.duration),q=smooth(p),body=d.root.userData.body;
      if(p>=1){dispose(d.root);this.dead.splice(i,1);continue;}
      const spectral=isSpectralDeath(d.style),shard=isShatterDeath(d.style),boss=!!d.e.boss;
      const settle=smooth((p-(boss?.16:0))/(boss?.72:.78)),breakup=easeOut((p-(boss?.28:.18))/(boss?.72:.82));
      body.position.copy(d.bodyPos);body.scale.copy(d.bodyScale);
      if(!d.reduced){
        if(spectral){body.position.y+=settle*(boss?.62:.34);body.scale.set(body.scale.x*(1-.5*settle),body.scale.y*(1+.22*settle),body.scale.z*(1-.5*settle));}
        else if(shard){
          body.scale.y*=1-.48*settle;
          for(const part of d.parts){part.o.position.copy(part.p);part.o.rotation.copy(part.r);part.o.position.x+=Math.cos(part.angle)*breakup*.19;part.o.position.z+=Math.sin(part.angle)*breakup*.19;part.o.position.y+=Math.sin(p*Math.PI)*.12;part.o.rotation.z+=breakup*Math.sin(part.angle)*.85;}
        }else{
          const melt=d.style==="melt",wilt=d.style==="wilt";
          body.scale.x*=1+(melt?.55:.38)*settle;body.scale.z*=1+(melt?.55:.38)*settle;
          body.scale.y*=1-.94*settle;body.position.y*=1-settle;
          if(wilt)for(const part of d.parts){part.o.rotation.copy(part.r);part.o.rotation.z+=Math.sin(part.angle)*settle*.9;}
        }
        if(boss&&p<.28){const pulse=Math.sin(p*Math.PI/.28);body.scale.multiplyScalar(1+.06*pulse);}
      }
      d.s.uniform.value=smooth((p-(boss?.42:.35))/(boss?.58:.65));
      d.s.shadow.material.opacity=.40*(1-q);
      for(const m of d.s.materials){m.m.emissive.copy(m.base);m.m.emissiveIntensity=m.intensity*(1-q)+(boss&&!d.reduced?Math.sin(Math.PI*clamp01(p/.42))*.85:0);}
      if(!d.burst&&p>(boss?.42:.35)&&!d.reduced){d.burst=true;this.burst(d.e,now,d.style,boss?24:8);}
    }
    let n=0;
    for(let i=this.particles.length-1;i>=0;i--){
      const p=this.particles[i],age=(now-p.born)/1000,u=clamp01((now-p.born)/p.life);
      if(u>=1){this.particles.splice(i,1);continue;}
      const y=Math.max(.10,p.y+p.vy*age-.5*p.gravity*age*age),r=p.r*(1-u)**.65;
      this.dummy.position.set(p.x+p.vx*age,y,p.z+p.vz*age);
      this.dummy.rotation.set(age*p.spin,age*p.spin*.7,age*p.spin*.4);this.dummy.scale.set(r,r*(p.shard?1.7:p.spectral?2.1:1),r);this.dummy.updateMatrix();
      this.batch.setMatrixAt(n,this.dummy.matrix);this.batch.setColorAt(n,p.color);n++;
    }
    this.batch.count=n;this.batch.instanceMatrix.needsUpdate=true;if(this.batch.instanceColor)this.batch.instanceColor.needsUpdate=true;
  }
}
