import { MAX_PURITY, escapeDamage } from "./corruption-rules.js?v=42";
import { advanceMobStatuses, applyTowerStatuses } from "./mob-status.js?v=40";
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
export const MATERIALS = {
  paper:   { name: "Paper",   color: 0xe9d9ad, damage: 12, range: 3.1, interval: .72, effect: "dart" },
  ink:     { name: "Ink",     color: 0x7771b4, damage: 8,  range: 3.0, interval: 1.05, effect: "ink" },
  ember:   { name: "Ember",   color: 0xf3a44f, damage: 14, range: 2.8, interval: 1.0, effect: "ember" },
  wax:     { name: "Wax",     color: 0xb85358, damage: 8,  range: 2.7, interval: 1.0, effect: "slow" },
  compass: { name: "Compass", color: 0xd6b36d, damage: 10, range: 3.7, interval: .86, effect: "chain" },
  thread:  { name: "Thread",  color: 0x76b49b, damage: 8,  range: 2.9, interval: .75, effect: "dart" },
  glass:   { name: "Glass",   color: 0x85d7d9, damage: 18, range: 3.3, interval: 1.25, effect: "dart" },
  feather: { name: "Feather", color: 0xc5a5dc, damage: 7, range: 3.2, interval: .42, effect: "dart" },
};
// Prototype recipe graph: 13 families × 3 stages, plus 8 legendary pair recipes.
// Stages and stats are provisional; only basic materials are rolled.
export const RECIPES = [
  ["paper","ink","Quill Stand","ink",19,3.6,0.85,1,"quill-stand"],
  ["quill-stand","thread","Glyph Printer","ink",32,3.95,0.78,2,"quill-stand"],
  ["glyph-printer","glass","Calligraphy Cannon","ink",53,4.35,0.71,3,"quill-stand"],
  ["paper","ember","Paper Lantern","ember",24,3.1,1,1,"paper-lantern"],
  ["paper-lantern","compass","Beacon Tower","ember",41,3.45,0.92,2,"paper-lantern"],
  ["beacon-tower","glass","Dawn Archive","ember",67,3.85,0.84,3,"paper-lantern"],
  ["paper","wax","Seal Press","slow",14,3.5,0.95,1,"seal-press"],
  ["seal-press","thread","Bastion Crest","slow",24,3.85,0.87,2,"seal-press"],
  ["bastion-crest","compass","Royal Bulwark","slow",39,4.25,0.8,3,"seal-press"],
  ["paper","feather","Crane Fold","dart",17,3.7,0.48,1,"crane-fold"],
  ["crane-fold","compass","Whisper Crane","dart",29,4.05,0.44,2,"crane-fold"],
  ["whisper-crane","feather","Thousand-Wing Guardian","dart",48,4.45,0.4,3,"crane-fold"],
  ["paper","compass","Map Marker","chain",20,4,0.88,1,"map-marker"],
  ["map-marker","glass","Survey Engine","chain",34,4.35,0.81,2,"map-marker"],
  ["survey-engine","ink","Grand Atlas Engine","chain",56,4.75,0.74,3,"map-marker"],
  ["wax","thread","Binding Spool","slow",18,3.1,0.7,1,"binding-spool"],
  ["binding-spool","paper","Stitch Net","slow",31,3.45,0.64,2,"binding-spool"],
  ["stitch-net","feather","Living Tapestry","slow",50,3.85,0.59,3,"binding-spool"],
  ["ember","glass","Light Lens","ember",32,3.8,1.15,1,"light-lens"],
  ["light-lens","paper","Prism Lantern","ember",54,4.15,1.06,2,"light-lens"],
  ["prism-lantern","compass","Sevenfold Prism","ember",90,4.55,0.97,3,"light-lens"],
  ["ink","compass","Tracing Needle","chain",18,4.2,0.65,1,"tracing-needle"],
  ["tracing-needle","feather","Wayfinder Quill","chain",31,4.55,0.6,2,"tracing-needle"],
  ["wayfinder-quill","glass","Constellation Array","chain",50,4.95,0.55,3,"tracing-needle"],
  ["ink","wax","Black Seal","ink",19,3.2,0.75,1,"black-seal"],
  ["black-seal","thread","Binding Sigil","ink",32,3.55,0.69,2,"black-seal"],
  ["binding-sigil","paper","Redaction Press","ink",53,3.95,0.63,3,"black-seal"],
  ["ink","ember","Cinder Script","ember",23,3.3,0.82,1,"cinder-script"],
  ["cinder-script","paper","Burning Manuscript","ember",39,3.65,0.75,2,"cinder-script"],
  ["burning-manuscript","glass","Inferno Palimpsest","ember",64,4.05,0.69,3,"cinder-script"],
  ["feather","thread","Wind Kite","dart",16,4.1,0.45,1,"wind-kite"],
  ["wind-kite","compass","Gale Fan","dart",27,4.45,0.41,2,"wind-kite"],
  ["gale-fan","paper","Paper Tempest","dart",45,4.85,0.38,3,"wind-kite"],
  ["ink","glass","Ink Mirror","ink",23,3.5,0.85,1,"ink-mirror"],
  ["ink-mirror","wax","Reflection Plate","ink",39,3.85,0.78,2,"ink-mirror"],
  ["reflection-plate","compass","Nightglass Observatory","ink",64,4.25,0.71,3,"ink-mirror"],
  ["thread","glass","String Prism","chain",24,3.6,0.82,1,"string-prism"],
  ["string-prism","ember","Resonance Bell","chain",41,3.95,0.75,2,"string-prism"],
  ["resonance-bell","wax","Crystal Loom","chain",67,4.35,0.69,3,"string-prism"],
  ["calligraphy-cannon","dawn-archive","Eternal Codex","ink",134,4.8,0.64,4,"legendary"],
  ["royal-bulwark","living-tapestry","Folded Citadel","slow",100,4.7,0.53,4,"legendary"],
  ["thousand-wing-guardian","constellation-array","Skybound Scribe","dart",110,5.4,0.36,4,"legendary"],
  ["grand-atlas-engine","constellation-array","Meridian Engine","chain",119,5.4,0.5,4,"legendary"],
  ["inferno-palimpsest","sevenfold-prism","Solar Palimpsest","ember",172,5,0.62,4,"legendary"],
  ["redaction-press","nightglass-observatory","Erasure Engine","ink",131,4.7,0.57,4,"legendary"],
  ["paper-tempest","crystal-loom","Storm Loom","chain",125,5.3,0.34,4,"legendary"],
  ["living-tapestry","grand-atlas-engine","Keeper's Atlas","slow",119,5.2,0.53,4,"legendary"],
].map(([a,b,name,effect,damage,range,interval,stage,family])=>({
  a,b,id:name.toLowerCase().replaceAll("'","").replaceAll(" ","-"),name,effect,damage,range,interval,stage,family
}));
export const elementInfo = type => MATERIALS[type] ?? RECIPES.find(r=>r.id===type);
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
export const MATERIAL_TIERS=[
  {id:"common",name:"Common",types:["paper","ink","wax"]},
  {id:"refined",name:"Refined",types:["ember","thread","feather"]},
  {id:"rare",name:"Rare",types:["compass","glass"]},
  {id:"relic",name:"Relic · Stage 1",types:RECIPES.filter(r=>r.stage===1).map(r=>r.id)},
  {id:"exalted",name:"Exalted · Stage 2",types:RECIPES.filter(r=>r.stage===2).map(r=>r.id)}
];
const DRAW_CURVE=[
  [1,60,30,10,0,0],[5,48,35,17,0,0],[10,35,32,25,8,0],
  [14,30,30,27,13,0],[20,25,27,28,15,5],[30,20,25,25,22,8]
];
export function materialOdds(wave){
  const weights=progressionWeights(wave,DRAW_CURVE);return MATERIAL_TIERS.map((tier,i)=>({...tier,chance:weights[i]}));
}
export function materialTier(type){return MATERIAL_TIERS.find(t=>t.types.includes(type));}
export function drawMaterial(wave,rng=Math.random){
  const tier=MATERIAL_TIERS[weightedIndex(progressionWeights(wave,DRAW_CURVE),rng)];
  return tier.types[Math.max(0,Math.min(tier.types.length-1,Math.floor(rng()*tier.types.length)))];
}

let nextId=0;
function newHand(game, rng) {
  game.waveFrontier=-1;
  // Only pre-existing tiles are removable this round, not the five new placements.
  game.olderTiles = new Set([...game.walls, ...game.towers.map(t=>keyOf(t.x,t.z))]);
  game.hand = Array.from({length:5}, () => drawMaterial(game.wave,rng));
  prepareWavePlans(game,rng);
  game.used = [];
  game.placements = [];
  game.selectedHand = 0;
  game.selectedPlaced = null;
  game.selectedTowers = [];
  game.phase = "place";
  game.message = isBossWave(game.wave)?"Boss chapter! Place all five elements, then keep one.":"Place all five elements, then keep one.";
}
export function createGame(rng = Math.random) {
  nextId=0;
  const game = { wave:1, lives:MAX_PURITY, kills:0, phase:"place", walls:new Set(), towers:[], placements:[],
    enemies:[], shots:[], mobDeaths:[], mobEscapes:[], hand:[], used:[], selectedHand:0, selectedPlaced:null, selectedTowers:[],
    spawnClock:0, spawned:0, spawnTotal:0, spawnSequence:0, route:[], message:"", time:0 };
  game.route = calculateRoute(game);
  newHand(game,rng);
  return game;
}
export function placeElement(game, x, z, handIndex) {
  if (game.phase !== "place") return "Finish the current phase first.";
  if (!inside(x,z) || protectedTile(x,z)) return "That tile is a protected seal, ink pool or parchment.";
  if (game.used.includes(handIndex) || !game.hand[handIndex]) return "Select an unused Atlas element.";
  if (occupiedCells(game).has(keyOf(x,z))) return "This tile is occupied.";
  const route=calculateRoute(game,keyOf(x,z));
  if (!route) return "That placement blocks a required checkpoint route.";
  const type=game.hand[handIndex],info=elementInfo(type);
  const piece={id:++nextId,x,z,type};
  if(info.stage)Object.assign(piece,{...info,id:piece.id,color:0xe4c67d,crafted:true,grade:1,cooldown:0});
  game.placements.push(piece);
  game.used.push(handIndex);
  game.route=route;
  game.selectedHand = game.hand.findIndex((_,i)=>!game.used.includes(i));
  if (game.placements.length===5) {
    game.phase="choose";
    game.message="All five placed. Bind compatible new elements or choose one to keep.";
  } else {
    game.message=(5-game.placements.length)+" placements remaining.";
  }
  return null;
}
export function keepElement(game, pieceId) {
  if (game.phase !== "choose") return "Place all five elements first.";
  const chosen=game.placements.find(p=>p.id===pieceId);
  if (!chosen) return "Select one of the five newly placed elements.";
  for (const piece of game.placements) {
    if (piece.id===chosen.id) {
      const base=piece.crafted?piece:MATERIALS[piece.type];
      game.towers.push({...piece, ...base, name:base.name, cooldown:0, grade:1});
    } else game.walls.add(keyOf(piece.x,piece.z));
  }
  game.placements=[];
  game.phase="ready";
  game.selectedPlaced=null;
  game.selectedTowers=[];
  game.route=calculateRoute(game);
  game.message="Element kept. Combine two compatible defenders or Seal the Page.";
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
// Contextual guide distinguishes temporary pairs from retained defender pairs.
export function recipeGuide(game,type,scope=game.phase==="choose"?"temporary":"retained") {
  return RECIPES.filter(r=>r.a===type||r.b===type).map(recipe=>{
    const ingredients=[recipe.a,recipe.b].map(material=>{
      const owned=game.towers.filter(t=>t.type===material).length;
      const placed=game.placements.filter(t=>t.type===material).length;
      // Unplaced draws are deliberately secret, including in the crafting guide.
      return {type:material,owned,placed,drawn:0,status:owned?"owned":placed?"candidate":"missing"};
    });
    const owned=ingredients.filter(i=>i.owned>0).length;
    const available=owned===ingredients.length;
    const temporaryAvailable=ingredients.every(i=>i.placed>0);
    const canBind=scope==="temporary"?temporaryAvailable&&game.phase==="choose":available&&["place","ready"].includes(game.phase);
    return {recipe,ingredients,owned,available,temporaryAvailable,scope,canBind,crafted:game.towers.filter(t=>t.type===recipe.id).length};
  }).sort((a,b)=>Number(b.canBind)-Number(a.canBind)||b.owned-a.owned);
}
export function findRecipe(a,b) {
  return RECIPES.find(r => (r.a===a && r.b===b)||(r.a===b && r.b===a)) ?? null;
}
// Binding pools are intentionally separate: new placements in choose, retained towers in ready.
export function bindingPool(game) {
  return game.phase==="choose"?game.placements:["place","ready"].includes(game.phase)?game.towers:[];
}
export function bindableTowerIds(game) {
  const ids=new Set();
  const byType=new Map();
  for(const tower of bindingPool(game)){
    if(!byType.has(tower.type))byType.set(tower.type,[]);
    byType.get(tower.type).push(tower.id);
  }
  for(const r of RECIPES){
    const a=byType.get(r.a),b=byType.get(r.b);
    if(!a?.length||!b?.length||(r.a===r.b&&a.length<2))continue;
    for(const id of a)ids.add(id);
    for(const id of b)ids.add(id);
  }
  return ids;
}
// Board hints are selection-aware; keep the full eligibility set for the codex.
export function bindingOptions(game,sourceId) {
  const pool=bindingPool(game);
  const source=pool.find(t=>t.id===sourceId);
  if(!source)return [];
  return pool.filter(t=>t.id!==sourceId).flatMap(partner=>{
    const recipe=findRecipe(source.type,partner.type);
    return recipe?[{source,partner,recipe}]:[];
  });
}
export function bindingMarkerIds(game) {
  const pool=bindingPool(game);
  const selected=(game.selectedTowers??[]).map(id=>pool.find(t=>t.id===id)).filter(Boolean);
  if(selected.length===0)return bindableTowerIds(game);
  const first=selected[0];
  if(selected.length>=2){
    const second=selected[1];
    return first.id!==second.id&&findRecipe(first.type,second.type)
      ?new Set([first.id,second.id]):new Set();
  }
  const partners=bindingOptions(game,first.id).map(option=>option.partner);
  return partners.length?new Set([first.id,...partners.map(t=>t.id)]):new Set();
}
export function combine(game,idA,idB) {
  if (!["place","choose","ready"].includes(game.phase)) return "Binding is available only during building.";
  const pool=bindingPool(game);
  const a=pool.find(t=>t.id===idA), b=pool.find(t=>t.id===idB);
  if (!a||!b||a.id===b.id) return game.phase==="choose"?"Select two different new temporary elements only.":"Select two different retained defenders.";
  const recipe=findRecipe(a.type,b.type);
  if (!recipe) return "No two-element recipe exists for this pair yet.";
  const result={id:++nextId,x:a.x,z:a.z,type:recipe.id,name:recipe.name,color:0xe4c67d,
    damage:recipe.damage,range:recipe.range,interval:recipe.interval,effect:recipe.effect,cooldown:0,grade:1,crafted:true,stage:recipe.stage,family:recipe.family};
  if(game.phase==="choose"){
    game.placements=game.placements.filter(t=>t.id!==idA&&t.id!==idB);
    game.placements.push(result);
    game.walls.add(keyOf(b.x,b.z));
    game.selectedTowers=[result.id];game.selectedPlaced=result.id;
    game.route=calculateRoute(game);
    game.message="Upgraded to "+recipe.name+"! Keep it or choose another new element.";
    return null;
  }
  game.towers=game.towers.filter(t=>t.id!==idA && t.id!==idB);
  game.walls.add(keyOf(b.x,b.z));
  // The result and its consumed tile are new this round.
  game.olderTiles.delete(keyOf(a.x,a.z));
  game.olderTiles.delete(keyOf(b.x,b.z));
  game.towers.push(result);
  game.selectedTowers=[result.id];
  game.route=calculateRoute(game);
  game.message="Crafted "+recipe.name+"! The second tile is now a paper barrier.";
  return null;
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
  const pool=bindingPool(game),visible=bindingMarkerIds(game);
  const selected=(game.selectedTowers??[]).filter(id=>pool.some(t=>t.id===id));
  const pairs=[];
  for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){
    const a=pool[i],b=pool[j];
    if(!visible.has(a.id)||!visible.has(b.id))continue;
    if(selected.length===1&&!selected.includes(a.id)&&!selected.includes(b.id))continue;
    const recipe=findRecipe(a.type,b.type);if(recipe)pairs.push({a,b,recipe});
  }
  const palette=["#39e0df","#ffb84f","#8fdb62","#bca1ff","#ff8b80","#70acff","#e7e36d","#e8a4c7"];
  const recipes=[...new Set(pairs.map(p=>p.recipe.id))].sort();
  const groups=new Map();
  pairs.forEach(({a,b,recipe})=>{
    const i=recipes.indexOf(recipe.id),code=String.fromCharCode(65+i%26)+(i>=26?String(Math.floor(i/26)+1):"");
    for(const tower of [a,b]){
      if(!groups.has(tower.id))groups.set(tower.id,{recipes:new Map(),partners:0});
      const g=groups.get(tower.id);g.partners++;g.recipes.set(recipe.id,{code,color:palette[i%palette.length]});
    }
  });
  return new Map([...groups].map(([id,g])=>{
    const entries=[...g.recipes.values()].sort((a,b)=>a.code.localeCompare(b.code)),multi=g.partners>1;
    return [id,{color:multi?"#f47fe8":entries[0].color,codes:entries.map(e=>e.code),multi,partners:g.partners}];
  }));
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
function spawnEnemy(game) {
  const variant=game.wavePlans[0].roster[game.spawned],{hp,speed}=mobStats(game.wave,variant);
  game.spawnSequence=(game.spawnSequence??0)+1;
  game.enemies.push({id:++nextId,variant:variant.id,name:variant.name,category:variant.category,categoryColor:variant.color,boss:variant.category==="Boss",tier:variant.tier??1,
    age:0,progress:0,x:game.route[0].x,z:game.route[0].z,hp,maxHp:hp,speed,statuses:{},controlLock:0});
  game.spawned++;
}
export function stepCombat(game,dt,rng=Math.random) {
  if(game.phase!=="combat") return;
  // Render-only events survive the final kill and chapter transition; never retain dead combat targets.
  game.mobDeaths=[];game.mobEscapes=[];
  dt=Math.min(Math.max(dt,0),.1);
  game.time+=dt;
  game.spawnClock+=dt;
  const spawnInterval=waveStats(game.wave).spawnInterval;
  if(game.spawned<game.spawnTotal && game.spawnClock>=spawnInterval) {
    game.spawnClock-=spawnInterval;
    spawnEnemy(game);
  }
  for(const enemy of game.enemies) {
    const distance=advanceMobStatuses(enemy,dt);
    if(enemy.hp<=0)continue;
    enemy.progress+=distance;
    // Remember the furthest live creature even if it dies or exits later this tick.
    if(enemy.hp>0)game.waveFrontier=Math.max(game.waveFrontier??-1,Math.min(enemy.progress,game.route.length-1));
    const index=Math.floor(enemy.progress), t=enemy.progress-index;
    if(index>=game.route.length-1) {const end=game.route.at(-1);enemy.x=end.x;enemy.z=end.z;enemy.progress=game.route.length-1;enemy.escaped=true;continue;}
    const a=game.route[index],b=game.route[index+1];
    enemy.x=a.x+(b.x-a.x)*t;enemy.z=a.z+(b.z-a.z)*t;
  }
  for(const tower of game.towers) {
    tower.cooldown-=dt;
    if(tower.cooldown>0) continue;
    const targets=game.enemies.filter(e=>e.hp>0&&!e.escaped && inAttackRange(tower,e.x,e.z))
      .sort((a,b)=>b.progress-a.progress);
    if(!targets.length) continue;
    const e=targets[0];e.hp-=tower.damage;
    applyTowerStatuses(e,tower);
    let secondary=null;
    if(tower.effect==="chain") {
      const second=targets[1];
      if(second){
        second.hp-=Math.round(tower.damage*.58);
        secondary={x:second.x,z:second.z,targetId:second.id};
      }
    }
    // Render events carry the exact targets and visual identity; damage timing is unchanged.
    game.shots.push({from:{x:tower.x,z:tower.z},to:{x:e.x,z:e.z},targetId:e.id,
      towerId:tower.id,towerType:tower.type,family:tower.family,stage:tower.stage??0,
      effect:tower.effect,color:tower.color,secondary,ttl:.16});
    tower.cooldown=tower.interval;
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
  if(game.spawned===game.spawnTotal && game.enemies.length===0) {
    beginNextWave(game,rng);
    game.message=isBossWave(game.wave)?"Boss chapter ahead! Prepare your five Atlas elements.":"Chapter defended! Build your next five Atlas elements.";
  }
}
