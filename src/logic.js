import { MAX_PURITY, escapeDamage } from "./corruption-rules.js?v=42";
import { advanceMobStatuses, applyTowerStatuses } from "./mob-status.js?v=atlas100";
// Mazequill prototype: deterministic rules and pathfinding (no renderer dependency).
export const SIZE = 17;
// Crossing layout inspired by the classic Gem TD waypoint geography.
// x increases rightward and z downward in map-space (before camera rotation).
export const STOPS = [
  { x: 0, z: 0, name: "Start" },
  { x: 2, z: 8, name: "I" },
  { x: 14, z: 8, name: "II" },
  { x: 14, z: 2, name: "III" },
  { x: 8, z: 2, name: "IV" },
  { x: 8, z: 14, name: "V" },
  { x: 16, z: 16, name: "Exit" },
];
const ROOTS={
 paper:["Paper","P",0xe9d9ad,12,3.2,.8,"dart",""],
 poison:["Poison","V",0x91bc57,6,3,.95,"ink","corrosion"],
 wax:["Wax","X",0xc45f69,7,2.8,1.1,"dart","stun"],
 thread:["Thread","T",0x429b88,6,3.1,.9,"dart","link"],
 coal:["Coal","C",0xc17d48,14,2.8,1.1,"ember","burn,splash"],
 water:["Water","W",0x549ed8,7,3.2,1,"slow","slow"],
 sand:["Sand","S",0xc9a45b,8,3,.95,"dart","erosion"],
 feather:["Feather","F",0xb29bd6,6,3.5,.38,"dart",""]
};
export const SCROLL_ROOTS=Object.freeze(Object.keys(ROOTS));
export const SCROLL_COUNT=5;
export function validScrolls(roots){return Array.isArray(roots)&&roots.length===SCROLL_COUNT&&new Set(roots).size===SCROLL_COUNT&&roots.every(r=>SCROLL_ROOTS.includes(r));}
export const GRADES=["I","II","III","IV","V","VI"];
export const gradeType=(root,g)=>g===1?root:root+"-"+g;
export const MATERIALS=Object.fromEntries(Object.entries(ROOTS).flatMap(([root,[name,code,color,damage,range,interval,effect,ability]])=>GRADES.map((roman,i)=>[gradeType(root,i+1),{root,grade:i+1,stage:0,code:code+(i+1),name:name+" "+roman,color,damage:Math.round(damage*[1,1.8,3.1,5.1,8,13][i]),range:range+(root==="feather"?i*.14:0),interval,effect,abilities:ability.split(",").filter(Boolean)}])));
const slug=n=>n.toLowerCase().replaceAll("'","").replaceAll(" ","-");
const decode=s=>/^[PVXTCWSF][1-6]$/.test(s)?gradeType(Object.keys(ROOTS).find(k=>ROOTS[k][1]===s[0]),Number(s[1])):slug(s);
// Explicit stages; every crafted family has exactly three required scroll roots.
const rows=[
["Glass Prism","C1,S1,W1","coal","beam","crystal",1],
["Steam Geyser","C1,W1,X1","water","splash,slow","font",1],
["Paper Lantern","C1,P1,X1","coal","burn","lantern",1],
["Phoenix Fold","C2,F2,P1","feather","burn","phoenix",1],
["Venom Tide","V1,W1,S1","poison","corrosion,slow","tide",1],
["Venom Quill","V1,F1,P1","poison","corrosion","quill",1],
["Viper Web","V1,T1,F1","thread","corrosion,link","web",1],
["Cursed Seal","V2,X1,P1","wax","corrosion,stun","seal",1],
["Sandstorm","S1,F1,T1","sand","erosion,splash","hourglass",1],
["Crane Fold","P1,F1,T1","feather","","bird",1],
["Seal Press","P1,X1,S1","wax","stun","seal",1],
["Living Manuscript","P2,T1,X1","paper","link","book",1],
["Clay Sentinel","W1,S1,P1","sand","splash","guardian",1],
["Wind Kite","F1,T1,W1","feather","","kite",1],
["Frost Quill","W2,F2,S1","water","freeze","frost",1],
["Toxic Furnace","C2,V2,X1","coal","burn,corrosion","furnace",1],
["Ember Loom","C1,T1,V1","coal","burn,link","web",1],
["Cinder Stamp","C1,T1,X1","wax","burn,stun","seal",1],
["Venom Script","C1,P1,V1","poison","corrosion,burn","book",1],
["Blight Loom","S1,T1,V1","sand","erosion,corrosion","hourglass",1],
["Venom Stamp","F1,V1,X1","poison","corrosion,stun","quill",1],
["River Script","P1,T1,W1","paper","slow,link","book",1],
["Steam Folio","C1,P1,W1","water","slow,splash","book",1],
["Venom Font","V1,W1,X1","poison","corrosion,slow","font",1],
["Frost Seal","F1,W1,X1","wax","slow,stun","frost",1],
["Ash Kite","C1,F1,S1","feather","burn,erosion","kite",1],
["Sevenfold Prism","Glass Prism,S3,W2","coal","beam,chain","crystal",2],
["Pressure Font","Steam Geyser,W3,C2","water","splash,slow","font",2],
["Beacon Lantern","Paper Lantern,X2,C3","coal","burn,splash","lantern",2],
["Solar Phoenix","Phoenix Fold,C3,F3","feather","burn,splash","phoenix",2],
["Venom Delta","Venom Tide,V3,S2","poison","corrosion,splash","tide",2],
["Plague Quill","Venom Quill,F3,V2","poison","corrosion,chain","quill",2],
["Serpent Loom","Viper Web,T3,V2","thread","corrosion,link,stun","web",2],
["Hex Press","Cursed Seal,P3,X2","wax","corrosion,stun,erosion","seal",2],
["Dune Tempest","Sandstorm,S3,F2","sand","erosion,splash","hourglass",2],
["Whisper Crane","Crane Fold,F3,P2","feather","","bird",2],
["Bastion Crest","Seal Press,X3,P2","wax","stun","seal",2],
["Glyph Loom","Living Manuscript,T3,P2","paper","link,aura","book",2],
["Terracotta Guardian","Clay Sentinel,P3,S3","sand","splash","guardian",2],
["Gale Kite","Wind Kite,F3,T2","feather","chain","kite",2],
["Winter Quill","Frost Quill,W3,F3","water","freeze,splash","frost",2],
["Miasma Furnace","Toxic Furnace,V3,C2","coal","burn,corrosion,splash","furnace",2],
["Cinder Loom","Ember Loom,C3,T2","coal","burn,link","web",2],
["Flame Seal","Cinder Stamp,X3,C2","wax","burn,stun","seal",2],
["Blight Manuscript","Venom Script,V3,C2","poison","corrosion,burn","book",2],
["Venom Sieve","Blight Loom,S3,T2","sand","erosion,corrosion,link","hourglass",2],
["Toxic Sigil","Venom Stamp,V3,F2","poison","corrosion,stun","quill",2],
["Tidal Manuscript","River Script,P3,T2","paper","slow,link,aura","book",2],
["Mist Archive","Steam Folio,W3,C2","water","slow,splash","book",2],
["Blight Font","Venom Font,V3,W2","poison","corrosion,slow,splash","font",2],
["Glacial Seal","Frost Seal,X3,F2","wax","freeze,stun","frost",2],
["Cinder Kite","Ash Kite,F3,C2","feather","burn,erosion","kite",2],
["Dawn Archive","Sevenfold Prism,Glass Prism,C4","coal","beam,burn,chain","crystal",3],
["Sunwing Guardian","Solar Phoenix,Phoenix Fold,F4","feather","burn,chain","phoenix",3],
["Drowned Manuscript","Terracotta Guardian,Clay Sentinel,W4","paper","corrosion,link,aura","book",3],
["Widow's Scripture","Plague Quill,Venom Quill,V4","poison","corrosion,chain,link,stun","web",3],
["Royal Bulwark","Bastion Crest,Seal Press,X4","wax","stun,splash","guardian",3],
["Whiteout","Winter Quill,Frost Quill,W4","water","freeze,erosion,splash","frost",3],
["Storm Loom","Serpent Loom,Viper Web,T4","thread","chain,link","web",3],
["Black Testament","Miasma Furnace,Toxic Furnace,V4","poison","corrosion,burn,erosion","furnace",3],
["Thousand-Wing Guardian","Whisper Crane,Crane Fold,F4","feather","beam,chain","bird",3],
["Sands of Eternity","Dune Tempest,Sandstorm,S4","sand","slow,erosion,splash","hourglass",3],
["Living Tapestry","Glyph Loom,Living Manuscript,P4","paper","link,aura,stun","book",3],
["Caldera Engine","Pressure Font,Steam Geyser,C4","coal","burn,corrosion,splash","font",3],
["Infernal Loom","Cinder Loom,Ember Loom,V4","coal","burn,link,chain","web",3],
["Blazing Crest","Flame Seal,Cinder Stamp,T4","wax","burn,stun,splash","seal",3],
["Plague Archive","Blight Manuscript,Venom Script,P4","poison","corrosion,burn,splash","book",3],
["Toxic Weave","Venom Sieve,Blight Loom,V4","sand","erosion,corrosion,link","hourglass",3],
["Blight Seal","Toxic Sigil,Venom Stamp,X4","poison","corrosion,stun,chain","quill",3],
["Tidebound Archive","Tidal Manuscript,River Script,W4","paper","slow,link,aura","book",3],
["Vapor Codex","Mist Archive,Steam Folio,P4","water","slow,splash,burn","book",3],
["Plague Geyser","Blight Font,Venom Font,X4","poison","corrosion,slow,splash","font",3],
["Winter Crest","Glacial Seal,Frost Seal,W4","wax","freeze,stun","frost",3],
["Ashwing","Cinder Kite,Ash Kite,S4","feather","burn,erosion,chain","kite",3],
["Eternal Codex","Living Tapestry,P6,T5","paper","link,aura,chain","book",4],
["Venom Testament","Widow's Scripture,V6,F5","poison","corrosion,chain,splash","furnace",4],
["Keeper's Atlas","Royal Bulwark,X6,S5","wax","stun,erosion,splash","guardian",4],
["Storm of Leaves","Storm Loom,T6,F5","thread","link,chain,burn","web",4],
["Solar Palimpsest","Dawn Archive,C6,S5","coal","beam,burn,splash","crystal",4],
["Frozen Meridian","Whiteout,W6,F5","water","freeze,slow,splash","frost",4],
["Chronicle of Dust","Sands of Eternity,S6,F5","sand","erosion,slow,splash","hourglass",4],
["Skybound Scribe","Thousand-Wing Guardian,F6,P5","feather","beam,chain","bird",4],
["Crimson Weave","Infernal Loom,C6,T5","coal","burn,link,chain,splash","web",4],
["Infernal Edict","Blazing Crest,X6,C5","wax","burn,stun,splash","seal",4],
["Forbidden Codex","Plague Archive,V6,C5","poison","corrosion,burn,splash,chain","book",4],
["Pestilent Tapestry","Toxic Weave,S6,T5","sand","erosion,corrosion,link,splash","hourglass",4],
["Pestilent Edict","Blight Seal,V6,F5","poison","corrosion,stun,chain,splash","quill",4],
["Tidal Codex","Tidebound Archive,P6,T5","paper","slow,link,aura,chain","book",4],
["Evermist Codex","Vapor Codex,W6,C5","water","slow,splash,burn,chain","book",4],
["Blackwater Font","Plague Geyser,V6,W5","poison","corrosion,slow,splash,chain","font",4],
["Absolute Seal","Winter Crest,X6,F5","wax","freeze,stun,splash","frost",4],
["Ashwing Sovereign","Ashwing,F6,C5","feather","burn,erosion,chain,splash","kite",4]];
const known={...MATERIALS};
export const RECIPES=rows.map(([name,input,root,ability,family,stage])=>{
 const ingredients=input.split(",").map(decode),parents=ingredients.map(t=>known[t]),abilities=ability.split(",").filter(Boolean);
 if(ingredients.length!==3||parents.some(p=>!p))throw Error("Invalid three-piece recipe "+name);
 const interval=ROOTS[root][5]*(stage===4?.85:1),utility=abilities.filter(a=>["slow","freeze","stun","link","aura","erosion"].includes(a)).length;
 const damage=Math.max(1,Math.round(parents.reduce((s,p)=>s+p.damage/p.interval,0)*interval*Math.max(.55,.92-.08*utility)));
 const effect=abilities.includes("chain")?"chain":abilities.includes("burn")?"ember":abilities.includes("corrosion")?"ink":abilities.includes("slow")?"slow":"dart";
 const r={id:slug(name),name,ingredients,a:ingredients[0],b:ingredients[1],root,stage,family,abilities,interval,damage,range:Math.min(5.4,Math.max(...parents.map(p=>p.range))+.15),effect,color:ROOTS[root][2],crafted:true,accent:parents[1].color};known[r.id]=r;return r;
});
export const REFINEMENTS=Object.keys(ROOTS).flatMap(root=>[1,2,3,4,5].map(g=>{const a=gradeType(root,g),id=gradeType(root,g+1);return {...MATERIALS[id],id,a,b:a,ingredients:[a,a],refinement:true};}));
export const ALL_BINDINGS=[...REFINEMENTS,...RECIPES];
export const elementInfo=type=>known[type];
// A crafted tower is possible only if every leaf of its ingredient tree is in the loadout.
const requiredRoots=new Map();
export function recipeRoots(type){
 if(!requiredRoots.has(type)){
  const r=RECIPES.find(r=>r.id===type);
  requiredRoots.set(type,Object.freeze(r?[...new Set(r.ingredients.flatMap(recipeRoots))]:MATERIALS[type]?[MATERIALS[type].root]:[]));
 }
 return requiredRoots.get(type);
}
export function availableBindings(game){const roots=game.scrollRoots??SCROLL_ROOTS;return ALL_BINDINGS.filter(r=>recipeRoots(r.id).every(root=>roots.includes(root)));}
// Grade I examples are accessible from the first chapter. Diversify the
// suggested ingredients and include one refinement to teach the two-piece rule.
export function starterBindings(game,limit=3){
 const available=availableBindings(game).filter(r=>r.ingredients.every(t=>MATERIALS[t]?.grade===1));
 const pool=available.filter(r=>!r.refinement),chosen=[],covered=new Set();
 while(pool.length&&chosen.length<Math.max(0,limit-1)){
  pool.sort((a,b)=>recipeRoots(b.id).filter(r=>!covered.has(r)).length-recipeRoots(a.id).filter(r=>!covered.has(r)).length||a.name.localeCompare(b.name));
  const r=pool.shift();chosen.push(r);recipeRoots(r.id).forEach(root=>covered.add(root));
 }
 const refinements=available.filter(r=>r.refinement).sort((a,b)=>Number(covered.has(a.root))-Number(covered.has(b.root))||a.name.localeCompare(b.name));
 if(chosen.length<limit&&refinements.length)chosen.push(refinements.shift());
 for(const r of [...pool,...refinements]){if(chosen.length>=limit)break;chosen.push(r);}
 return chosen;
}
export const keyOf = (x, z) => x + "," + z;
// Count each occurrence in the ordered route (waypoint joins are already deduplicated).
export function routePassCounts(route) {
  const counts=new Map();
  for(const p of route??[]){
    const key=keyOf(p.x,p.z);
    counts.set(key,(counts.get(key)??0)+1);
  }
  return counts;
}
export function inAttackRange(tower,x,z) {
  return Math.hypot(x-tower.x,z-tower.z)<=tower.range;
}
// Grid cells whose centers are within the same Euclidean radius used in combat.
export function rangeCells(tower) {
  if(!tower||!Number.isFinite(tower.range)||tower.range<0)return [];
  const cells=[];
  for(let x=0;x<SIZE;x++)for(let z=0;z<SIZE;z++){
    if((x!==tower.x||z!==tower.z)&&inAttackRange(tower,x,z))cells.push({x,z});
  }
  return cells;
}
export const inside = (x, z) => Number.isInteger(x) && Number.isInteger(z) && x >= 0 && z >= 0 && x < SIZE && z < SIZE;
// The two portal plazas each reserve four cells but remain walkable.
export function portalArea(x,z){
  if(!inside(x,z))return null;
  if(x<2&&z<2)return "Start";
  if(x>=SIZE-2&&z>=SIZE-2)return "Exit";
  return null;
}
export const protectedTile = (x, z) => !!portalArea(x,z)||STOPS.some(p => p.x === x && p.z === z);
// Corner coordinates remain the visual anchors; route endpoints may be any
// of the four protected plaza cells.
export function portalCells(name){
  if(name!=="Start"&&name!=="Exit")return [];
  const edge=name==="Start"?0:SIZE-2;
  return [{x:edge,z:edge},{x:edge+1,z:edge},{x:edge,z:edge+1},{x:edge+1,z:edge+1}];
}
const directions = [[1,0],[0,1],[-1,0],[0,-1]];
export function shortestPath(from, to, occupied) {
  const queue = [[from.x, from.z]], parents = new Map(), origin = keyOf(from.x,from.z);
  parents.set(origin, null);
  for (let head = 0; head < queue.length; head++) {
    const [x, z] = queue[head], here = keyOf(x,z);
    if (x === to.x && z === to.z) {
      const path = []; let current = here;
      while (current) {
        const [px,pz] = current.split(",").map(Number);
        path.push({x:px,z:pz}); current = parents.get(current);
      }
      return path.reverse();
    }
    for (const [dx,dz] of directions) {
      const nx=x+dx, nz=z+dz, next=keyOf(nx,nz);
      if (!inside(nx,nz) || occupied.has(next) || parents.has(next)) continue;
      parents.set(next,here); queue.push([nx,nz]);
    }
  }
  return null;
}
export function occupiedCells(game, extra = null) {
  const set = new Set(game.walls);
  for (const tower of game.towers) set.add(keyOf(tower.x,tower.z));
  for (const piece of game.placements) set.add(keyOf(piece.x,piece.z));
  if (extra) set.add(extra);
  return set;
}
// Choose the shortest legal leg over all possible cells of a portal.
// Ties are deterministic, so the preview and actual wave always agree.
function shortestPortalLeg(fromCells,toCells,blocked){
  let best=null;
  for(const from of fromCells)for(const to of toCells){
    if(blocked.has(keyOf(from.x,from.z))||blocked.has(keyOf(to.x,to.z)))continue;
    const path=shortestPath(from,to,blocked);
    if(path&&(!best||path.length<best.length))best=path;
  }
  return best;
}
export function calculateRoute(game, extra = null) {
  const occupied = occupiedCells(game, extra);
  const result = [];
  for (let i = 1; i < STOPS.length; i++) {
    // Numbered seals are protected from construction, but walkable on every leg.
    const segmentBlocks = new Set(occupied);
    // Only the first and last legs may use their respective portal plazas.
    for(let x=0;x<2;x++)for(let z=0;z<2;z++){
      if(i!==1)segmentBlocks.add(keyOf(x,z));
      if(i!==STOPS.length-1)segmentBlocks.add(keyOf(SIZE-1-x,SIZE-1-z));
    }
    const segment=i===1
      ?shortestPortalLeg(portalCells("Start"),[STOPS[i]],segmentBlocks)
      :i===STOPS.length-1
        ?shortestPortalLeg([STOPS[i-1]],portalCells("Exit"),segmentBlocks)
        :shortestPath(STOPS[i-1],STOPS[i],segmentBlocks);
    if (!segment) return null;
    result.push(...(i === 1 ? segment : segment.slice(1)));
  }
  return result;
}
// Waypoint order is based on the actual routed path, not geographic proximity.
export function checkpointIndices(route){
  let cursor=0;
  return STOPS.map(stop=>{
    const index=(route??[]).findIndex((p,i)=>i>=cursor&&(
      stop.name==="Start"||stop.name==="Exit"
        ?portalArea(p.x,p.z)===stop.name
        :p.x===stop.x&&p.z===stop.z));
    if(index>=0)cursor=index+1;
    return index;
  });
}
export function checkpointStates(game,indices=checkpointIndices(game.route)){
  const active=game.phase==="combat"||game.phase==="gameover";
  const progress=active?(game.waveFrontier??-1):-1;
  // Start is an entrance, not the next objective. Pulse seal I before the first spawn.
  const next=game.phase==="combat"?indices.findIndex((n,i)=>i>0&&n>=0&&n>progress):-1;
  return indices.map((n,i)=>active&&n>=0&&n<=progress?"reached":i===next?"focus":"dormant");
}
// Percentages interpolate between chapter milestones; all draws use injected RNG.
function progressionWeights(wave,rows){
  const w=Math.max(1,wave);
  for(let i=1;i<rows.length;i++){
    if(w<=rows[i][0]){
      const [a,...left]=rows[i-1],[b,...right]=rows[i];
      const t=(w-a)/(b-a);
      return left.map((v,j)=>v+(right[j]-v)*t);
    }
  }
  return rows.at(-1).slice(1);
}
function weightedIndex(weights,rng){
  let n=Math.max(0,Math.min(1-Number.EPSILON,rng()))*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<weights.length;i++){if(weights[i]>0&&n<weights[i])return i;n-=weights[i];}
  return weights.findLastIndex(v=>v>0);
}
export const MATERIAL_TIERS=GRADES.map((n,i)=>({id:"grade-"+(i+1),name:"Grade "+n,types:Object.keys(ROOTS).map(root=>gradeType(root,i+1))}));
const DRAW_CURVE=[[1,100,0,0,0,0,0],[5,75,25,0,0,0,0],[10,50,35,15,0,0,0],[20,28,28,25,14,5,0],[30,18,20,24,20,13,5],[40,12,15,20,23,20,10]];
export function materialOdds(wave,roots=SCROLL_ROOTS){const w=progressionWeights(wave,DRAW_CURVE);return MATERIAL_TIERS.map((t,i)=>({...t,types:t.types.filter(type=>roots.includes(MATERIALS[type].root)),chance:w[i]}));}
export function materialTier(type){return MATERIAL_TIERS.find(t=>t.types.includes(type));}
export function drawMaterial(wave,rng=Math.random,roots=SCROLL_ROOTS){
 if(!roots.length)throw Error("Choose scrolls before drawing.");
 const t=MATERIAL_TIERS[weightedIndex(progressionWeights(wave,DRAW_CURVE),rng)];
 const types=t.types.filter(type=>roots.includes(MATERIALS[type].root));
 return types[Math.max(0,Math.min(types.length-1,Math.floor(rng()*types.length)))];
}
function newHand(game, rng) {
  game.waveFrontier=-1;
  // Only pre-existing tiles are removable this round, not the five new placements.
  game.olderTiles = new Set([...game.walls, ...game.towers.map(t=>keyOf(t.x,t.z))]);
  game.hand = Array.from({length:5}, () => drawMaterial(game.wave,rng,game.scrollRoots));
  prepareWavePlans(game,rng);
  game.used = [];
  game.placements = [];
  game.selectedHand = 0;
  game.selectedPlaced = null;
  game.selectedTowers = [];
  game.phase = "place";
  game.message = isBossWave(game.wave)?"Boss chapter! Place all five elements, then keep one.":"Place all five elements, then keep one.";
}
export function createGame(rng = Math.random, roots = SCROLL_ROOTS) {
  if(roots!==null&&roots!==SCROLL_ROOTS&&!validScrolls(roots))throw Error("Choose exactly five distinct scrolls.");
  const game = { nextId:0, scrollRoots:Object.freeze(roots===null?[]:[...roots]), wave:1, lives:MAX_PURITY, kills:0, phase:roots===null?"select":"place", walls:new Set(), towers:[], placements:[],
    enemies:[], shots:[], mobDeaths:[], mobEscapes:[], hand:[], used:[], selectedHand:0, selectedPlaced:null, selectedTowers:[],
    spawnClock:0, spawned:0, spawnTotal:0, spawnSequence:0, route:[], message:"", time:0 };
  game.route = calculateRoute(game);
  if(roots!==null)newHand(game,rng);
  else {game.olderTiles=new Set();game.message="Choose five scrolls.";}
  return game;
}
export function placeElement(game, x, z, handIndex) {
  if (game.phase !== "place") return "Finish the current phase first.";
  if (!inside(x,z) || protectedTile(x,z)) return "That tile is a protected seal, ink pool or parchment.";
  if (game.used.includes(handIndex) || !game.hand[handIndex]) return "Select an unused Atlas element.";
  if (occupiedCells(game).has(keyOf(x,z))) return "This tile is occupied.";
  if(game.race && game.activeWaves.some(w=>w.route.some(p=>p.x===x&&p.z===z))) return "Active ink routes cannot be blocked until their waves clear.";
  const route=calculateRoute(game,keyOf(x,z));
  if (!route) return "That placement blocks a required checkpoint route.";
  const type=game.hand[handIndex],info=elementInfo(type);
  const piece={...info,id:++game.nextId,x,z,type,cooldown:0};
  game.placements.push(piece);
  game.used.push(handIndex);
  game.route=route;
  game.selectedHand = game.hand.findIndex((_,i)=>!game.used.includes(i));
  if (game.used.length===5) {
    game.phase="choose";
    game.message="All five placed. Bind compatible pieces or choose one new defender to keep.";
  } else {
    game.message=(5-game.used.length)+" placements remaining.";
  }
  return null;
}
export function keepElement(game, pieceId) {
  if (game.phase !== "choose") return "Place all five elements first.";
  const chosen=game.placements.find(p=>p.id===pieceId);
  if (!chosen) return "Select a new piece or crafted keeper candidate.";
  for (const piece of game.placements) {
    if (piece.id===chosen.id) {
      const base=piece.crafted?piece:MATERIALS[piece.type];
      const kept={...base,...piece,name:base.name,cooldown:0};delete kept.mixedKeeper;game.towers.push(kept);
    } else game.walls.add(keyOf(piece.x,piece.z));
  }
  game.placements=[];
  game.phase="ready";
  game.selectedPlaced=null;
  game.selectedTowers=[];
  game.route=calculateRoute(game);
  game.message="Element kept. Bind compatible defenders or Seal the Page.";
  return null;
}
export function canDemolish(game,x,z) {
  const key=keyOf(x,z);
  return ["place","choose","ready"].includes(game.phase)
    && inside(x,z) && !protectedTile(x,z)
    && game.olderTiles?.has(key)
    && (game.walls.has(key)||game.towers.some(t=>t.x===x&&t.z===z));
}
export function demolishTile(game,x,z) {
  if(!canDemolish(game,x,z))return "Only older barriers and defenders can be removed during building.";
  const key=keyOf(x,z);
  const oldTower=game.towers.find(t=>t.x===x&&t.z===z);
  game.walls.delete(key);
  if(oldTower){
    game.towers=game.towers.filter(t=>t.id!==oldTower.id);
    game.selectedTowers=game.selectedTowers.filter(id=>id!==oldTower.id);
  }
  game.olderTiles.delete(key);
  game.route=calculateRoute(game);
  game.message=(oldTower?oldTower.name:"Paper barrier")+" removed.";
  return null;
}
export function bindingPool(game){return ["place","choose","ready"].includes(game.phase)?[...game.towers,...game.placements]:[];}
function match(recipe,pool,required=[]){const remaining=[...recipe.ingredients],used=[];
 for(const t of required){const i=remaining.indexOf(t.type);if(i<0||used.some(x=>x.id===t.id))return null;remaining.splice(i,1);used.push(t);}
 for(const type of remaining){const t=pool.find(x=>x.type===type&&!used.some(y=>y.id===x.id));if(!t)return null;used.push(t);}return used;}
export function findRecipe(...types){return ALL_BINDINGS.find(r=>r.ingredients.length===types.length&&r.ingredients.slice().sort().join("|")===types.slice().sort().join("|"))??null;}
// A valid partial selection must be completable using distinct pieces in this phase.
function selectedPieces(pool,ids){const pieces=ids.map(id=>pool.find(t=>t.id===id));return pieces.every(Boolean)&&new Set(ids).size===ids.length?pieces:null;}
export function canSelectBinding(game,...ids){const pool=bindingPool(game),pieces=selectedPieces(pool,ids);return !!pieces&&pieces.length>0&&availableBindings(game).some(r=>match(r,pool,pieces));}
export function bindingOptions(game,sourceId,requiredIds=[sourceId]){
 const pool=bindingPool(game),source=pool.find(t=>t.id===sourceId),required=selectedPieces(pool,[sourceId,...requiredIds.filter(id=>id!==sourceId)]);
 if(!source||!required)return [];
 const options=[];
 for(const recipe of availableBindings(game)){
  if(!match(recipe,pool,required))continue;
  const remaining=[...recipe.ingredients];for(const p of required)remaining.splice(remaining.indexOf(p.type),1);
  const seen=new Set();
  function collect(pieces,left){
   if(!left.length){const key=pieces.map(p=>p.id).sort((a,b)=>a-b).join(",");if(!seen.has(key)){seen.add(key);options.push({source,partner:pieces[1],recipe,pieces});}return;}
   for(const p of pool)if(p.type===left[0]&&!pieces.some(q=>q.id===p.id))collect([...pieces,p],left.slice(1));
  }
  collect(required,remaining);
 }
 return options;
}
export function bindableTowerIds(game){const pool=bindingPool(game);return new Set(pool.filter(t=>availableBindings(game).some(r=>r.ingredients.includes(t.type)&&match(r,pool,[t]))).map(t=>t.id));}
export function bindingMarkerIds(game){
 const pool=bindingPool(game),ids=(game.selectedTowers??[]).filter(id=>pool.some(t=>t.id===id));if(!ids.length)return bindableTowerIds(game);
 const required=selectedPieces(pool,ids);if(!required)return new Set();
 const complete=findRecipe(...required.map(t=>t.type));if(complete)return new Set(ids);
 return new Set(pool.filter(t=>availableBindings(game).some(r=>match(r,pool,ids.includes(t.id)?required:[...required,t]))).map(t=>t.id));
}
export function recipeGuide(game,type){
 const pool=[...game.towers,...game.placements],newIds=new Set(game.placements.map(t=>t.id)),building=["place","choose","ready"].includes(game.phase);
 return availableBindings(game).filter(r=>r.ingredients.includes(type)).map(recipe=>{
  const used=new Set(),ingredients=recipe.ingredients.map(type=>{
   const piece=pool.find(t=>t.type===type&&!used.has(t.id));if(piece)used.add(piece.id);
   const placed=Number(!!piece&&newIds.has(piece.id)),owned=Number(!!piece&&!placed);
   return {type,owned,placed,drawn:0,status:piece?"owned":"missing"};
  });
  const owned=ingredients.filter(i=>i.owned).length,progress=ingredients.filter(i=>i.owned||i.placed).length,available=progress===ingredients.length;
  return {recipe,ingredients,owned,progress,available,temporaryAvailable:ingredients.every(i=>i.placed),scope:"board",canBind:available&&building,crafted:pool.filter(t=>t.type===recipe.id).length};
 }).sort((a,b)=>Number(b.canBind)-Number(a.canBind)||b.progress-a.progress);
}
export function combine(game,...ids){
 if(!["place","choose","ready"].includes(game.phase))return "Binding is available only during building.";
 const pool=bindingPool(game),pieces=selectedPieces(pool,ids);
 if(!pieces||pieces.length<2)return "Select distinct pieces already on the board.";
 const recipe=findRecipe(...pieces.map(t=>t.type));if(!recipe||!availableBindings(game).includes(recipe))return "No available exact-grade recipe exists for these ingredients.";
 const [a,...consumed]=pieces,result={...elementInfo(recipe.id),id:++game.nextId,x:a.x,z:a.z,type:recipe.id,cooldown:0};
 // Any new ingredient uses this round's keeper slot, regardless of destination.
 const temporary=game.placements.some(t=>ids.includes(t.id));
 if(temporary)result.mixedKeeper=game.towers.some(t=>ids.includes(t.id))||pieces.some(t=>t.mixedKeeper);
 game.towers=game.towers.filter(t=>!ids.includes(t.id));game.placements=game.placements.filter(t=>!ids.includes(t.id));
 (temporary?game.placements:game.towers).push(result);
 for(const t of consumed)game.walls.add(keyOf(t.x,t.z));
 for(const t of pieces)game.olderTiles.delete(keyOf(t.x,t.z));
 game.selectedTowers=[result.id];game.selectedPlaced=temporary?result.id:null;
 game.route=calculateRoute(game);game.message=(recipe.refinement?"Refined ":"Crafted ")+recipe.name+(temporary?"! Select it as your keeper at the end of placement.":"!");return null;
}
// Stronger waves reward repeated route coverage and staged crafting.
export function normalWaveStats(wave) {
  // Increase by one per chapter; reach the cap before the chapter 10 boss.
  const count=Math.min(16,7+wave);
  const oldCount=Math.min(35,5+Math.floor((wave-1)*.65));
  const baseHp=16+5*(wave-1)+Math.floor(.8*(wave-1)**2);
  // Once the old curve would exceed the new cap, retain its total HP budget.
  return {
    count,
    hp: Math.round(baseHp*Math.max(1,oldCount/count)),
    speed: 5+Math.min((wave-1)*.1,1.8),
    spawnInterval: Math.max(.42,.60-(wave-1)*.012),
  };
}
export const isBossWave=wave=>Number.isInteger(wave)&&wave>0&&wave%5===0;
export function waveStats(wave){
  const normal=normalWaveStats(wave);
  if(!isBossWave(wave))return {...normal,boss:false};
  const count=Math.min(3,wave/5);
  // Match the weighted normal wave's total health budget, with a 15% premium.
  const weights=mobWeights(wave);
  const average=MOB_TYPES.reduce((sum,type,i)=>sum+weights[i]*Math.round(normal.hp*type.hpFactor),0)/100;
  return {count,hp:Math.ceil(normal.count*average*1.15/count),
    speed:Math.round(normal.speed*.85*100)/100,spawnInterval:1.8,boss:true};
}
export function startCombat(game,rng=Math.random) {
  if (game.phase!=="ready") return "Complete placement and select a keeper first.";
  prepareWavePlans(game,rng);
  game.phase="combat";
  game.waveFrontier=-1;
  game.spawned=0;
  game.spawnTotal=game.wavePlans[0].roster.length;
  game.spawnClock=waveStats(game.wave).spawnInterval;
  game.enemies=[];
  game.shots=[];
  game.mobDeaths=[];game.mobEscapes=[];
  game.message=isBossWave(game.wave)?"Boss chapter — "+game.wavePlans[0].roster[0].name+" incoming.":"Ink creatures incoming — defend the five Chapter Seals.";
  return null;
}
// UI confirmation is one atomic transition; keepElement remains usable by tests/tools.
export function confirmKeeper(game,id){
  const error=keepElement(game,id);return error||startCombat(game);
}
// Each active recipe gets a shared colour and letter. Multiple distinct recipes
// or multiple legal partners get a magenta marker with all relevant letters.
export function bindingMarkerGroups(game){
 const pool=bindingPool(game),visible=bindingMarkerIds(game),selected=(game.selectedTowers??[]).map(id=>pool.find(t=>t.id===id)).filter(Boolean),palette=["#39e0df","#ffb84f","#8fdb62","#bca1ff","#ff8b80","#70acff"],groups=new Map();
 const exact=selected.length>1?findRecipe(...selected.map(t=>t.type)):null;
 ALL_BINDINGS.forEach((r,i)=>{
  if(!availableBindings(game).includes(r)||exact&&exact.id!==r.id)return;
  for(const t of pool){
   if(!visible.has(t.id)||!r.ingredients.includes(t.type))continue;
   const req=[...selected];if(!req.some(p=>p.id===t.id))req.push(t);if(!match(r,pool,req))continue;
   const left=[...r.ingredients];for(const p of req)left.splice(left.indexOf(p.type),1);
   const alternatives=[...new Set(left)].some(type=>pool.filter(p=>p.type===type&&!req.some(q=>q.id===p.id)).length>left.filter(x=>x===type).length);
   const g=groups.get(t.id)??[];g.push({color:palette[i%palette.length],code:String.fromCharCode(65+i%26)+(i>=26?Math.floor(i/26)+1:""),alternatives,partners:r.ingredients.length-1});groups.set(t.id,g);
  }
 });
 return new Map([...groups].map(([id,g])=>{const multi=g.length>1||g.some(x=>x.alternatives);return [id,{color:multi?"#f47fe8":g[0].color,codes:g.map(x=>x.code),multi,partners:Math.max(...g.map(x=>x.partners))}];}));
}
export function beginNextWave(game,rng=Math.random) {
  game.wave++;
  newHand(game,rng);
}
// Normal enemy categories retain their existing weighted stat modifiers.
export const MOB_TYPES=[
  {id:"blot",name:"Ink Blot",category:"Easy",hpFactor:1,speedFactor:.90,color:0x80cba2},
  {id:"crawler",name:"Blot Crawler",category:"Standard",hpFactor:1.15,speedFactor:1,color:0x93b9ec},
  {id:"wisp",name:"Ink Wisp",category:"Swift",hpFactor:.90,speedFactor:1.22,color:0xb9a3ef},
  {id:"scarab",name:"Paper Scarab",category:"Heavy",hpFactor:1.65,speedFactor:.78,color:0xe4bc72},
  {id:"serpent",name:"Stain Serpent",category:"Elite",hpFactor:2.10,speedFactor:1.05,color:0xed8a85},
  {id:"quill",name:"Quill Stalker",category:"Swift",hpFactor:1.32,speedFactor:1.16,color:0x48cfbf,unlock:7},
  {id:"moth",name:"Parchment Moth",category:"Swift",hpFactor:1.04,speedFactor:1.28,color:0xf4dfb0,unlock:8},
  {id:"wax",name:"Wax Colossus",category:"Heavy",hpFactor:2.3,speedFactor:.68,color:0xfa9b49,unlock:9},
  {id:"burrower",name:"Ink Burrower",category:"Standard",hpFactor:1.65,speedFactor:1.10,color:0xd9aa59,unlock:11},
  {id:"revenant",name:"Obsidian Revenant",category:"Heavy",hpFactor:2.15,speedFactor:.84,color:0xc1c8df,unlock:12},
  {id:"mirror",name:"Mirror Shade",category:"Swift",hpFactor:1.25,speedFactor:1.30,color:0x8ee7f8,unlock:13},
  {id:"bloom",name:"Abyssal Bloom",category:"Elite",hpFactor:2.45,speedFactor:.90,color:0xf47ab6,unlock:14}
];
export const BOSS_TYPE=Object.freeze({id:"boss",name:"Ink Sovereign",category:"Boss",hpFactor:1,speedFactor:1,color:0xffc45e});
export const BOSS_TYPES=Object.freeze([BOSS_TYPE,Object.freeze({id:"scribe",name:"Hollow Scribe",category:"Boss",hpFactor:1,speedFactor:1,color:0x8e9dff}),Object.freeze({id:"unwritten",name:"The Unwritten",category:"Boss",hpFactor:1,speedFactor:1,color:0xf2eee5})]);
export const BASE_MOB_ROSTER=Object.freeze([...MOB_TYPES,...BOSS_TYPES]);
export const mobVisualTier=wave=>Math.min(4,Math.max(1,Math.floor((wave-1)/15)+1));
export const MOB_FORM_NAMES=Object.freeze(["","Ascended","Corrupted","Mythic"]);
function mobForm(wave,type){const tier=mobVisualTier(wave);return {...type,tier,name:tier===1?type.name:MOB_FORM_NAMES[tier-1]+" "+type.name};}
function bossFor(wave){return BOSS_TYPES[(Math.floor(wave/5)-1)%BOSS_TYPES.length];}
const MOB_CURVE=[
  [1,70,25,5,0,0],[5,40,35,15,10,0],[10,20,30,25,20,5],
  [20,10,15,25,30,20],[30,5,10,20,35,30]
];
// Preserve opening probabilities, then blend unlocked families into the existing pool.
function mobWeights(wave){
  const legacy=progressionWeights(wave,MOB_CURVE);
  const extra=MOB_TYPES.slice(5).map(t=>Math.max(0,Math.min(1,(wave-t.unlock+1)/4)));
  const total=extra.reduce((a,b)=>a+b,0),share=Math.min(65,total*11);
  return [...legacy.map(w=>w*(100-share)/100),...extra.map(w=>total?share*w/total:0)];
}
// Opening chapters teach one family at a time. Small scouting groups introduce
// the next family near the end of the roster; bosses retain their own chapters.
const OPENING_MIX={
  1:[0,0,0],2:[0,1,1],3:[1,2,2],4:[2,3,2],
  6:[3,4,2],7:[4,5,1],8:[5,6,2],9:[6,7,2],
  11:[7,8,2],12:[8,9,2],13:[9,10,3],14:[10,11,3]
};
function openingMix(wave){
  const entry=OPENING_MIX[wave];
  if(!entry)return null;
  const [primary,secondary,support]=entry;
  return [[primary,normalWaveStats(wave).count-support],[secondary,support]];
}
function rosterWeights(wave){
  const mix=openingMix(wave);
  if(!mix)return mobWeights(wave);
  const total=normalWaveStats(wave).count,weights=MOB_TYPES.map(()=>0);
  for(const [index,count] of mix)weights[index]+=100*count/total;
  return weights;
}
export function mobOdds(wave){
  if(isBossWave(wave))return [{...mobForm(wave,bossFor(wave)),chance:100}];
  const weights=rosterWeights(wave);
  return MOB_TYPES.map((type,i)=>({...mobForm(wave,type),chance:weights[i]}));
}
export function mobTypeFor(wave,rng=Math.random){
  if(isBossWave(wave))return mobForm(wave,bossFor(wave));
  return mobForm(wave,MOB_TYPES[weightedIndex(rosterWeights(wave),rng)]);
}
export function mobStats(wave,type){
  const base=type.category==="Boss"?waveStats(wave):normalWaveStats(wave);
  return {hp:Math.max(1,Math.round(base.hp*type.hpFactor)),speed:Math.round(base.speed*type.speedFactor*100)/100};
}
// Roll each roster once, before it becomes visible. Retain the announced
// next roster when the chapter advances; combat consumes it in spawn order.
export function planWave(wave,rng=Math.random){
  const count=waveStats(wave).count;
  if(isBossWave(wave))return {wave,roster:Array.from({length:count},()=>mobTypeFor(wave,rng))};
  const mix=openingMix(wave);
  if(mix){
    const roster=mix.flatMap(([index,n])=>Array.from({length:n},()=>mobForm(wave,MOB_TYPES[index])));
    return {wave,roster};
  }
  // Chapters 16–24 gradually relax the dominant family before fully mixed
  // weighted waves take over. The random primary uses the same unlocked pool.
  if(wave<25){
    const primary=mobTypeFor(wave,rng);
    const fraction=.70-.20*Math.max(0,Math.min(1,(wave-16)/8));
    const dominant=Math.max(Math.floor(count/2)+1,Math.floor(count*fraction)+1);
    const roster=Array.from({length:count},(_,i)=>i<dominant?{...primary}:mobTypeFor(wave,rng));
    return {wave,roster};
  }
  return {wave,roster:Array.from({length:count},()=>mobTypeFor(wave,rng))};
}
function prepareWavePlans(game,rng){
  const previous=game.wavePlans??[];
  game.wavePlans=[game.wave,game.wave+1].map(wave=>previous.find(plan=>plan.wave===wave)??planWave(wave,rng));
}
export function upcomingWave(game){
  return game.wavePlans?.find(plan=>plan.wave===game.wave+(game.phase==="combat"?1:0));
}
export function summarizeWave(plan){
  const counts=new Map();
  for(const type of plan.roster){
    const row=counts.get(type.id);
    if(row)row.count++;
    else counts.set(type.id,{...type,...mobStats(plan.wave,type),count:1});
  }
  return [...counts.values()].sort((a,b)=>b.count-a.count||BASE_MOB_ROSTER.findIndex(t=>t.id===a.id)-BASE_MOB_ROSTER.findIndex(t=>t.id===b.id));
}
function spawnEnemy(game,group=null) {
  const wave=group?.wave??game.wave,route=group?.route??game.route;
  const variant=(group?.plan??game.wavePlans[0]).roster[group?.spawned??game.spawned],{hp,speed}=mobStats(wave,variant);
  game.spawnSequence=(game.spawnSequence??0)+1;
  game.enemies.push({id:++game.nextId,variant:variant.id,name:variant.name,category:variant.category,categoryColor:variant.color,boss:variant.category==="Boss",tier:variant.tier??1,
    age:0,progress:0,x:route[0].x,z:route[0].z,hp,maxHp:hp,speed,statuses:{},controlLock:0,wave});
  if(group)group.spawned++;else game.spawned++;
}
export function stepCombat(game,dt,rng=Math.random) {
  if(game.race?game.phase==="gameover":game.phase!=="combat") return;
  // Render-only events survive the final kill and chapter transition; never retain dead combat targets.
  game.mobDeaths=[];game.mobEscapes=[];
  dt=Math.min(Math.max(dt,0),.1);
  game.time+=dt;
  if(game.race){
    for(const group of game.activeWaves){
      group.clock+=dt;
      if(group.spawned<group.plan.roster.length&&group.clock>=group.interval){group.clock-=group.interval;spawnEnemy(game,group);}
    }
  }else{
    game.spawnClock+=dt;
    const spawnInterval=waveStats(game.wave).spawnInterval;
    if(game.spawned<game.spawnTotal && game.spawnClock>=spawnInterval) {
      game.spawnClock-=spawnInterval;
      spawnEnemy(game);
    }
  }
  const routes=game.race?new Map(game.activeWaves.map(w=>[w.wave,w.route])):null;
  for(const enemy of game.enemies) {
    const route=routes?.get(enemy.wave)??game.route;
    enemy.erosionTime=Math.max(0,(enemy.erosionTime??0)-dt);if(!enemy.erosionTime)enemy.erosion=0;enemy.linkTime=Math.max(0,(enemy.linkTime??0)-dt);const distance=advanceMobStatuses(enemy,dt);
    if(enemy.hp<=0)continue;
    enemy.progress+=distance;
    // Remember the furthest live creature even if it dies or exits later this tick.
    if(enemy.hp>0)game.waveFrontier=Math.max(game.waveFrontier??-1,Math.min(enemy.progress,route.length-1));
    const index=Math.floor(enemy.progress), t=enemy.progress-index;
    if(index>=route.length-1) {const end=route.at(-1);enemy.x=end.x;enemy.z=end.z;enemy.progress=route.length-1;enemy.escaped=true;continue;}
    const a=route[index],b=route[index+1];
    enemy.x=a.x+(b.x-a.x)*t;enemy.z=a.z+(b.z-a.z)*t;
  }
  for(const tower of game.towers) {
    tower.cooldown-=dt;
    if(tower.cooldown>0) continue;
    const targets=game.enemies.filter(e=>e.hp>0&&!e.escaped && inAttackRange(tower,e.x,e.z))
      .sort((a,b)=>b.progress-a.progress);
    if(!targets.length) continue;
    const e=targets[0],ab=tower.abilities??[],grade=tower.grade??1,stage=tower.stage??0;
 const aura=game.towers.some(t=>t.id!==tower.id&&t.abilities?.includes("aura")&&Math.hypot(t.x-tower.x,t.z-tower.z)<=2.5);
 const hit=tower.damage*(1+(e.erosion??0));e.hp-=hit;
 if(ab.includes("erosion")){e.erosion=Math.min(.4,.15+grade*.035+stage*.04);e.erosionTime=2.5;}
 if(ab.includes("link")){e.linkTime=2.5;e.linkShare=Math.min(.4,.16+grade*.035+stage*.04);}
 if(e.linkTime>0)for(const linked of targets.filter(x=>x!==e&&x.linkTime>0).slice(0,2))linked.hp-=hit*(e.linkShare??.2);
 if(ab.includes("splash"))for(const near of game.enemies.filter(x=>x!==e&&x.hp>0&&!x.escaped&&Math.hypot(x.x-e.x,x.z-e.z)<=1.15))near.hp-=hit*Math.min(.65,.3+grade*.04+stage*.05);
 tower.hitCount=(tower.hitCount??0)+1;applyTowerStatuses(e,tower);
    let secondary=null;
    if(tower.effect==="chain"||tower.abilities?.includes("beam")) {
      const second=targets[1];
      if(second){
        second.hp-=Math.round(tower.damage*.58);
        secondary={x:second.x,z:second.z,targetId:second.id};
      }
    }
    // Render events carry the exact targets and visual identity; damage timing is unchanged.
    game.shots.push({from:{x:tower.x,z:tower.z},to:{x:e.x,z:e.z},targetId:e.id,
      towerId:tower.id,towerType:tower.type,root:tower.root,family:tower.family,stage:tower.stage??0,abilities:tower.abilities,grade:tower.grade,
      effect:tower.effect,color:tower.color,secondary,ttl:.16});
    tower.cooldown=tower.interval*(aura?.88:1);
  }
  for(const shot of game.shots) shot.ttl-=dt;
  game.shots=game.shots.filter(s=>s.ttl>0);
  const survived=[];
  for(const e of game.enemies){
    if(e.escaped&&e.hp>0) {const before=game.lives;const damage=Math.min(before,escapeDamage(e));game.lives=before-damage;if(damage>0)game.mobEscapes.push({...e,damage,loss:MAX_PURITY-game.lives});continue;}
    if(e.hp<=0) {game.kills++;game.mobDeaths.push({id:e.id,variant:e.variant,categoryColor:e.categoryColor,tier:e.tier,boss:e.boss,x:e.x,z:e.z,progress:e.progress,statuses:{...e.statuses},hp:e.hp,maxHp:e.maxHp});continue;}
    survived.push(e);
  }
  game.enemies=survived;
  if(game.lives===0) {game.phase="gameover";game.message="The final parchment is completely stained. The Atlas is lost.";return;}
  if(game.race){
    const live=new Set(game.enemies.map(e=>e.wave));
    game.activeWaves=game.activeWaves.filter(w=>w.spawned<w.plan.roster.length||live.has(w.wave));
    return;
  }
  if(game.spawned===game.spawnTotal && game.enemies.length===0) {
    beginNextWave(game,rng);
    game.message=isBossWave(game.wave)?"Boss chapter ahead! Prepare your five Atlas elements.":"Chapter defended! Build your next five Atlas elements.";
  }
}

/** Race keeps the existing combat rules but owns the global chapter clock. */
export function enableRace(game){
  game.race=true;
  game.activeWaves=[];
  return game;
}
export function raceCleared(game){
  return !!game.race&&game.lives>0&&game.activeWaves.length===0&&game.enemies.length===0;
}
export function sealRaceBuild(game){
  if(!game.race||game.lives<=0)throw Error("Atlas is not active.");
  if(game.phase==="ready")return;
  // A forced launch retains one candidate (prefer a mixed keeper, then damage).
  // Unplaced draws are forfeited; the player can build the next hand immediately.
  if(game.placements.length){
    const candidate=[...game.placements].sort((a,b)=>Number(!!b.mixedKeeper)-Number(!!a.mixedKeeper)||b.damage-a.damage||a.id-b.id)[0];
    game.phase="choose";
    const error=keepElement(game,candidate.id);
    if(error)throw Error(error);
  }else game.phase="ready";
}
export function launchRaceWave(game,plan,rng=Math.random){
  if(!game.race||game.lives<=0||plan.wave!==game.wave)throw Error("Unexpected race chapter.");
  sealRaceBuild(game);
  const interval=waveStats(plan.wave).spawnInterval;
  game.activeWaves.push({wave:plan.wave,plan,route:game.route.map(p=>({...p})),spawned:0,clock:interval,interval});
  // Build and combat are independent in Race. Existing groups retain their routes.
  beginNextWave(game,rng);
}
