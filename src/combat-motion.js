import { signatureFor } from "./tower-signatures.js?v=illumination1";
// Visual-only attack profiles. Game damage remains instant and deterministic.
const profiles={poison:["poison",0x91bc57,.21,.22],coal:["fire",0xff963d,.21,.22],water:["water",0x75bbef,.18,.07],sand:["sand",0xc9a45b,.19,.12],crystal:["beam",0x8df3f0,.16,0],font:["water",0x91b5d0,.19,.10],frost:["crystal",0x9dddfa,.16,.05],web:["thread",0x74d6ac,.19,.11],phoenix:["fire",0xffb15e,.2,.2],tide:["poison",0x91bc57,.21,.17],guardian:["spark",0xc9a45b,.2,.12],quill:["feather",0x91bc57,.15,.16],bird:["paper",0xffe8b3,.17,.25],kite:["feather",0xc5a5dc,.15,.16],seal:["seal",0xc45f69,.2,.1],book:["paper",0xffe8b3,.19,.2],hourglass:["sand",0xc9a45b,.19,.12],furnace:["fire",0x91bc57,.2,.2],lantern:["fire",0xff963d,.21,.22],
  paper:["paper",0xffe8b3,.19,.20], ink:["ink",0x8475e0,.22,.30],
  ember:["fire",0xff963d,.21,.22], wax:["seal",0xe87878,.20,.10],
  compass:["spark",0xffd06a,.16,.05], thread:["thread",0x74d6ac,.19,.11],
  glass:["crystal",0x8df3f0,.16,.04], feather:["feather",0xd4b9ff,.15,.16],
  "quill-stand":["ink",0xa994ff,.20,.23], "paper-lantern":["fire",0xffbd55,.22,.28],
  "seal-press":["seal",0xf2a175,.20,.09], "crane-fold":["paper",0xfff2ce,.17,.28],
  "map-marker":["spark",0xffd98c,.17,.04], "binding-spool":["thread",0x8fe0b4,.20,.12],
  "light-lens":["beam",0x8af8ec,.16,0], "tracing-needle":["spark",0xb7a2ff,.16,.04],
  "black-seal":["seal",0xa98bd6,.20,.12], "cinder-script":["fire",0xff693d,.22,.30],
  "wind-kite":["feather",0x8ee6cf,.15,.21], "ink-mirror":["beam",0xb1a4ff,.17,0],
  "string-prism":["crystal",0xa0f4bf,.18,.08]
};
const fallback={dart:"paper",ink:"ink",ember:"ember",slow:"wax",chain:"compass"};
export function attackProfile(shot){
  const stage=shot.stage??0;
  const base=profiles[shot.family]??profiles[shot.towerType]??profiles[shot.root]??profiles[fallback[shot.effect]]??profiles.paper;
  const art=signatureFor(shot.design??shot.towerType)??(!stage&&signatureFor(shot.root));
  const power=shot.power,grade=shot.grade??1;
  const ink=art?.ink??base[0];
  const kind=power==="beam"?"beam":ink;
  const travel=power==="nuker"?.85:power==="artillery"?.55:power==="beam"?.14:
    power==="chain"?.095:power==="curse"?.19:profiles[ink]?.[2]??base[2];
  const arc=power==="nuker"?1.8:power==="artillery"?1.1:power==="chain"?.06:
    power==="piercing"?0:({ink:.38,poison:.49,fire:.35,feather:.085,thread:.08,seal:.16})[kind]??base[3];
  return {kind,ink,design:art?.id,shape:art?.shape,count:art?.count??6,color:art?.color??base[1],travel,arc,size:1+Math.min(stage,4)*.10+(grade-1)*.035,
    legendary:stage===4,muzzle:stage>=2?1.28:1.0,grade,stage,power};
}

// Anchor the ends even when the target moves. Sideways motion is perpendicular
// to the shot on the board, so the path reads from all four camera angles.
export function flightPoint(from,to,progress,profile){
  const u=clamp01(progress),kind=profile.kind;
  const p=kind==="feather"?u*(1.6-.6*u):kind==="seal"?u*u:u;
  const point=projectilePoint(from,to,p,profile.arc);
  if(u===0||u===1||profile.power==="piercing"||profile.power==="artillery"||profile.power==="nuker")return point;
  const dx=to.x-from.x,dz=to.z-from.z,length=Math.hypot(dx,dz)||1;
  const sway=kind==="thread"?.12*Math.sin(3*Math.PI*u):kind==="feather"?.16:
    kind==="water"?.13:kind==="paper"?.08*Math.cos(2*Math.PI*u):0;
  const offset=sway*Math.sin(Math.PI*u)/length;
  point.x-=dz*offset;point.z+=dx*offset;
  return point;
}
export function projectilePoint(from,to,progress,arc=0){
  const p=Math.min(1,Math.max(0,progress));
  return {x:from.x+(to.x-from.x)*p,y:from.y+(to.y-from.y)*p+4*arc*p*(1-p),z:from.z+(to.z-from.z)*p};
}

export const clamp01=x=>Math.max(0,Math.min(1,x));
export const smooth=x=>{const t=clamp01(x);return t*t*(3-2*t);};
export function angleStep(current,target,dt,speed=13){const delta=Math.atan2(Math.sin(target-current),Math.cos(target-current));return current+delta*(1-Math.exp(-Math.max(0,dt)*speed));}
const motionStyles={
 paper:[.95,.075,.14,.10],poison:[1.25,.055,.12,.09],wax:[.70,.035,.20,.16],thread:[1.4,.035,.10,.06],coal:[.85,.025,.17,.13],water:[1.1,.065,.16,.12],sand:[.9,.035,.13,.10],feather:[1.8,.075,.09,.055],
 book:[.95,.075,.14,.10],quill:[1.55,.065,.10,.06],seal:[.7,.035,.20,.16],web:[1.4,.035,.10,.06],furnace:[.9,.025,.17,.13],lantern:[.85,.025,.17,.13],font:[1.1,.065,.16,.12],tide:[1.1,.065,.16,.12],hourglass:[.9,.035,.13,.10],bird:[1.65,.07,.13,.07],kite:[1.65,.07,.10,.06],phoenix:[1.35,.06,.15,.10],crystal:[.8,.035,.15,.12],frost:[1.25,.055,.12,.07],guardian:[.65,.025,.20,.16]
};
// Anticipation is purely visual, based on the existing cooldown. A shot event always triggers release immediately.
export function towerPose(family,grade,stage,interval,time,age,cooldown,hasTarget,reduced=false){
 const [speed,idleAmp,windUp,recovery]=motionStyles[family]??motionStyles.paper;
 if(reduced)return {idle:0,charge:0,kick:0,settle:0,heat:0,phase:0};
 const power=1+Math.min(5,Math.max(0,grade-1))*.07+stage*.09;
 const wind=Math.min(windUp*1.45,Math.max(.045,interval*.36)),rec=Math.min(recovery*1.7,Math.max(.065,interval*.48));
 const charge=hasTarget&&age>rec&&Number.isFinite(cooldown)?smooth(1-Math.max(0,cooldown)/wind):0;
 // Hold the release long enough to see it on a 30 Hz display.
 const kick=age>=0&&age<rec?1-smooth((age/rec-.12)/.88):0;
 const settle=age>=0&&age<rec*2?Math.sin(Math.PI*clamp01(age/(rec*2)))*Math.max(0,1-age/(rec*2))*.35:0;
 const phase=time*speed;
 return {idle:Math.sin(phase*2)*idleAmp*power,charge,kick,settle,heat:clamp01(.23+.13*Math.sin(phase*3)+charge*.5+kick*.65),phase,power};
}
export function impactStyle(kind){return ({
 fire:{count:8,life:.55,spread:.47,stain:0x8f4f2c,gravity:.8},
 poison:{count:7,life:.70,spread:.32,stain:0x75954b,gravity:.55},
 water:{count:7,life:.48,spread:.40,stain:0x4b8eae,gravity:.95},
 sand:{count:9,life:.50,spread:.43,stain:0xa38647,gravity:.55},
 seal:{count:4,life:.44,spread:.30,stain:0x9f4759,gravity:.2},
 thread:{count:4,life:.35,spread:.25,stain:0x4a9c84,gravity:.15},
 beam:{count:5,life:.31,spread:.31,stain:0x9ca8a3,gravity:.4},
 feather:{count:4,life:.32,spread:.24,stain:0xa499bd,gravity:.35},
 paper:{count:4,life:.34,spread:.27,stain:0xb7a17a,gravity:.4},
 crystal:{count:5,life:.42,spread:.30,stain:0x84b6c7,gravity:.5}
 })[kind]??{count:4,life:.34,spread:.25,stain:0xb5a074,gravity:.5};}
