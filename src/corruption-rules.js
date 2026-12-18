// Purity is stored in whole percentage points; no floating-point life drift.
export const MAX_PURITY=100;
export const ESCAPE_DAMAGE=Object.freeze({
 Easy:5,Standard:5,Swift:5,Heavy:6,Elite:7,Boss:12
});
export function escapeDamage(mob){
 if(!(mob.hp>0)||!(mob.maxHp>0))return 0;
 const boss=mob.boss||mob.category==="Boss";
 const cap=mob.summoned?1:mob.variant==="shard"?3:boss?ESCAPE_DAMAGE.Boss:(ESCAPE_DAMAGE[mob.category]??ESCAPE_DAMAGE.Standard);
 const floor=boss?2:1;
 const fraction=Math.min(1,Math.max(0,mob.hp/mob.maxHp));
 return Math.round(floor+(cap-floor)*fraction);
}
// The parchment art still uses 20 spatial stain anchors, not 100 lives.
export const stainSlot=loss=>Math.max(1,Math.min(20,Math.ceil(loss/MAX_PURITY*20)));
export const corruptionFraction=lives=>Math.max(0,Math.min(1,1-lives/MAX_PURITY));
export const worldCorruption=f=>Math.max(0,Math.min(1,(f-.25)/.75));
export function corruptionAt(x,z,f){
 const s=worldCorruption(f);if(s<=0)return 0;
 const d=Math.hypot(x-15.5,z-15.5),t=Math.max(0,Math.min(1,(1.5+s*24-d)/3));
 return t*t*(3-2*t)*Math.min(1,s*1.6);
}
export function stainPoint(loss){
 const i=Math.max(0,Math.min(19,loss-1)),j=(i*7+3)%20;
 return {x:15.5+((j%5)-2)*.31+Math.sin(i*7.1)*.035,z:15.5+(Math.floor(j/5)-1.5)*.40+Math.cos(i*5.3)*.035};
}
