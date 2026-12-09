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
  if(tower.abilities)return tower.abilities.filter(id=>Object.hasOwn(MOB_STATUS,id));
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
  for(const id of towerStatusIds(tower)){if(id==="stun"&&tower.root==="wax"&&!tower.stage&&tower.hitCount%3!==0)continue;if(applyMobStatus(enemy,id)&&(id==="burn"||id==="corrosion")){
    const grade=tower.grade??1,stage=tower.stage??0;
    const power=(id==="burn"?3:5)*[1,1.6,2.8,4.5,7,10][grade-1]*(1+stage*.8);
    enemy.dotSource??={};
    // Same effect refreshes, strongest power wins; equal/weaker refreshes keep its owner.
    if(tower.abilities){enemy.dotPower??={};if(!(id in enemy.dotPower)||power>enemy.dotPower[id]||enemy.dotSource[id]==null)enemy.dotSource[id]=tower.id;enemy.dotPower[id]=Math.max(enemy.dotPower[id]??0,power);}
    else if(enemy.dotSource[id]==null)enemy.dotSource[id]=tower.id;
  }}
}
function slowFactor(enemy){return enemy.boss?.75:.55;}
export const MOB_ACCEL_SECONDS=3;
export const MOB_START_SPEED=.30;
export function mobAcceleration(age){
  const t=Math.max(0,Math.min(1,(age??MOB_ACCEL_SECONDS)/MOB_ACCEL_SECONDS));
  return MOB_START_SPEED+(1-MOB_START_SPEED)*t*t*(3-2*t);
}
function accelerationIntegral(age){
  const a=Math.max(0,age),u=Math.min(1,a/MOB_ACCEL_SECONDS);
  return MOB_ACCEL_SECONDS*(MOB_START_SPEED*u+(1-MOB_START_SPEED)*(u**3-.5*u**4))+Math.max(0,a-MOB_ACCEL_SECONDS);
}
export function acceleratedDistance(age,start,end){
  if(end<=start)return 0;
  const a=age??MOB_ACCEL_SECONDS;
  return accelerationIntegral(a+end)-accelerationIntegral(a+start);
}
export function effectiveMobSpeed(enemy){
  if(statusTime(enemy,"freeze")>0||statusTime(enemy,"stun")>0)return 0;
  return enemy.speed*mobAcceleration(enemy.age)*(statusTime(enemy,"slow")>0?slowFactor(enemy):1);
}
// Return movement distance in the tick, integrating partial expiry exactly.
export function advanceMobStatuses(enemy,dt,onDamage){
  const frozen=Math.min(dt,Math.max(statusTime(enemy,"freeze"),statusTime(enemy,"stun")));
  const moving=dt-frozen;
  const slowed=Math.min(moving,Math.max(0,statusTime(enemy,"slow")-frozen));
  const age=enemy.age??MOB_ACCEL_SECONDS;
  const distance=enemy.speed*(acceleratedDistance(age,frozen,frozen+slowed)*slowFactor(enemy)+acceleratedDistance(age,frozen+slowed,dt));
  if(enemy.age!=null)enemy.age=Math.min(MOB_ACCEL_SECONDS,age+dt);
  for(const [id,spec] of Object.entries(MOB_STATUS)){
    const remaining=statusTime(enemy,id);
    if(!remaining)continue;
    if(spec.dps){const amount=(enemy.dotPower?.[id]??spec.dps)*Math.min(dt,remaining);onDamage?.(enemy.dotSource?.[id],enemy.hp,amount);enemy.hp-=amount;}
    const next=remaining-dt;
    if(next>1e-9)enemy.statuses[id]=next;
    else {delete enemy.statuses[id];if(enemy.dotPower)delete enemy.dotPower[id];if(enemy.dotSource)delete enemy.dotSource[id];}
  }
  enemy.controlLock=Math.max(0,(enemy.controlLock??0)-dt);
  if(enemy.controlLock<1e-9)enemy.controlLock=0;
  return distance;
}
