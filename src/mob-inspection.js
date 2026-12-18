import {abilityTraits} from "./ink-abilities.js?v=inkskills1";
import {movementTraits} from "./movement.js?v=inkskills1";
// Bestiary flavour and UI-only combat inspection data. Never changes combat balance.
import { activeMobStatuses, effectiveMobSpeed, statusTime, MOB_STATUS } from "./mob-status.js?v=40";
import { escapeDamage } from "./corruption-rules.js?v=inkskills1";

export const MOB_LORE=Object.freeze({
  blot:"Every ruined manuscript begins with a single careless drop.",
  crawler:"It crawls between forgotten letters, feeding on the spaces they leave.",
  wisp:"A fleeting thought given shape by ink, too restless to be written down.",
  scarab:"It carries the armour of a thousand discarded pages.",
  serpent:"Where its coils have passed, even the oldest words lose their meaning.",
  quill:"Once a scribe's faithful instrument, now it hunts the hand that writes.",
  moth:"Drawn to the brightness of untouched parchment, it leaves only darkness.",
  wax:"Forged from broken seals, it remembers every promise ever betrayed.",
  spider:"Its eight gilded feet follow the ridges between pages.",
  hare:"Its ears were once bookmarks in a book of escapes.",
  mole:"It follows the faint scratch of a pen beneath the page.",
  fox:"Three violet flames mark where it almost was.",
  dragonfly:"Its four wings gleam with stolen vermilion.",
  ram:"Its horns curl like the capitals of an illuminated chapter.",
  pangolin:"Every copper scale is a letter struck from a printing plate.",
  mask:"A nameless face slips through the seams of the story.",
  ray:"It carries a drowned constellation on its back.",
  cricket:"Its knees click like a nib against an empty inkwell.",
  squid:"It pulls itself through the page by eight strokes of ink.",
  jelly:"A lantern from the deep that drifts between lines.",
  raven:"It collects the last words of unfinished letters.",
  bat:"A stray comma sprouted ears and a pair of wings.",
  mantis:"Its gilded blades trim the margins of the Atlas.",
  worm:"It reads a book by eating its way through the spine.",
  hopper:"Its folded legs spring from the margin in a single stroke of jade.",
  shard:"A sliver of the Revenant still remembers the way.",
  burrower:"It seeks the hidden fibres beneath the words, where ink first takes root.",
  revenant:"The ashes of a burned manuscript rose, unwilling to be forgotten.",
  mirror:"It wears the reflection of a word that was never written.",
  bloom:"From a single stain grows a garden that swallows every margin.",
  boss:"All rivers of ink bow to the sovereign of the unwritten deep.",
  scribe:"It writes the ending of every story, yet has no story of its own.",
  unwritten:"It is the silence before the first word and the darkness after the last."
});
export const FORM_LABELS=Object.freeze(["","Base","Ascended","Corrupted","Mythic"]);
export function liveMobs(game){
  return game.phase==="combat"?game.enemies.filter(e=>e.hp>0&&!e.escaped):[];
}
export function selectedMob(game){
  return liveMobs(game).find(e=>e.id===game.inspectedMob)??null;
}
export function healthFraction(mob){
  return Math.max(0,Math.min(1,mob.maxHp>0?mob.hp/mob.maxHp:0));
}
export function routeFraction(mob,route){
  return Math.max(0,Math.min(1,route?.length>1?mob.progress/(route.length-1):0));
}
export function mobTraits(mob){
  const roles={Easy:"Light creature",Standard:"Balanced creature",Swift:"Fast movement",Heavy:"High vitality",Elite:"Enhanced vitality",Boss:"Boss vitality"};
  const roleIcon=mob.category==="Swift"?"speed":"hp";
  return [
    ...abilityTraits(mob),
    ...movementTraits(mob.variant),
    ...({
      revenant:[{icon:"fracture",label:"Splitter",detail:"Breaks into two Obsidian Shards with up to 35% combined health."}],
      shard:[{icon:"fracture",label:"Fragment",detail:"Cannot split again."}]
    }[mob.variant]??[]),
    {icon:roleIcon,label:roles[mob.category]??"Ink creature",detail:"Category: "+(mob.category??"Standard")},
    ...(mob.variant==="shard"?[]:[{icon:"speed",label:"Ink emergence",detail:"Accelerates from 30% to full movement speed over 3 seconds."}]),
    {icon:"corruption",label:"Ancient Scrolls stain",detail:"Scroll Integrity damage scales with remaining health and creature category. Maximum: "+escapeDamage({...mob,hp:mob.maxHp})+" points."},
    ...(mob.boss?[{icon:"resistance",label:"Control resistance",detail:"Half duration of freeze, stun and slow; slowing reduces speed by only 25%."}]:[])
  ];
}
export function inspectionStats(mob,route){
  return {
    hp:Math.max(0,Math.ceil(mob.hp)),maxHp:mob.maxHp,
    speed:effectiveMobSpeed(mob)*(mob.speedScale??1),baseSpeed:mob.speed,
    route:routeFraction(mob,route),health:healthFraction(mob),purityDamage:escapeDamage(mob),
    effects:activeMobStatuses(mob).map(id=>({id,label:MOB_STATUS[id].label,color:MOB_STATUS[id].color,time:statusTime(mob,id)})),
    recovery:Math.max(0,mob.controlLock??0)
  };
}

// Presentation-only snapshot of a planned roster entry, never a live enemy.
export function previewMob(row,wave){
  return {id:"preview:"+wave+":"+row.id,variant:row.id,name:row.name,
    category:row.category,categoryColor:row.color,tier:row.tier??1,
    boss:row.category==="Boss",hp:row.hp,maxHp:row.hp,speed:row.speed,
    age:3,progress:0,statuses:{},controlLock:0,preview:true,count:row.count,wave};
}
// Includes living enemies and scheduled enemies that have not spawned yet.
export function waveRemaining(game){
  const total=Math.max(0,game.spawnTotal??0)+(game.extraSpawned??0);
  const live=liveMobs(game).length;
  const remaining=Math.min(total,Math.max(0,total-(game.extraSpawned??0)-(game.spawned??0)+live));
  return {remaining,total,percent:total?Math.ceil(remaining/total*100):0};
}
