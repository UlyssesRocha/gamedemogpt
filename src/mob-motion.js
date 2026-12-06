// Pure timing and motion helpers. All lifecycle effects are renderer-only.
export const PILOT_MOBS=Object.freeze(["blot","crawler","wisp"]);
export const isPilotMob=id=>PILOT_MOBS.includes(id);
export const clamp01=x=>Math.min(1,Math.max(0,x));
export const smooth=x=>{const q=clamp01(x);return q*q*(3-2*q);};
export const easeOut=x=>1-(1-clamp01(x))**3;
export const angleDelta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
export function smoothHeading(from,to,dt){return from+angleDelta(from,to)*(1-Math.exp(-Math.max(0,dt)*17));}
export const spawnDuration=id=>({blot:530,crawler:570,wisp:470})[id]??0;
export const deathDuration=(id,style,reduced=false)=>reduced?240:style==="frozen"?620:style==="burning"?850:({blot:850,crawler:1050,wisp:900})[id]??850;
export function deathStyle(enemy){
  if((enemy.statuses?.freeze??0)>0)return "frozen";
  if((enemy.statuses?.burn??0)>0)return "burning";
  return enemy.variant==="crawler"?"shatter":enemy.variant==="wisp"?"spectral":"liquid";
}
// The left/right alternating tripods are 180 degrees apart; progress is in tiles.
export function crawlerGait(progress,index,side){
  const phase=progress*Math.PI*2/.60+(index+(side>0?1:0))*Math.PI;
  return {sweep:Math.cos(phase)*.32,lift:Math.max(0,Math.sin(phase))*.048};
}
