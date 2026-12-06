// Combat statuses are independent timers; one effect refreshes itself,
// different damage-over-time effects stack, and hard control cannot chain forever.
export const MOB_STATUS=Object.freeze({
  slow:Object.freeze({label:"Slowed",duration:1.7,color:0x83a9de}),
  corrosion:Object.freeze({label:"Corroded",duration:2.6,dps:5.5,color:0xb090e0}),
  burn:Object.freeze({label:"Burning",duration:1.5,dps:5.5,color:0xf28e40}),
  freeze:Object.freeze({label:"Frozen",duration:.8,hard:true,color:0x92e5fa}),
  stun:Object.freeze({label:"Stunned",duration:.55,hard:true,color:0xffd067})
});
export const HARD_CONTROL_RECOVERY=1.5;
export const statusTime=(enemy,id)=>Math.max(0,enemy.statuses?.[id]??0);
export const activeMobStatuses=enemy=>Object.keys(MOB_STATUS).filter(id=>statusTime(enemy,id)>0);
export function applyMobStatus(enemy,id){
  const spec=MOB_STATUS[id];
  if(!spec||enemy.hp<=0)return false;
  if(spec.hard&&(enemy.controlLock??0)>0)return false;
  const duration=spec.duration*(enemy.boss&&(spec.hard||id==="slow")?.5:1);
  enemy.statuses??={};
  enemy.statuses[id]=Math.max(statusTime(enemy,id),duration);
  if(spec.hard)enemy.controlLock=duration+HARD_CONTROL_RECOVERY;
  return true;
}
export function towerStatusIds(tower){
  const ids=[];
  if(tower.effect==="slow")ids.push("slow");
  if(tower.effect==="ink")ids.push("corrosion");
  if(tower.effect==="ember")ids.push("burn");
  // The existing projectile families are retained; these add on-hit statuses.
  if(tower.type==="glass"||tower.name==="Glass"||tower.family==="ink-mirror")ids.push("freeze");
  if(tower.family==="seal-press"||tower.type==="folded-citadel"||tower.id==="folded-citadel"||tower.name==="Folded Citadel")ids.push("stun");
  return ids;
}
export function applyTowerStatuses(enemy,tower){
  for(const id of towerStatusIds(tower))applyMobStatus(enemy,id);
}
function slowFactor(enemy){return enemy.boss?.75:.55;}
export function effectiveMobSpeed(enemy){
  if(statusTime(enemy,"freeze")>0||statusTime(enemy,"stun")>0)return 0;
  return enemy.speed*(statusTime(enemy,"slow")>0?slowFactor(enemy):1);
}
// Return movement distance in the tick, integrating partial expiry exactly.
export function advanceMobStatuses(enemy,dt){
  const frozen=Math.min(dt,Math.max(statusTime(enemy,"freeze"),statusTime(enemy,"stun")));
  const moving=dt-frozen;
  const slowed=Math.min(moving,Math.max(0,statusTime(enemy,"slow")-frozen));
  const distance=enemy.speed*(moving-slowed+slowed*slowFactor(enemy));
  for(const [id,spec] of Object.entries(MOB_STATUS)){
    const remaining=statusTime(enemy,id);
    if(!remaining)continue;
    if(spec.dps)enemy.hp-=spec.dps*Math.min(dt,remaining);
    const next=remaining-dt;
    if(next>1e-9)enemy.statuses[id]=next;
    else delete enemy.statuses[id];
  }
  enemy.controlLock=Math.max(0,(enemy.controlLock??0)-dt);
  if(enemy.controlLock<1e-9)enemy.controlLock=0;
  return distance;
}
