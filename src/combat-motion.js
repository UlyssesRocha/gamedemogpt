// Visual-only attack profiles. Game damage remains instant and deterministic.
const profiles={poison:["ink",0x91bc57,.22,.25],coal:["fire",0xff963d,.21,.22],water:["ink",0x75bbef,.2,.12],sand:["spark",0xc9a45b,.18,.1],crystal:["beam",0x8df3f0,.16,0],font:["ink",0x91b5d0,.2,.15],frost:["crystal",0x9dddfa,.16,.05],web:["thread",0x74d6ac,.19,.11],phoenix:["fire",0xffb15e,.2,.2],tide:["ink",0x91bc57,.2,.15],guardian:["spark",0xc9a45b,.2,.12],quill:["feather",0x91bc57,.15,.16],bird:["paper",0xffe8b3,.17,.25],kite:["feather",0xc5a5dc,.15,.16],seal:["seal",0xc45f69,.2,.1],book:["paper",0xffe8b3,.19,.2],hourglass:["spark",0xc9a45b,.18,.1],furnace:["fire",0x91bc57,.2,.2],lantern:["fire",0xff963d,.21,.22],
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
  const p=profiles[shot.family]??profiles[shot.towerType]??profiles[shot.root]??profiles[fallback[shot.effect]]??profiles.paper;
  return {kind:p[0],color:shot.color??p[1],travel:p[2],arc:p[3],size:1+Math.min(stage,4)*.14+((shot.grade??1)-1)*.045,legendary:stage===4,muzzle:stage>=2?1.65:1.0};
}
export function projectilePoint(from,to,progress,arc=0){
  const p=Math.min(1,Math.max(0,progress));
  return {x:from.x+(to.x-from.x)*p,y:from.y+(to.y-from.y)*p+4*arc*p*(1-p),z:from.z+(to.z-from.z)*p};
}
