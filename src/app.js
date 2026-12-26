import {seatColor} from "./seat-colors.js";
import {commandHud} from "./command-hud.js?v=illumination1";
import {evolutionPortrait} from "./evolution-art.js?v=painted2";
import {portraitTile} from "./tower-atlas.js?v=painted2";
import {atlasFor,crestSVG,atlasSets} from "./atlases.js?v=illumination1";
import {starter,suggestTile,suggestKeeper} from "./guide.js?v=illumination1";
import {mountPlanner,showPlanDetail,plans} from "./planner.js?v=illumination1";
import { groupBindingOptions } from "./binding-selector.js?v=seal1";
import { towerProfile, inspectorRecipeState, towerBoostView } from "./tower-inspector.js?v=illumination1";

import { issueCommand, atlasCurve, towerForScrolls, MATERIALS, RECIPES, ALL_BINDINGS, REFINEMENTS, SCROLL_ROOTS, SCROLL_COUNT, validScrolls, availableBindings, starterBindings, recipeRoots, createGame, placeElement, keepElement, combineAt, canUndoBinding, undoBinding, bindingDestinations, moveBindingResult, findRecipe, startCombat, stepCombat, keyOf, protectedTile, canBuildOnWall, occupiedCells, calculateRoute, canDemolish, demolishTile, waveStats, isBossWave, recipeGuide, bindableTowerIds, bindingPool, bindingOptions, canSelectBinding, elementInfo, confirmKeeper, STOPS, portalArea, materialTier, materialOdds, mobOdds, mobStats, upcomingWave, summarizeWave, setTowerTarget, recipeAccepts, bindingResultPreview, rankedRoundDamage, boostsFor, boostedCombatStats } from "./logic.js?v=shared1";
import { recipeEntries, rankRecipes, craftingSuggestions, craftingLesson, upgradePath, nextUpgrades, selectedRecipeContext, recipesUsingTower } from "./recipe-tracker.js?v=illumination1";
import { towerIdentity } from "./tower-identity.js?v=illumination1";
import { AtlasScene } from "./scene.js?v=seat1";
import { mobIconSvg } from "./mob-icons.js?v=33";
import { enhanceMobPortrait } from "./mob-portrait-pack.js?v=opening1";
import { AtlasMinimap } from "./minimap.js?v=atlas-trio";
import { MOB_STATUS, towerStatusIds } from "./mob-status.js?v=atlas100";
import { CombatHud } from "./combat-hud.js?v=illumination1";
import { previewMob } from "./mob-inspection.js?v=inkskills1";
import { statIcon, statValue, towerStatValues, statControl, closeStatInfo, statusDescription } from "./stat-icons.js?v=inkskills1";

const $=id=>document.getElementById(id);
$("integrityIcon").append(statIcon("hp"));
const symbol={paper:"▱",ink:"◕",ember:"♨",wax:"✥",compass:"✧",thread:"◎",glass:"◇",feather:"⌁"};
const effects={dart:"Direct attack",ink:"Poison damage over time",ember:"Burn damage",slow:"Slows enemies",chain:"Chain attack"};
let game=createGame(Math.random,null,"turbo"),pending=null,toastTimer=0,hudClock=0;
let shownPhase=game.phase,shownWave=game.wave;
let inspectedType=null,combatTower=null,upcomingInspection=null;
let cardTowerId=null,cardUpgradeId=null,targetingTower=null,cardExpanded=false,bindingMoveId=null,cardBoostRefresh=null;
let lessonDismissed=false,catalogueMode="run";
let recipePins=new Set(),recipeFocus=null,recipeDestination=null,recipeOpen=false,recipePhase=game.phase,recipeSelectedOnly=false,recipeSelectedId=null;
const landscape=()=>window.matchMedia("(orientation: landscape)").matches;
const build=()=>["place","choose","ready"].includes(game.phase);
const at=(item,x,z)=>item.x===x&&item.z===z;
function toast(message,type=null){
  $("toast").replaceChildren(...(type?[towerLabel(type),makeNode("span",""," · "+message)]:[makeNode("span","",message)]));$("toast").hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,3300);
}
const waveNumber=n=>game.race?n:Math.ceil(n/2);
let raceSend=null;
function chosenTowers(){return game.selectedTowers.map(id=>bindingPool(game).find(t=>t.id===id)).filter(Boolean);}
function placementError(x,z){
  if(game.race&&game.enemies.some(e=>Math.round(e.x)===x&&Math.round(e.z)===z))return "Occupied by an enemy.";
  if(protectedTile(x,z))return portalArea(x,z)?"That tile is a protected ink pool or parchment area.":"That tile is a protected seal.";
  if(occupiedCells(game).has(keyOf(x,z))&&!canBuildOnWall(game,x,z))return "That tile is occupied.";
  if(!calculateRoute(game,keyOf(x,z)))return "That placement blocks a required route.";
  return null;
}
function clearPreview(){pending=null;scene.setPlacementPreview(null);}
function clearBindingMove(){bindingMoveId=null;game.bindingMoveSites=[];}
function clearSelection(){
  orders.reset();
  clearBindingMove();
  closeStatInfo();combatTower=null;upcomingInspection=null;cardTowerId=null;cardUpgradeId=null;cardExpanded=false;targetingTower=null;clearPreview();game.inspectedTile=null;game.inspectedMob=null;
  game.selectedPlaced=null;game.selectedTowers=[];
  recipeFocus=null;recipeDestination=null;recipeSelectedOnly=false;recipeSelectedId=null;recipeOpen=false;game.recipeHighlightIds=[];
}
function demolitionTarget(){
  const tile=pending||game.inspectedTile;
  if(!tile||!canDemolish(game,tile.x,tile.z))return null;
  if(pending&&!canBuildOnWall(game,tile.x,tile.z))return null;
  return tile;
}
function preview(x,z){
  clearSelection();
  const error=placementError(x,z);
  pending={x,z,error,handIndex:game.selectedHand};
  scene.setPlacementPreview({x,z},null,!error);
  if(error)toast(error);renderUI();
}
function confirmPlacement(){
  if(game.phase!=="place"||!pending||pending.error||pending.handIndex!==game.selectedHand)return;
  const {x,z}=pending;
  if(game.race)return raceSend("place",{x,z});
  const error=placeElement(game,x,z,pending.handIndex);
  if(error){toast(error);return;}
  clearSelection();shownPhase=game.phase;game.inspectedTile={x,z};
  const piece=game.placements.find(p=>at(p,x,z));
  if(piece){game.selectedTowers=[piece.id];if(game.phase==="choose")game.selectedPlaced=piece.id;}
  scene.update(game);renderUI();
}
function inspect(title,tag,detail,extra="",icon="✦",type=null){
  closeStatInfo();inspectedType=type;
  $("inspector").classList.toggle("expandable",!!type&&(build()||game.phase==="combat"));
  $("inspectGuide").hidden=true;
  $("inspector").setAttribute("aria-label",type?title+" details and combinations":"Selection and wave information");
  $("inspectTitle").textContent=title;$("inspectTag").textContent=tag;$("inspectTag").style.color="";
  $("inspectDetail").replaceChildren(detail);$("inspectExtra").textContent=extra;
  $("inspector").classList.toggle("stat-compact-inspector",!!detail?.classList?.contains("tower-stat-strip"));
  const result=chosenTowers().length>=2?findRecipe(...chosenTowers().map(t=>t.type)):null;
  if(type&&result&&extra.startsWith("Bind →"))$("inspectExtra").replaceChildren(makeNode("span","","Bind → "),towerLabel(result.id));
  $("inspectIcon").replaceChildren(type?towerIcon(type):makeNode("span","",icon));
  $("inspectTitle").style.color=type?towerIdentity(type,elementInfo(type)).color:"";
  $("inspectIcon").classList.toggle("has-tower",!!type);
  if(type){const tile=game.inspectedTile;const actual=tile&&[...game.towers,...game.placements].find(t=>t.type===type&&at(t,tile.x,tile.z));const selected=actual??recipeSelection()?.tower;renderTowerCard(selected?.type===type?selected:{...elementInfo(type),type},tag,extra);}else hideTowerCard();
}

function hideTowerCard(){
 const card=$("towerCodexCard");card.hidden=true;cardBoostRefresh=null;
 $("inspector").removeAttribute("data-tower-view");$("inspector").removeAttribute("data-codex-expanded");cardTowerId=null;cardUpgradeId=null;cardExpanded=false;
}
function portraitFrame(t,profile){
 const frame=makeNode("div","codex-tower-portrait");
 const fallback=towerIcon(t.type??t.id);frame.append(fallback);
 const rank=makeNode("span","codex-tower-rank",t.sig?"✦":t.stage?["","I","II","III","IV","V"][t.stage]:(["","I","II","III","IV","V","VI"][t.grade??1]));
 frame.append(rank);frame.title=profile.rank;
 return frame;
}
function renderTowerCard(t,tag,hint){
 const card=$("towerCodexCard"),type=t.type??t.id;
 if(!type){hideTowerCard();return;}
 const identity=t.id??type;
 const previousScroll=cardTowerId===identity?(card.querySelector(".codex-evolution-strip")?.scrollLeft??0):0;
 if(cardTowerId!==identity){cardTowerId=identity;cardUpgradeId=null;cardExpanded=false;}
 const profile=towerProfile(t);
 card.hidden=false;$("inspector").dataset.towerView="true";$("inspector").dataset.codexExpanded=String(cardExpanded);
 card.style.setProperty("--tower-accent",towerIdentity(type,t).color);
 const main=makeNode("div","codex-tower-main"),portrait=portraitFrame(t,profile),body=makeNode("div","codex-tower-body");
 const header=makeNode("div","codex-tower-title");
 const disclosure=makeNode("button","codex-disclosure",cardExpanded?"Less ▴":"Details ▾");
 disclosure.type="button";disclosure.setAttribute("aria-expanded",String(cardExpanded));disclosure.setAttribute("aria-label",cardExpanded?"Collapse tower details":"Expand tower details");
 disclosure.onclick=()=>{cardExpanded=!cardExpanded;$("inspector").dataset.codexExpanded=String(cardExpanded);disclosure.textContent=cardExpanded?"Less ▴":"Details ▾";disclosure.setAttribute("aria-expanded",String(cardExpanded));disclosure.setAttribute("aria-label",cardExpanded?"Collapse tower details":"Expand tower details");};
 const boostControl=statControl("boost",{label:"Received boosts",description:"",value:"0",multiline:true});
 boostControl.button.classList.add("codex-boost-button");boostControl.button.title="Show received global boosts";
 header.append(makeNode("h2","",t.name),makeNode("span","codex-tower-state",tag),boostControl.button,disclosure);
 const meta=makeNode("div","codex-tower-meta");
 if(t.air)meta.append(makeNode("span","tower-trait","Air ✓"));
 meta.append(makeNode("strong","",profile.power),makeNode("span","",profile.style),makeNode("span","",[t.rarity,profile.rank].filter(Boolean).join(" · ")));
 const desc=makeNode("p","codex-tower-description",profile.description+(profile.detail?" "+profile.detail:""));
 const flavor=makeNode("p","codex-tower-lore",profile.lore);
 const traits=makeNode("div","codex-tower-traits");
 const elements=makeNode("span","codex-tower-elements");
 for(const root of profile.elements){const e=towerIcon(root);e.title=elementInfo(root)?.name??root;elements.append(e);}
 if(profile.elements.length)traits.append(elements);
 for(const text of profile.tags.filter(x=>x!==profile.power&&x!==profile.style)){
  traits.append(makeNode("span","codex-tower-trait",text));
 }
 const stats=makeNode("div","codex-tower-stats"),statControls=[];
 for(const [index,item] of profile.stats.entries()){
  const c=statControl(item.icon,{label:item.label,value:item.value,description:item.explanation});
  c.button.classList.add("codex-stat");if(index>=3)c.button.classList.add("codex-extra-stat");c.button.append(makeNode("small","codex-stat-label",item.label));stats.append(c.button);statControls.push(c);
 }
 if(build()&&game.towers.some(x=>x.id===t.id)&&(t.fixed||["trap","directional"].includes(t.power))){
  const aim=makeNode("button","codex-aim",targetingTower===t.id?"Cancel aim":"Set target");aim.type="button";
  aim.onclick=()=>{targetingTower=targetingTower===t.id?null:t.id;game.message=targetingTower===null?"Targeting cancelled.":"Tap a tile inside the tower range.";renderInspector();};
  stats.append(aim);
 }
 const summary=makeNode("div","codex-tower-summary");summary.append(meta,desc);
 body.append(header,summary,flavor,traits,stats);main.append(portrait,body);
 const evolutions=makeNode("div","codex-evolution");
 const selected=recipeSelection();
 const pool=selected?.pool??trackerPool();
 const entries=rankRecipes(recipeEntries(availableBindings(game).filter(r=>recipeAccepts(r,type)),pool,selected?.tower.id),recipePins,type);
 const heading=makeNode("div","codex-evolution-head");
 heading.append(makeNode("b","","Upgrades"),makeNode("span","",entries.length?entries.length+" paths":t.sig||t.stage===5||t.grade===6?"Final form":"No paths in this loadout"));
 const strip=makeNode("div","codex-evolution-strip");strip.setAttribute("aria-label","Available tower upgrade paths");
 const detail=makeNode("div","codex-evolution-detail");detail.hidden=true;
 function expand(entry,chip){
  const opening=cardUpgradeId!==entry.recipe.id;cardUpgradeId=opening?entry.recipe.id:null;
  strip.querySelectorAll("button").forEach(b=>b.setAttribute("aria-expanded",String(opening&&b===chip)));
  detail.hidden=!opening;detail.replaceChildren();
  if(!opening)return;
  const target=entry.complete?bindingResultPreview(entry.recipe,entry.pieces,game.scrollRoots):towerForScrolls(entry.recipe,game.scrollRoots),next=towerProfile(target);
  const title=makeNode("div","codex-upgrade-title");title.append(towerName(entry.recipe.id),makeNode("span","",next.power+" · "+entry.progress+"/"+entry.ingredients.length+" pieces"));
  const equation=makeNode("div","codex-upgrade-ingredients");
  for(const i of entry.ingredients){
   const p=makeNode("span","codex-ingredient"+(i.piece?" owned":" missing"));
   p.append(towerIcon(i.piece?.type??i.type),makeNode("span","",(i.piece?"✓ ":"")+elementInfo(i.piece?.type??i.type).name));equation.append(p);
  }
  const line=makeNode("div","codex-upgrade-actions");
  const pin=makeNode("button","codex-upgrade-button",recipePins.has(entry.recipe.id)?"Untrack":"Track");pin.type="button";
  pin.onclick=()=>{toggleRecipePin(entry.recipe.id);pin.textContent=recipePins.has(entry.recipe.id)?"Untrack":"Track";};
  const path=makeNode("button","codex-upgrade-button","Full path ↗");path.type="button";path.onclick=()=>openRecipePath(entry.recipe.id,false);
  line.append(pin);if(!entry.recipe.refinement)line.append(path);
  if(canBindEntry(entry)&&entry.pieces.some(p=>p.id===selected?.tower.id)){
   const bind=makeNode("button","codex-upgrade-button ready","Bind");bind.type="button";
   bind.onclick=()=>{const current=recipeEntries([entry.recipe],bindingPool(game),selected.tower.id)[0];if(!canBindEntry(current)||current.pieces[0]?.id!==selected.tower.id){toast("Ingredients are no longer available.");return;}openBindingOptions(current.pieces[0],current.pieces.map(p=>p.id),true);};line.append(bind);
  }
  detail.append(title,makeNode("p","",next.description+(t.damage>0&&target.damage===0?" Role change: no direct damage.":"")),equation,line);
 }
 for(const entry of entries){
  const chip=makeNode("button","codex-upgrade-chip"+(entry.complete?" ready":""));chip.type="button";
  chip.setAttribute("aria-expanded","false");
  chip.setAttribute("aria-label",entry.recipe.name+", "+entry.progress+" of "+entry.ingredients.length+" pieces. Show upgrade details.");
  const icon=towerIcon(entry.recipe.id),label=makeNode("span","codex-chip-text");label.append(makeNode("b","",entry.recipe.name),makeNode("small","",entry.recipe.refinement?"Bind":entry.recipe.powerLabel??"Craft"));
  const progress=makeNode("span","codex-chip-progress");progress.append(makeNode("small","",entry.progress+"/"+entry.ingredients.length));
  const dots=makeNode("span","codex-progress-dots");dots.setAttribute("aria-hidden","true");
  entry.ingredients.forEach(i=>dots.append(makeNode("i",i.piece?"owned":"")));progress.append(dots);
  chip.append(icon,label,progress);chip.onclick=()=>expand(entry,chip);strip.append(chip);
  if(cardUpgradeId===entry.recipe.id){cardUpgradeId=null;expand(entry,chip);}
 }
 if(!entries.length)cardUpgradeId=null;
 const nav=makeNode("div","codex-evolution-nav");
 if(entries.length){
  const prev=makeNode("button","codex-scroll-button","‹"),next=makeNode("button","codex-scroll-button","›");
  prev.type=next.type="button";prev.setAttribute("aria-label","Previous upgrades");next.setAttribute("aria-label","More upgrades");
  prev.onclick=()=>strip.scrollBy({left:-180,behavior:"smooth"});next.onclick=()=>strip.scrollBy({left:180,behavior:"smooth"});
  nav.append(prev,strip,next);
 }
 evolutions.append(heading,nav);
 const usefulHint=hint&&(/Bind|keeper|selected/.test(hint))?makeNode("p","codex-tower-hint",hint):null;
 card.replaceChildren(main,evolutions,detail);strip.scrollLeft=previousScroll;if(usefulHint)card.append(usefulHint);
 // Update just the affected numbers and open popover, not the whole card during combat.
 let lastSignature="";
 cardBoostRefresh=()=>{
  const sources=[],boost=boostsFor(t,game.towers,game.time,sources),view=towerBoostView(t,boost,sources,boostedCombatStats(t,boost));
  const signature=JSON.stringify(view);if(signature===lastSignature)return;lastSignature=signature;
  boostControl.update(String(view.count),view.text);
  boostControl.button.classList.toggle("has-boosts",view.count>0);
  for(const [i,v] of view.values.entries()){
   const c=statControls[i];if(!c)continue;
   const changed=v.value!==v.base;c.button.classList.toggle("is-boosted",changed);
   c.update(v.value,changed?"Base: "+v.base+" → effective: "+v.value+" (global boosts).":"");
  }
 };
 cardBoostRefresh();
}

function towerDetail(t,interactive=false){
  const row=makeNode("span","stat-strip tower-stat-strip");
  if(t.powerLabel){const label=makeNode("span","stat-value",t.powerLabel);label.title=t.activation??"";row.append(label);}
  row.append(...towerStatValues(t).map(([id,value,unit,label])=>interactive?statControl(id,{label,value:String(value)+(unit?unit:"")}).button:statValue(id,value,unit,label)));
  for(const id of towerStatusIds(t)){
    if(interactive){row.append(statControl(id,{label:MOB_STATUS[id].label,description:statusDescription(id)+" Base duration: "+MOB_STATUS[id].duration+"s.",iconOnly:true}).button);continue;}
    const effect=makeNode("span","stat-value stat-effect");
    effect.title=MOB_STATUS[id].label;effect.setAttribute("aria-label",effect.title);
    effect.append(statIcon(id),makeNode("span","",MOB_STATUS[id].label));row.append(effect);
  }
  if(interactive&&build()&&game.towers.some(x=>x.id===t.id)&&(t.fixed||["trap","directional"].includes(t.power))){const aim=makeNode("button","stat-control",targetingTower===t.id?"Cancel aim":"Set target");aim.type="button";aim.onclick=e=>{e.stopPropagation();targetingTower=targetingTower===t.id?null:t.id;game.message=targetingTower===null?"Targeting cancelled.":"Tap a tile inside the tower range.";renderInspector();};row.append(aim);}
  if(t.effect==="chain"&&t.power==="chain"){
    if(interactive){row.append(statControl("chain",{iconOnly:true}).button);return row;}
    const effect=makeNode("span","stat-value stat-effect");effect.title="Chain attack";
    effect.append(statIcon("chain"),makeNode("span","","Chain"));row.append(effect);
  }
  return row;
}
function inspectMaterial(type,tag,extra){
  const m=elementInfo(type);if(!m)return;
  inspect(m.name,tag+" · "+(materialTier(type)?.name??"Crafted"),towerDetail(m,true),extra||effects[m.effect],symbol[type],type);
}
function makeNode(tag,className,text){
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text!=null)el.textContent=text;
  return el;
}
const NEW_PORTRAITS=["quill","moth","wax","scribe","burrower","revenant","mirror","bloom","unwritten"];
function baseMobIcon(id,tier=1){const el=makeNode("span","mob-icon");el.dataset.tier=String(tier);const extra=NEW_PORTRAITS.indexOf(id);if(extra>=0){el.classList.add("cinematic","expanded");el.style.backgroundPosition=(extra%3*50)+"% "+(Math.floor(extra/3)*50)+"%";el.setAttribute("aria-hidden","true");return el;}const index=["blot","crawler","wisp","scarab","boss"].indexOf(id);if(id==="serpent"){el.classList.add("cinematic","serpent");}else if(index>=0){el.classList.add("cinematic");el.style.backgroundPosition=(index*25)+"% center";}else el.innerHTML=mobIconSvg(id);el.setAttribute("aria-hidden","true");return el;}
const newPortraits=["hare","ram","cricket","mole","pangolin","squid","fox","mask","jelly","dragonfly","ray"];
function mobIcon(id,tier=1,animated=false){
 if(id==="spider"){
   const el=makeNode("span","mob-icon cinematic");
   el.dataset.tier=String(tier);
   el.style.background="url('./assets/ink-spider.webp') center / cover no-repeat";
   el.setAttribute("aria-hidden","true");
   return el;
 }
 const slot=newPortraits.indexOf(id);
 if(slot>=0){
   const el=makeNode("span","mob-icon cinematic");
   el.dataset.tier=String(tier);
   el.style.background="url('./assets/ink-eleven.webp') "+slot%4*100/3+"% "+Math.floor(slot/4)*50+"% / 400% 300% no-repeat";
   el.setAttribute("aria-hidden","true");
   return el;
 }
 const cell={raven:"0% 0%",bat:"100% 0%",mantis:"0% 100%",worm:"100% 100%"}[id];
 if(cell){
   const el=makeNode("span","mob-icon cinematic");
   el.dataset.tier=String(tier);
   el.style.background="url('./assets/ink-four.webp') "+cell+" / 200% 200% no-repeat";
   el.setAttribute("aria-hidden","true");
   return el;
 }
 const spot={hopper:[14,14],burrower:[60,48],shard:[92,62]}[id];
 if(spot){
   const el=makeNode("span","mob-icon cinematic");
   el.dataset.tier=String(tier);
   el.style.background="url('./assets/ink-trio.webp') "+spot[0]+"% "+spot[1]+"% / 450% auto no-repeat";
   el.setAttribute("aria-hidden","true");
   return el;
 }
 const el=baseMobIcon(id,tier);enhanceMobPortrait(el,id,animated);return el;}
// Row-major atlas order stays independent of the recipe sort order.

function towerIcon(type){
  const info=elementInfo(type), identity=towerIdentity(type,info);
  const el=makeNode("span","tower-icon");
  el.style.color=identity.color;
  const tile=portraitTile(info);
  if(!tile) el.innerHTML=identity.svg;
  else {
    el.classList.add("painted");
    el.style.setProperty("--sheet",'url("'+tile.url+'")');
    el.style.setProperty("--sheet-size",tile.size);
    el.style.setProperty("--tile",tile.position);
    const level=info.stage||info.grade;
    if(level>1)el.dataset.rank=level;
    const portrait=evolutionPortrait(info);
    if(portrait){
      el.style.setProperty("--art-scale",portrait.scale);
      const detail=makeNode("span","evolutionArt");
      detail.style.backgroundImage='url("'+portrait.url+'")';
      el.append(detail);
    }
  }
  if(info?.sig){
    el.classList.add("signatureIcon");
    delete el.dataset.rank;
    const seal=makeNode("span","signatureCrest");
    seal.innerHTML=crestSVG(info.sig);
    el.append(seal);
  }
  el.setAttribute("aria-hidden","true");return el;
}
function towerName(type){
  const el=makeNode("b","tower-name",elementInfo(type)?.name??type);
  el.style.color=towerIdentity(type,elementInfo(type)).color;return el;
}
function towerLabel(type){
  const el=makeNode("span","tower-label");el.append(towerIcon(type),towerName(type));return el;
}
function towerCard(type,cls="guide-ingredient",caption=""){
  const el=makeNode("div",cls);el.append(towerIcon(type),towerName(type));
  if(caption)el.append(makeNode("small","",caption));return el;
}
function equation(a,b,result,caption="",ingredients=[a,b]){const row=makeNode("div","guide-chain visual-equation"+(ingredients.length===3?" triple":""));ingredients.forEach((type,i)=>{if(i)row.append(makeNode("span","guide-operator","+"));row.append(towerCard(type));});row.append(makeNode("span","guide-operator","→"),towerCard(result,"guide-result",caption));return row;}
const recipeCaption=r=>r.sig?"✦ Signature · "+r.powerLabel:r.refinement?"Grade upgrade":(r.stage===5?"Ultimate":r.stage===4?"Legendary":["","Construct","Advanced","Ascended"][r.stage])+(r.powerLabel?" · "+r.powerLabel:"");
function ingredientCard(item,focus){
 const card=makeNode("div","guide-ingredient "+item.status+(focus===item.type?" focused":""));
 card.append(towerIcon(item.type),towerName(item.type),makeNode("small","ingredient-status",item.placed?"✓ New piece":item.owned?"✓ Retained":"Missing"));
 if(focus===item.type)card.append(makeNode("span","focused-label","Selected"));
 return card;
}
function openGuide(){
  const selected=recipeSelection(),type=selected?.type;
  if(!type)return;
  const material=MATERIALS[type],craftedRecipe=availableBindings(game).find(r=>!r.refinement&&r.id===type);
  if(!material&&!craftedRecipe)return;
  const name=material?.name||craftedRecipe.name;
  $("guideTitle").replaceChildren(towerLabel(type),makeNode("span","dialog-suffix"," · Combinations"));
  const source=$("guideSource");
  source.replaceChildren(towerIcon(type));
  const info=makeNode("div","guide-source-info");
  const owned=game.towers.filter(t=>t.type===type).length;
  info.append(towerName(type),makeNode("small","",owned?owned+" retained on your board":"Not yet retained"),towerDetail(selected.tower));
  source.append(info);
  const entries=recipeGuide(game,type).filter(e=>!e.recipe.refinement),list=$("guideRecipes");
  list.replaceChildren();
  $("guideIntro").textContent=entries.length?(selected.canBind?"New and retained pieces can bind immediately. Any result using a new piece is a keeper candidate.":"Plan combinations for the next building phase."):craftedRecipe?"This is a crafted tower. Its original recipe is shown below.":"No direct crafted combinations use this exact grade with your chosen scrolls.";
  if(material)list.append(makeNode("p","guide-note","Bind two identical pieces to grow the same Common tower by one grade. Mix elements to unlock stronger towers."));
  let originRow=null;
  if(craftedRecipe){
    const row=makeNode("article","guide-recipe");
    row.append(makeNode("h3","","Made from"));
    const chain=makeNode("div","guide-chain"+(craftedRecipe.ingredients.length===3?" triple":""));
    craftedRecipe.ingredients.forEach((key,i)=>{
      if(i)chain.append(makeNode("span","guide-operator","+"));
      const c=makeNode("div","guide-ingredient");
      c.append(towerIcon(key),towerName(key));
      chain.append(c);
    });
    chain.append(makeNode("span","guide-operator","→"));
    const result=makeNode("div","guide-result");
    result.append(towerIcon(type),towerName(type),makeNode("small","","Crafted tower"));chain.append(result);row.append(chain);
    if(!entries.length)row.append(makeNode("p","guide-note","No further upgrades are available with your chosen scrolls."));
    if(!entries.length)list.append(row);
    else originRow=row;
  }
  for(const entry of entries){
    const {recipe,ingredients,available,canBind,crafted}=entry;
    const row=makeNode("article","guide-recipe"+(canBind?" ready":""));
    const title=makeNode("div","guide-recipe-heading");
    const heading=makeNode("h3","");heading.append(towerLabel(recipe.id),makeNode("small",""," · "+recipeCaption(recipe)));title.append(heading);
    const eligible=available;
    const progress=canBind?"Ready to bind":available?"Owned · bind during building":entry.progress+"/"+ingredients.length+" on board";
    title.append(makeNode("span","guide-progress"+(eligible?" complete":""),progress));
    row.append(title);
    const chain=makeNode("div","guide-chain"+(ingredients.length===3?" triple":""));
    ingredients.forEach((ing,i)=>{if(i)chain.append(makeNode("span","guide-operator","+"));chain.append(ingredientCard(ing,type));});chain.append(makeNode("span","guide-operator","→"));
    const result=makeNode("div","guide-result"+(canBind?" unlocked":""));
    result.append(towerIcon(recipe.id),towerName(recipe.id),makeNode("small","",crafted?"Already crafted ×"+crafted:eligible?"Ingredients available":"Target tower"));
    chain.append(result);row.append(chain);
    if(recipe.alternate)row.append(makeNode("small","guide-note","Last piece · "+catalystLabel(recipe)));
    const detail=makeNode("p","guide-note",effects[recipe.effect]+" · ");detail.append(towerDetail(towerForScrolls(recipe,game.scrollRoots)));
    row.append(detail);
    if(!eligible){
      const missing=ingredients.filter(i=>!i.placed&&!i.owned);
      const note="Missing: "+missing.map(i=>missingLabel(recipe,i.type)).join(" + ")+".";
      row.append(makeNode("p","guide-hint",note));
    }
    if(canBind){
      const select=makeNode("button","guide-select","Select ingredients on board");
      select.onclick=()=>{
        if(!["place","choose","ready"].includes(game.phase))return;
        const pool=bindingPool(game);
        const selected=game.inspectedTile&&pool.find(t=>at(t,game.inspectedTile.x,game.inspectedTile.z)&&t.type===type);
        const first=selected||pool.find(t=>t.type===type);
        const option=first&&bindingOptions(game,first.id).find(o=>o.recipe.id===recipe.id);if(!option)return;clearSelection();game.selectedTowers=option.pieces.map(t=>t.id);game.inspectedTile={x:first.x,z:first.z};
        if(game.phase==="choose")game.selectedPlaced=option.pieces.find(p=>game.placements.some(t=>t.id===p.id))?.id??null;
        $("guideDialog").close();scene.update(game);renderUI();
        toast("Ingredients selected. Press Bind.",recipe.id);
      };
      row.append(select);
    }
    list.append(row);
  }
  if(originRow)list.append(originRow);
  $("guideDialog").showModal();
}
function showSelectedRecipes(){
 if(!recipeSelection())return;
 closeStatInfo();recipeSelectedOnly=true;recipeOpen=true;recipeFocus=null;recipeDestination=null;
 renderRecipeHud();scene.update(game);
}
$("inspectGuide").onclick=e=>{e.stopPropagation();showSelectedRecipes();};
const combatHud=new CombatHud($("combatHud"),mobIcon,id=>{
  if(build()){upcomingInspection=null;closeStatInfo();renderInspector();syncUpcomingSelection();renderRecipeHud();return;}
  if(game.phase!=="combat")return;
  game.inspectedTile=null;
  game.inspectedMob=game.enemies.some(e=>e.id===id&&e.hp>0&&!e.escaped)?id:null;
  recipeOpen=false;recipeFocus=null;recipeDestination=null;scene.update(game);renderInspector();renderRecipeHud();
});
function renderInspector(){
  if(game.phase==="combat"){
    const tower=game.inspectedTile&&game.towers.find(t=>at(t,game.inspectedTile.x,game.inspectedTile.z));
    if(tower){
      if(combatTower===tower){cardBoostRefresh?.();return;}
      combatHud.hide();combatTower=tower;
      inspect(tower.name,"Defending",towerDetail(tower,true),"",symbol[tower.type],tower.type);
      return;
    }
    combatTower=null;inspectedType=null;hideTowerCard();
    $("inspector").classList.remove("expandable","stat-compact-inspector");
    $("inspectGuide").hidden=true;
    $("inspector").setAttribute("aria-label","Live wave and creature inspection");
    combatHud.render(game);
    return;
  }
  combatTower=null;
  if(build()&&upcomingInspection){
    const plan=upcomingWave(game),row=plan?.wave===upcomingInspection.wave?previewRows(plan).find(m=>m.id===upcomingInspection.id&&m.wave===upcomingInspection.source):null;
    if(row){
      inspectedType=null;hideTowerCard();$("inspector").classList.remove("expandable","stat-compact-inspector");
      $("inspectGuide").hidden=true;$("inspector").setAttribute("aria-label","Upcoming creature inspection");
      combatHud.renderPreview({...previewMob(row,row.wave??plan.wave),hpLabel:row.hpLabel,speedLabel:row.speedLabel},game);return;
    }
    upcomingInspection=null;
  }
  combatHud.hide();
  if(game.phase==="gameover"){inspect(runAtlas?.name??"Atlas overrun","Game over","Overrun in chapter "+game.wave+" · "+game.kills+" enemies defeated.","Play again to build a new maze.");return;}
  const tile=game.inspectedTile;
  if(tile){
    const {x,z}=tile;
    const piece=game.placements.find(p=>at(p,x,z));
    const tower=game.towers.find(t=>at(t,x,z));
    const removable=canDemolish(game,x,z);
    if(piece){
      const select=chosenTowers(),recipe=select.length>=2?findRecipe(...select.map(t=>t.type)):null;
      const bindable=bindingOptions(game,piece.id).length>0;
      const mat=piece.crafted?piece:MATERIALS[piece.type];
      const hint=recipe?"Bind → "+recipe.name+" · Result remains a keeper candidate":select.length===2?"2/3 selected · Tap the remaining marked ingredient.":bindable?"Bind now with matching new or retained pieces.":game.phase==="choose"?"Choose a keeper to start the wave.":"Placed this round · "+game.used.length+"/"+game.hand.length+" placed";
      inspect(mat.name,bindable?"Bindable · New":piece.crafted?(materialTier(piece.type)?.name??"Upgraded")+" · New":"New · "+(materialTier(piece.type)?.name??"Material"),towerDetail(mat,true),hint,symbol[piece.type]||"✦",piece.type);return;
    }
    if(tower){
      const select=chosenTowers();
      const recipe=select.length>=2?findRecipe(...select.map(t=>t.type)):null;
      inspect(tower.name,bindableTowerIds(game).has(tower.id)?"Bindable":removable?"Older defender":"Defender",towerDetail(tower,true),
        recipe?"Bind → "+recipe.name:select.length===2?"2/3 selected · Tap the remaining marked ingredient.":removable?"Destroy to free its tile"+(["place","ready"].includes(game.phase)?" · Select another to bind":""):"Placed this round · "+effects[tower.effect],symbol[tower.type]||"✦",tower.type);return;
    }
    if(game.walls.has(keyOf(x,z))){
      inspect("Paper barrier",removable?"Older tile":"New tile","Blocks mob movement · No attack",
        removable?"Destroy to reopen this cell.":"Protected until the next chapter.","▱");return;
    }
    if(protectedTile(x,z)){
      const area=portalArea(x,z);
      if(area){inspect(area==="Start"?"Ink pool":"Ancient Scrolls","Sacred · 2×2",area==="Start"?"Creatures emerge from living ink.":"Scroll Integrity "+game.lives+"/100 · Your remaining life. If it reaches 0, the Atlas is lost.","Protected landmark. Cannot build or demolish.");return;}
      const stop=STOPS.find(p=>at(p,x,z)),root=game.scrollRoots[STOPS.indexOf(stop)-1];
      inspect("Chapter seal "+STOPS.indexOf(stop),"Protected",root?elementInfo(root).name.replace(/ I$/,"")+" scroll · Required waypoint":"Required waypoint on the mob route.","Awakens when a creature reaches it. Cannot be removed.","✦");return;
    }
  }
  if(pending&&game.phase==="place"){
    inspect("Unknown element",pending.error?"Invalid tile":canBuildOnWall(game,pending.x,pending.z)?"Replace wall":"Placement preview",pending.error||"Tile "+(pending.x+1)+", "+(pending.z+1)+" · Tap again or press Place","The element is revealed only after placement.","?");return;
  }
  if(game.phase==="place"&&isBossWave(game.wave)&&!game.pending){
    const boss=waveStats(game.wave);
    inspect("Boss chapter "+game.wave,game.used.length+"/"+game.hand.length+" placed",boss.count+" × "+(upcomingWave(game)?.roster[0]?.name??"Boss")+" · "+boss.hp.toLocaleString()+" HP each","Build a maze for sustained damage. Tap an empty tile or older wall to place.","♛");
  }else if(game.phase==="place")inspect("Place a piece",game.used.length+"/"+game.hand.length+" placed","Tap an empty tile or older wall to preview, then place.",game.wave<=3?"Its random element is revealed on placement.":"");
  else if(game.phase==="choose")inspect("Choose your defender","Keep 1","Bind matching pieces or select one defender to keep.",game.race&&game.pending?"Keep one defender to catch up.":"Your other candidates become barriers.");
  else inspect("Ready to defend","Ready","Bind compatible defenders or remove older tiles.","");
}
let shownPreview=null;
function previewRows(plan){
  const rows=new Map();
  for(const mob of summarizeWave(plan)){
    const key=mob.id+":"+mob.tier;
    const row=rows.get(key);
    if(!row){
      rows.set(key,{...mob,minHp:mob.hp,maxHp:mob.hp,minSpeed:mob.speed,maxSpeed:mob.speed});
      continue;
    }
    row.count+=mob.count;
    row.minHp=Math.min(row.minHp,mob.hp);
    row.maxHp=Math.max(row.maxHp,mob.hp);
    row.minSpeed=Math.min(row.minSpeed,mob.speed);
    row.maxSpeed=Math.max(row.maxSpeed,mob.speed);
  }
  const range=(low,high)=>low===high?low:low+"–"+high;
  for(const row of rows.values()){
    row.hpLabel=range(row.minHp.toLocaleString(),row.maxHp.toLocaleString());
    row.speedLabel=range(row.minSpeed.toFixed(2),row.maxSpeed.toFixed(2));
  }
  return [...rows.values()].sort((a,b)=>b.count-a.count);
}
const nextWavePanel=$("nextWave"),nextWaveToggle=$("nextWaveToggle");
function setWavePreviewExpanded(expanded){
  nextWaveToggle.setAttribute("aria-expanded",String(expanded));
  nextWavePanel.dataset.expanded=String(expanded);
  const preview=nextWaveToggle.dataset.preview;
  const label=(expanded?"Collapse":"Expand")+" next wave"+(preview?": "+preview:"");
  nextWaveToggle.title=label;
  nextWaveToggle.setAttribute("aria-label",label);
  $("nextWaveBody").hidden=!expanded;
  $("nextWaveRows").hidden=!expanded;
}
setWavePreviewExpanded(false);
nextWaveToggle.addEventListener("click",()=>{
  setWavePreviewExpanded(nextWaveToggle.getAttribute("aria-expanded")!=="true");
});
nextWavePanel.addEventListener("keydown",event=>{
  if(event.key==="Enter"||event.key===" ")event.stopPropagation();
  if(event.key==="Escape"&&nextWavePanel.dataset.expanded==="true"){
    event.stopPropagation();setWavePreviewExpanded(false);nextWaveToggle.focus();
  }
});
function syncUpcomingSelection(){
  const canInspect=build();
  for(const button of $("nextWaveRows").querySelectorAll("button")){
    button.disabled=!canInspect;
    button.setAttribute("aria-pressed",String(canInspect&&String(upcomingInspection?.source)===button.dataset.source&&upcomingInspection?.id===button.dataset.mobId&&upcomingInspection?.wave===shownPreview?.wave));
  }
}
function inspectUpcoming(plan,row){
  if(!build()||upcomingWave(game)!==plan)return;
  closeStatInfo();
  const same=upcomingInspection?.wave===plan.wave&&upcomingInspection?.id===row.id&&upcomingInspection.source===row.wave;
  upcomingInspection=same?null:{wave:plan.wave,id:row.id,source:row.wave};
  if(upcomingInspection)recipeOpen=false;
  renderInspector();syncUpcomingSelection();renderRecipeHud();
}
function renderWavePreview(){
  const panel=nextWavePanel;
  panel.hidden=["gameover","select","attune"].includes(game.phase);
  if(panel.hidden){setWavePreviewExpanded(false);shownPreview=null;return;}
  const plan=upcomingWave(game);
  if(!plan)return;
  if(plan===shownPreview){syncUpcomingSelection();return;}
  shownPreview=plan;
  const boss=(plan.plans??[plan]).some(p=>isBossWave(p.wave));
  panel.dataset.boss=String(boss);
  $("nextWaveCount").textContent=plan.roster.length+(boss&&!plan.plans?" boss":" mob")+(plan.roster.length===1?"":"s");
  const roster=previewRows(plan);
  const dominant=roster[0];
  if(dominant){
    const portrait=mobIcon(dominant.id,dominant.tier);
    portrait.setAttribute("aria-hidden","true");
    nextWaveToggle.replaceChildren(portrait);
    nextWaveToggle.dataset.preview=dominant.name+" ×"+dominant.count;
  }else{
    nextWaveToggle.textContent="›";
    delete nextWaveToggle.dataset.preview;
  }
  setWavePreviewExpanded(panel.dataset.expanded==="true");
  panel.setAttribute("aria-label","Next wave, "+$("nextWaveCount").textContent+(boss?", boss round":""));
  $("nextWaveRows").replaceChildren(...roster.map(mob=>{
    const row=makeNode("button","next-wave-row");row.type="button";row.dataset.mobId=mob.id;row.dataset.source=String(mob.wave);
    row.title=mob.name+" · "+mob.category+" · "+mob.hpLabel+" HP · ×"+mob.count;
    row.setAttribute("aria-label","Inspect "+row.title);
    const name=makeNode("span","next-wave-name",mob.name);
    name.style.color="#"+mob.color.toString(16).padStart(6,"0");
    const detail=makeNode("small","next-wave-stat");
    detail.append(makeNode("span","next-wave-category",mob.category),statValue("hp",mob.hpLabel));
    const copy=makeNode("span","next-wave-copy");copy.append(name,detail);
    const count=makeNode("b","next-wave-quantity","×"+mob.count);
    row.append(mobIcon(mob.id,mob.tier),copy,count);
    row.addEventListener("click",()=>inspectUpcoming(plan,mob));
    return row;
  }));
  syncUpcomingSelection();
}
let damageExpanded=false,damageShown=null,damageRevision=-1,damageState="";
const damageFormat=new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
function setDamageExpanded(expanded){
  damageExpanded=expanded;
  $("damageToggle").setAttribute("aria-expanded",String(expanded));
  $("damageToggle").title=expanded?"Hide tower damage ranking":"Show tower damage ranking";
  $("damageBody").hidden=!expanded;
  damageShown=null;renderDamageRanking();
}
$("damageToggle").addEventListener("click",()=>setDamageExpanded(!damageExpanded));
function renderDamageRanking(){
  const round=game.roundDamage,panel=$("damageRanking");
  panel.hidden=!round||["select","attune"].includes(game.phase);
  if(panel.hidden){damageShown=null;return;}
  const state=game.phase==="combat"?"Live":game.phase==="gameover"?"Ended":"Last";
  const heading="Wave "+waveNumber(round.wave)+" · "+state;
  if(damageShown===round&&damageRevision===round.revision&&damageState===state)return;
  damageShown=round;damageRevision=round.revision;damageState=state;
  $("damageRound").textContent=heading;
  $("damageTotal").textContent=damageFormat.format(round.total);
  if(!damageExpanded)return;
  const rows=rankedRoundDamage(game),list=$("damageRows"),scroll=list.scrollTop;
  list.replaceChildren(...rows.map((t,i)=>{
    const row=makeNode("div","damage-row");
    const rank=makeNode("span","damage-rank",String(i+1));
    const info=makeNode("div","damage-info");
    const label=makeNode("span","damage-name",t.name??elementInfo(t.type)?.name??t.type);
    label.title=label.textContent+" · tile "+(t.x+1)+", "+(t.z+1);
    const track=makeNode("span","damage-track"),fill=makeNode("span","damage-fill");
    fill.style.width=(rows[0]?.damage>0?t.damage/rows[0].damage*100:0)+"%";
    fill.style.background=towerIdentity(t.type,elementInfo(t.type)).color;
    track.append(fill);info.append(label,track);
    const value=makeNode("b","damage-value",damageFormat.format(t.damage));
    row.append(rank,towerIcon(t.type),info,value);return row;
  }));
  list.scrollTop=scroll;
}
function updateHud(){
  renderDamageRanking();
  $("wave").textContent=game.race?Math.max(1,game.chapter):waveNumber(game.wave);
  if(game.phase==="combat"){
    const seconds=Math.floor(game.waveSeconds??0);
    const clock=Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
    const speed=game.rushSpeed??1;
    const stage=speed>=1.5?"Rage":speed>=1?"Fury":speed>=.85?"Hurry":"Normal";
    const rush=` · ${stage}`;
    $("phase").textContent=(isBossWave(game.wave)||isBossWave(game.wave+1)?"Boss · ":"")+clock+rush;
  }
  const integrity=game.lives;
  $("lives").textContent=String(integrity);$("kills").textContent=game.kills;
  $("scrollIntegrity").dataset.health=integrity<=0?"depleted":integrity<20?"critical":integrity<=60?"damaged":"healthy";
  $("integrityFill").style.width=integrity+"%";
  $("integrityBar").setAttribute("aria-valuenow",String(integrity));
  $("integrityBar").setAttribute("aria-valuetext",integrity+" out of 100 health points remaining");
  $("towerCount").textContent=game.towers.length;
  $("mazeLength").textContent=game.route?game.route.length-1:"—";
  $("enemies").textContent=game.enemies.length;
  if(game.phase==="combat")renderInspector();
}
// Keep the live health indicator in a stable position throughout the run.
let guided=false, lessonSeen=0;
const lessons=[
 ["Protect the exit","Show a good spot",[
  ["Follow the path","Enemies follow the path through the numbered markers. Each escape costs you health. At zero, you lose."],
  ["Build before they arrive","Choose a square beside the path. Tap Place to reveal a random tower."],
  ["Keep one tower","Place seven pieces. Keep one tower to fire at nearby enemies. The others become walls."]]],
 ["Make the path longer","Try building",[
  ["Use the walls","Ground enemies walk around walls. A longer path gives towers more time to shoot. Always leave a path through every seal."],
  ["Build on a wall","Tap an old wall to preview a new piece there. Your previous defender stays, so you can cover another bend."],
  ["Watch the sky","Flying enemies can cross walls. Check the next enemy portrait and look for towers that can hit air."]]],
 ["Combine your towers","Start building",[
  ["Find a match","Tap a tower. If Bind appears, tap it to see what you can make. Recipes shows which pieces go together."],
  ["Trade pieces for power","Combine two identical pieces of the same grade or three pieces from a recipe. You can use towers from earlier waves."],
  ["Keep the result","If you used a new piece, choose the result as your keeper. You can undo a Bind before the wave starts. No match? Keep a tower as usual."]]],
 ["You’re ready to play","Continue playing",[
  ["Read the next wave","Tap the enemy portrait to see what’s coming. Choose a tower that can hit those enemies."],
  ["Watch the clock","After 30 seconds enemies move 10% faster. At 60 seconds the bonus rises to 50% and their ink turns red."],
  ["Try special skills","Advanced towers unlock commands during a wave. Tap a skill to compare its effects. Switching locks that choice for 30 seconds."]]]
];
const lessonBox=document.createElement("dialog");
lessonBox.id="firstSteps";lessonBox.setAttribute("aria-labelledby","lessonTitle");
document.body.append(lessonBox);
function openLesson(n){
 const [title,action,steps]=lessons[n-1];
 const head=makeNode("h2","",title);head.id="lessonTitle";
 lessonBox.replaceChildren(makeNode("small","",n===4?"Tutorial complete":"Lesson "+n+" of 3"),head);
 for(const [label,detail] of steps){
  const line=makeNode("p","");line.append(makeNode("strong","",label+". "),detail);lessonBox.append(line);
 }
 const controls=makeNode("div",""),go=makeNode("button","",action);
 if(n<4){
  const skip=makeNode("button","","End tutorial");
  skip.onclick=()=>{guided=false;lessonBox.close();showGuide();};controls.append(skip);
 }
 go.className="primary";go.autofocus=true;
 go.onclick=()=>{lessonBox.close();if(n===1)$("suggest").click();};
 controls.append(go);lessonBox.append(controls);lessonBox.showModal();
}
function showGuide(){
 const wave=waveNumber(game.wave);
 if(guided&&game.phase==="place"&&wave<=4&&wave>lessonSeen&&landscape()){
  lessonSeen=wave;
  if(wave===4)guided=false;
  openLesson(wave);
 }
 const visible=guided&&wave<=3&&["place","choose","combat"].includes(game.phase);
 $("coach").hidden=!visible;
 for(const id of ["place","keep","combine","suggest"])$(id).classList.remove("coachTarget");
 if(!visible)return;
 const choosing=game.phase==="choose", fighting=game.phase==="combat";
 const pick=choosing?suggestKeeper(game):null;
 const canBind=!$("combine").hidden&&!$("combine").disabled;
 const chosen=game.placements.find(t=>t.id===game.selectedPlaced);
 const valid=pending&&!pending.error;
 $("suggest").hidden=fighting||(choosing?!pick||chosen===pick:!!valid);
 $("suggest").textContent=choosing?"Suggest tower":"Show spot";
 let tip,target;
 if(fighting){
  tip=["Each group of enemies is a wave. Your tower fires automatically when enemies get close.","Tap an enemy to see its health. The heart shows your remaining health.","Watch the timer. Red ink means enemies are moving 50% faster."][wave-1];
 }else if(choosing){
  if(!chosen||$("keep").disabled){
   tip=canBind?"Tap Bind to combine, or select one new tower to keep.":"Tap one new tower near the path. It will defend this wave.";
   target=canBind?"combine":"suggest";
  }else{
   tip=(chosen.name||"Tower")+" selected. Tap Keep and Start, or tap another new tower. The others become walls.";
   target="keep";
  }
 }else if(pending){
  tip=valid?"Tap Place to reveal your tower, or tap a different square.":"You can’t build here. Tap Show spot for a safe square.";
  target=valid?"place":"suggest";
 }else{
  const count=game.used.length;
  const tips=["Tap a square beside the path or use Show spot.","Your five scrolls decide which towers can appear. Try a bend next.","Try the other side of the path. Leave room for enemies to pass.","Cover two stretches of path to give a tower more time to fire.","Walls steer enemies. Keep the path through all seals open.","Two more pieces. Choose another square near the path.","One more piece. Then you’ll choose a defender."];
  tip=count+"/"+game.hand.length+" · "+(wave>1&&canBind?"Tap Bind to see an upgrade, or place another piece.":wave===2&&!count?"Tap an old wall or empty square near your defender.":wave===3&&!count?"Tap Recipes to see combinations, or start placing.":tips[count]);
  target=wave>1&&canBind?"combine":"suggest";
 }
 if(target&&!$(target).hidden)$(target).classList.add("coachTarget");
 $("coachText").textContent=tip;
}
$("skipGuide").onclick=()=>{guided=false;showGuide();};
$("suggest").onclick=()=>{
  if(game.phase==="place"){
    const tile=suggestTile(game);
    if(tile)preview(tile.x,tile.z);
  }else if(game.phase==="choose"){
    const pick=suggestKeeper(game);
    if(pick){clearSelection();handleTile(pick.x,pick.z);}
  }
};
function renderUI(){
  orders.refresh();
  $("app").dataset.phase=game.phase;
  if(game.wave>1 || game.phase==="combat" || game.phase==="gameover"){
    const badge=$("runAtlas");
    if(!badge.hidden)atlasBadge(badge,null);
  }
  $("scrollLoadout").replaceChildren(...game.scrollRoots.map((root,i)=>{const el=elementBadge(root);el.title="Seal "+(i+1);return el;}));
  const hasBoss=isBossWave(game.wave)||(game.turbo&&isBossWave(game.wave+1));
  $("app").dataset.boss=String(hasBoss);
  $("phase").textContent=(hasBoss?"Boss · ":"")+(({place:"Building",choose:"Bind or keep",ready:"Ready",combat:"Defending",gameover:"Overrun"})[game.phase]??game.phase);
  $("bindLegend").hidden=bindableTowerIds(game).size===0;
  const select=chosenTowers(),recipe=select.length>=2?findRecipe(...select.map(t=>t.type)):null;
  const tile=game.inspectedTile;
  const options=select.length&&!recipe?bindingGroups(select[0],select.map(t=>t.id)):[];
  const removable=demolitionTarget();
  $("destroy").hidden=!removable;
  $("destroy").textContent=removable&&game.walls.has(keyOf(removable.x,removable.z))?"Delete wall":"Destroy";
  $("place").hidden=game.phase!=="place"||!pending;$("place").disabled=!pending||!!pending.error;
  const moveTower=select.length===1?select[0]:null;
  $("undoBinding").hidden=!moveTower||!canUndoBinding(game,moveTower.id);
  const moveSites=moveTower?bindingDestinations(game,moveTower.id):[];
  $("moveBinding").hidden=!moveSites.length;$("moveBinding").textContent=bindingMoveId===moveTower?.id?"Cancel move":"Move result";
  $("moveBinding").setAttribute("aria-pressed",String(bindingMoveId!==null));
  $("cancelPreview").hidden=!build()||!(pending||tile||select.length||game.selectedPlaced!=null);
  $("keep").hidden=game.phase!=="choose"||game.selectedPlaced==null;$("keep").disabled=game.selectedPlaced==null;
  $("combine").hidden=!recipe&&!options.length;
  $("combine").disabled=!recipe&&!options.length;
  $("combine").textContent="Bind";
  $("combine").setAttribute("aria-label",recipe?"Bind to create "+recipe.name:"Bind selected element: choose from "+options.length+" distinct tower results");
  $("keep").textContent=game.race?(game.pending?"Select & Continue":"Select & Start"):"Keep and Start";
  $("keep").disabled=game.selectedPlaced==null||!!(game.phase==="choose"&&recipe);
  $("seal").hidden=true;$("seal").disabled=true;
  showGuide();
  $("retry").hidden=game.phase!=="gameover";
  if(game.phase!=="combat")renderInspector();updateHud();renderWavePreview();renderRecipeHud();
}
function handleTile(x,z,mobId=null){
  if(orders.tap(x,z,mobId))return;
  if(bindingMoveId!==null){
    if(!landscape())return;
    if(game.race)return raceSend("moveBinding",{id:bindingMoveId,x,z});
    const error=moveBindingResult(game,bindingMoveId,x,z);
    if(error){toast("Tap a highlighted original ingredient tile, or Cancel move.");return;}
    clearBindingMove();scene.update(game);renderUI();toast("Result moved. You can move it again before the wave.");return;
  }
  if(targetingTower!==null){const id=targetingTower;targetingTower=null;if(game.race)return raceSend("aim",{id,x,z});if(x!=null&&z!=null&&setTowerTarget(game,id,x,z)){game.message="Target set.";scene.update(game);renderUI();}else{game.message="Choose a target inside the tower range.";renderUI();}return;}
  if(!landscape())return;
  recipeFocus=null;recipeDestination=null;game.recipeHighlightIds=[];
  if(game.phase==="combat"){
    closeStatInfo();
    const tower=mobId==null&&game.towers.find(t=>at(t,x,z));
    if(!tower)recipeOpen=false;
    game.inspectedTile=tower?{x,z}:null;game.inspectedMob=game.enemies.some(e=>e.id===mobId&&e.hp>0&&!e.escaped)?mobId:null;scene.update(game);renderInspector();renderRecipeHud();return;
  }
  if(!build())return;
  if(upcomingInspection){upcomingInspection=null;closeStatInfo();}
  if(x==null||z==null){clearSelection();scene.update(game);renderUI();return;}
  const tower=game.towers.find(t=>at(t,x,z)),piece=game.placements.find(t=>at(t,x,z));
  const wall=game.walls.has(keyOf(x,z)),seal=protectedTile(x,z);
  if(!tower&&!piece)recipeOpen=false;
  if(game.phase==="place"&&!tower&&!piece&&(!wall||canBuildOnWall(game,x,z))&&!seal){
    if(pending&&pending.x===x&&pending.z===z&&pending.handIndex===game.selectedHand&&!pending.error)confirmPlacement();
    else preview(x,z);
    return;
  }
  clearPreview();game.inspectedTile={x,z};game.selectedPlaced=null;
  if(piece||tower){
    const item=piece??tower,ids=chosenTowers().map(t=>t.id),idx=ids.indexOf(item.id);
    if(idx>=0){game.selectedTowers=ids.filter(id=>id!==item.id);}
    else if(ids.length&&canSelectBinding(game,...ids,item.id)){game.selectedTowers=[...ids,item.id];}
    else game.selectedTowers=[item.id];
    const remaining=chosenTowers();
    if(game.phase==="choose")game.selectedPlaced=remaining.find(p=>game.placements.some(t=>t.id===p.id))?.id??null;
    if(!game.selectedTowers.includes(item.id)){const last=remaining.at(-1);game.inspectedTile=last?{x:last.x,z:last.z}:null;}
  }else{
    game.selectedTowers=[];
    if(!tower&&!piece&&!wall&&!seal)game.inspectedTile=null;
  }
  scene.update(game);renderUI();
}
const minimap=new AtlasMinimap($("minimapCanvas"));
let minimapClock=0;
function updateMinimap(){
  if($("minimap").hidden)return;
  minimap.draw(game,scene.previewRoute,scene.placementPreview);
}
const orders=commandHud(()=>game,issueCommand,towerIcon,toast);
const scene=new AtlasScene($("world"),handleTile,dt=>{
  if(game.phase==="combat"&&landscape()&&!document.hidden)stepCombat(game,dt*orders.pace(),Math.random,dt);
  if(game.phase!==shownPhase||game.wave!==shownWave){
    shownPhase=game.phase;shownWave=game.wave;clearSelection();renderUI();
  }
  scene.update(game);
  hudClock+=dt;if(hudClock>.15){hudClock=0;updateHud();orders.refresh();}
  minimapClock+=dt;if(minimapClock>=.08&&!$("minimap").hidden){minimapClock=0;updateMinimap();}
});
scene.attach(game);updateMinimap();
// Only visible board pieces are ingredients. Never inspect hidden draws.
function trackerPool(){return game.phase==="combat"||game.phase==="gameover"?game.towers:bindingPool(game);}
function recipeSelection(){return upcomingInspection?null:selectedRecipeContext(game);}
function trackerContext(){return recipeSelection()?.type;}
function trackerEntries(selectedOnly=recipeSelectedOnly){
 const selected=recipeSelection();
 const pool=selectedOnly&&selected?selected.pool:trackerPool();
 return recipeEntries(availableBindings(game).filter(r=>!r.refinement),pool,recipeDestination??selected?.tower.id??chosenTowers()[0]?.id);
}
function canBindEntry(entry){
 const eligible=bindingPool(game);
 return build()&&entry.complete&&entry.pieces.every(p=>eligible.some(t=>t.id===p.id));
}
function recipeTooltip(type){const t=elementInfo(type);return [t.name,recipeCaption(t)||materialTier(type)?.name,...(t.abilities??[]),effects[t.effect]].filter(Boolean).join(" · ");}
function recipeGlyph(type,missing=false){const el=makeNode("span","recipe-glyph"+(missing?" missing":""));el.title=recipeTooltip(type);el.append(towerIcon(type));return el;}
function focusRecipe(id,fromCatalogue=false){
 if(fromCatalogue)$("codexDialog").close();
 const selected=recipeSelection(),recipe=availableBindings(game).find(r=>r.id===id);
 if(recipeSelectedOnly&&selected&&!(recipe&&recipeAccepts(recipe,selected.type)))recipeSelectedOnly=false;
 recipeOpen=true;recipeFocus=recipeFocus===id&&!fromCatalogue?null:id;
 recipeDestination=chosenTowers()[0]?.id??null;
 renderRecipeHud();scene.update(game);
}
function toggleRecipePin(id){
 if(recipePins.has(id))recipePins.delete(id);
 else{if(recipePins.size>=3){toast("Track up to three recipes. Unpin one first.");return;}recipePins.add(id);}
 renderRecipeHud();if($("codexDialog").open)renderAtlas();
}
function compactRecipeRow(entry,catalogue=false){
 const {recipe,ingredients,progress,complete}=entry;
 const row=makeNode("div","recipe-track-row"+(canBindEntry(entry)?" ready":"")+(recipeFocus===recipe.id?" active":""));
 const main=makeNode("button","recipe-track-main");main.type="button";
 main.setAttribute("aria-label",recipe.name+": "+ingredients.map(i=>elementInfo(i.type).name).join(" + ")+", "+progress+" of "+ingredients.length+" ingredients. Show on map.");
 main.setAttribute("aria-pressed",String(recipeFocus===recipe.id));main.onclick=()=>focusRecipe(recipe.id,catalogue);
 const eq=makeNode("span","recipe-track-equation");ingredients.forEach(i=>eq.append(recipeGlyph(i.type,progress>0&&!i.piece)));
 eq.append(makeNode("span","recipe-arrow","→"),recipeGlyph(recipe.id));
 const name=makeNode("span","recipe-track-name",recipe.name);name.title=recipeTooltip(recipe.id);
 main.append(eq,name,makeNode("b","recipe-track-count",progress+"/"+ingredients.length));row.append(main);
 const pin=makeNode("button","recipe-pin",recipePins.has(recipe.id)?"★":"☆");pin.type="button";pin.title=recipePins.has(recipe.id)?"Unpin "+recipe.name:"Track "+recipe.name;pin.setAttribute("aria-label",pin.title);pin.setAttribute("aria-pressed",String(recipePins.has(recipe.id)));pin.onclick=()=>toggleRecipePin(recipe.id);row.append(pin);return row;
}
function renderRecipeHud(){
 const phaseChanged=recipePhase!==game.phase;
 if(phaseChanged){recipePhase=game.phase;recipeFocus=null;recipeDestination=null;}
 const selected=recipeSelection(),selectedId=selected?.tower.id??null;
 const state=inspectorRecipeState(recipeOpen,recipeSelectedId,selectedId,phaseChanged);
 recipeOpen=state.open;
 if(state.changed){
  recipeSelectedId=selectedId;recipeSelectedOnly=false;recipeFocus=null;recipeDestination=null;
  $("recipeHud").querySelector(".recipe-scroll").scrollTop=0;
 }
 if(!selected){recipeSelectedOnly=false;if(state.changed)recipeOpen=false;}
 const allEntries=trackerEntries(),context=selected?.type,matching=recipesUsingTower(allEntries,context);
 const entries=recipeSelectedOnly?matching:allEntries,expanded=recipeOpen===true;
 const ready=entries.filter(canBindEntry).length;
 const filter=$("recipeTowerFilter");
 filter.hidden=!selected;
 filter.setAttribute("aria-pressed",String(recipeSelectedOnly&&expanded));
 if(selected){
  filter.replaceChildren(towerIcon(selected.type),makeNode("span","recipe-filter-label","Build with "+elementInfo(selected.type).name),makeNode("b","recipe-filter-count",String(matching.length)),makeNode("span","recipe-filter-switch",recipeSelectedOnly&&expanded?"All":"Show"));
  filter.title=recipeSelectedOnly&&expanded?"Return to all recipe suggestions":"Show every combination that accepts this tower";
 }
 $("recipeTowerFilter").onclick=()=>{
  if(!recipeSelection())return;
  recipeSelectedOnly=!(recipeSelectedOnly&&expanded);recipeOpen=true;recipeFocus=null;recipeDestination=null;renderRecipeHud();scene.update(game);
 };
 $("recipeHud").hidden=!expanded;
 $("inspector").dataset.view=expanded?"recipes":"details";
 $("recipeDockToggle").setAttribute("aria-expanded",String(expanded));
 $("recipeDockToggle").title=expanded?"Hide recipes":"Show recipes";
 $("recipeToggle").setAttribute("aria-expanded",String(expanded));$("recipeToggle").querySelector(".recipe-chevron").textContent="×";
 $("recipeSummary").textContent=recipeSelectedOnly?matching.length+" combinations":build()?(ready?ready+" ready":entries.length+" combinations"):recipePins.size?recipePins.size+" tracked":"Plan next build";
 $("recipeScope").textContent=build()?"New + retained pieces":"Retained · next build";
 const visible=expanded?(recipeSelectedOnly?rankRecipes(entries,recipePins,context):craftingSuggestions(entries,recipePins,context)):[];
 const lesson=$("recipeLesson");
 lesson.hidden=!expanded||lessonDismissed||!build()||game.wave>3||recipeSelectedOnly;
 if(!lesson.hidden)$("recipeLessonText").textContent=craftingLesson(game.phase,game.used.length,ready>0);
 const active=entries.find(e=>e.recipe.id===recipeFocus);
 if(expanded&&active&&!visible.includes(active))visible.push(active);
 const list=$("recipeTrackList");list.replaceChildren(...visible.map(e=>compactRecipeRow(e)));
 if(expanded&&!visible.length)list.append(makeNode("p","recipe-empty",recipeSelectedOnly?"No crafted combination accepts "+elementInfo(context).name+" with your chosen scrolls. "+(MATERIALS[context]?.grade<6?"Bind two identical pieces to explore other recipes.":""):(game.scrollRoots.length===5?"No crafted combinations are available for these scrolls. You can still bind identical pieces.":"Choose your scrolls to reveal combinations.")));
 $("recipeScope").hidden=!expanded;
 const detail=$("recipeTrackDetail");detail.replaceChildren();detail.hidden=!expanded||!active;
 game.recipeHighlightIds=expanded&&active?active.pieces.map(p=>p.id):[];
 if(detail.hidden)return;
 const pathButton=makeNode("button","recipe-path-button","Upgrade path ↗");pathButton.type="button";pathButton.onclick=()=>openRecipePath(active.recipe.id,false);detail.append(pathButton);
 const upgrades=nextUpgrades(availableBindings(game),active.recipe.id);
 if(upgrades.length){
  const line=makeNode("div","recipe-next-upgrades");line.append(makeNode("small","","Upgrades into:"));
  for(const r of upgrades){const b=makeNode("button","recipe-upgrade-link");b.type="button";b.append(towerLabel(r.id));b.onclick=()=>focusRecipe(r.id);line.append(b);}
  detail.append(line);
 }
 const missing=active.ingredients.filter(i=>!i.piece);
 if(missing.length){detail.append(makeNode("small","","Missing: "+missing.map(i=>missingLabel(active.recipe,i.type)).join(" + ")));return;}
 if(!canBindEntry(active)){detail.append(makeNode("small","","Ingredients found · bind in the next building phase."));return;}
 const destination=makeNode("select","recipe-destination");destination.setAttribute("aria-label","Choose result tile");
 for(const t of bindingPool(game).filter(t=>recipeAccepts(active.recipe,t.type))){
  const opt=makeNode("option","",elementInfo(t.type).name+" ("+(t.x+1)+", "+(t.z+1)+")");opt.value=String(t.id);destination.append(opt);
 }
 destination.value=String(active.pieces[0].id);
 destination.onchange=()=>{recipeDestination=Number(destination.value);renderRecipeHud();scene.update(game);};
 const bind=makeNode("button","recipe-quick-bind","Bind");bind.type="button";bind.title="Create "+active.recipe.name+" on the selected tile";
 bind.onclick=()=>{
  const chosen=recipeEntries([active.recipe],bindingPool(game),Number(destination.value))[0];
  if(!build()||!chosen.complete){toast("This recipe is no longer available.");renderRecipeHud();scene.update(game);return;}
  openBindingOptions(chosen.pieces[0],chosen.pieces.map(p=>p.id),true);
 };
 const line=makeNode("div","recipe-bind-line");line.append(destination,bind);detail.append(makeNode("small","","Result tile"),line);
 if(active.pieces.some(p=>game.placements.some(t=>t.id===p.id)))detail.append(makeNode("small","","Uses a new piece · result must be kept to survive the round."));
}
function elementBadge(root){
 const el=makeNode("span","element-badge"),glyph=towerIcon(root);
 el.append(glyph,makeNode("span","",elementInfo(root).name.replace(/ I$/,"")));return el;
}
function recipeStageLabel(stage){return ["","Construct","Advanced","Ascended","Legendary","Ultimate"][stage]??"Crafted";}
function catalystLabel(recipe){
 return elementInfo(recipe.ingredients[2]).name+" or "+elementInfo(recipe.alternate).name;
}
function missingLabel(recipe,type){
 return recipe.alternate&&type===recipe.ingredients[2]?catalystLabel(recipe):elementInfo(type).name;
}
function recipeEquation(recipe){
 const line=equation(recipe.a,recipe.b,recipe.id,"",recipe.ingredients);
 if(!recipe.alternate)return line;
 const group=makeNode("div","recipe-alternatives");
 group.append(line,makeNode("small","guide-note","Last piece · "+catalystLabel(recipe)));
 return group;
}
function showRecipeRequirements(recipe,roots){
 const required=recipeRoots(recipe.id),missing=required.filter(r=>!roots.includes(r));
 const line=makeNode("div","recipe-requirements");
 for(const root of required){const badge=elementBadge(root);badge.classList.toggle("unselected",missing.includes(root));line.append(badge);}
 return line;
}
function pathStep(recipe,roots,preview){
 const row=makeNode("div","recipe-path-step");
 row.append(makeNode("small","recipe-stage-label",[recipe.rarity,recipeStageLabel(recipe.stage)].filter(Boolean).join(" · ")),recipeEquation(recipe));
 if(preview){
  const missing=recipeRoots(recipe.id).filter(r=>!roots.includes(r));
  row.append(makeNode("small",missing.length?"recipe-unavailable":"recipe-available",missing.length?"Needs "+missing.map(r=>elementInfo(r).name.replace(/ I$/,"")).join(", "):"Compatible with your selection"));
 }
 return row;
}
function openRecipePath(id,preview=catalogueMode==="preview"){
 const recipes=preview?RECIPES:availableBindings(game).filter(r=>!r.refinement);
 const recipe=recipes.find(r=>r.id===id);if(!recipe)return;
 const roots=preview?chosenScrolls:game.scrollRoots;
 $("planDetail").hidden=true;
 if(preview)showPlanDetail(id,{chosen:roots,pins:recipePins,icon:towerIcon,track:toggleRecipePin});
 $("recipePathTitle").replaceChildren(preview?recipe.name:towerLabel(id));
 $("recipePathDialog").scrollTop=0;
 $("recipePathRoots").replaceChildren(showRecipeRequirements(recipe,roots));
 const path=upgradePath(recipes,id),next=nextUpgrades(recipes,id),list=$("recipePathSteps"),out=$("recipePathNext");
 // Different branches may need distinct copies of the same sub-tower.
 const copies=new Map([[recipe.id,1]]);
 for(const step of [...path].reverse()){
   for(const ingredient of step.ingredients)copies.set(ingredient,(copies.get(ingredient)??0)+copies.get(step.id));
 }
 list.replaceChildren(...path.map(r=>{
   const row=pathStep(r,roots,preview),count=copies.get(r.id);
   if(count>1)row.append(makeNode("small","recipe-stage-label","Build "+count+" copies"));
   return row;
 }));
 out.replaceChildren();
 for(const r of next){
  const row=pathStep(r,roots,preview),b=makeNode("button","recipe-path-button","Show full path to "+r.name+" ›");
  b.type="button";b.onclick=()=>openRecipePath(r.id,preview);row.append(b);out.append(row);
 }
 if(!next.length)out.append(makeNode("p","recipe-empty",preview?"No further crafted upgrades.":"No further upgrades with your selected scrolls."));
 $("recipePathIntro").textContent=(recipe.sig?"Exclusive to this five-scroll Atlas. ":"")+"Bind three pieces per step. Higher material grades also work.";
 if(!$("recipePathDialog").open)$("recipePathDialog").showModal();
}
function catalogueCard(entry,preview,roots){
 const {recipe}=entry,row=makeNode("article","catalogue-combination");
 if(preview){
  const title=makeNode("div","catalogue-card-title");title.append(towerLabel(recipe.id));
  const missing=recipeRoots(recipe.id).filter(r=>!roots.includes(r));
  title.append(makeNode("small",missing.length?"recipe-unavailable":"recipe-available",missing.length?missing.length+" more element"+(missing.length===1?"":"s")+" needed":"Compatible"));
  row.append(title,recipeEquation(recipe),showRecipeRequirements(recipe,roots));
 }else row.append(compactRecipeRow(entry,true));
 const next=nextUpgrades(preview?RECIPES:availableBindings(game),recipe.id);
 const footer=makeNode("div","catalogue-card-footer");
 footer.append(makeNode("small","",next.length?"Upgrades into "+next.map(r=>r.name).join(" / "):"Final upgrade"+(preview?"":" for this loadout")));
 const button=makeNode("button","recipe-path-button","View path ↗");button.type="button";button.onclick=()=>openRecipePath(recipe.id,preview);footer.append(button);row.append(footer);
 return row;
}
function renderAtlas(){
 const preview=catalogueMode==="preview",roots=preview?chosenScrolls:game.scrollRoots;
 const list=$("recipes"),query=$("recipeSearch").value.trim().toLowerCase(),root=$("recipeElement").value,mode=$("recipeMode").value;
 const selected=preview?null:recipeSelection();
 const all=preview?recipeEntries(RECIPES,[]):trackerEntries(mode==="selected");
 const compatible=availableBindings({scrollRoots:roots}).filter(r=>!r.refinement);
 $("codexTitle").textContent=preview?"All towers · Atlas Codex":"Your combinations";
 $("codexScrolls").replaceChildren(...roots.map(elementBadge));
 $("codexCount").textContent=preview?compatible.length+" of "+RECIPES.length+" crafted towers compatible with current selection":all.length+" crafted towers possible with your scrolls";
 $("craftingTutorial").hidden=preview;
 $("recipeOdds").hidden=preview;
 $("basicGradeRows").replaceChildren(...(preview?SCROLL_ROOTS:roots).map(root=>{
  const line=makeNode("div","basic-grade-row");line.append(elementBadge(root),makeNode("small","","I → II → III → IV → V → VI"));return line;
 }));
 const examples=$("tutorialExamples");
 examples.replaceChildren();
 if(!preview){
  const starters=craftingSuggestions(recipeEntries(compatible,[]),new Set(),null);
  for(const {recipe:r} of starters){
   const el=makeNode("div","tutorial-equation");el.append(recipeEquation(r));
   const pin=makeNode("button","tutorial-pin",recipePins.has(r.id)?"Tracked ★":"Track recipe ☆");pin.type="button";pin.onclick=()=>toggleRecipePin(r.id);
   const path=makeNode("button","recipe-path-button","Upgrade path ↗");path.type="button";path.onclick=()=>openRecipePath(r.id,false);
   const buttons=makeNode("div","tutorial-actions");buttons.append(pin,path);el.append(buttons);examples.append(el);
  }
  if(!starters.length)examples.append(makeNode("p","recipe-empty","This loadout has no multi-element combinations. Bind matching basic pieces."));
 }
 let entries=all.filter(e=>(!root||recipeRoots(e.recipe.id).includes(root))&&(!query||[e.recipe.name,...e.ingredients.map(i=>elementInfo(i.type).name),...recipeRoots(e.recipe.id).map(r=>elementInfo(r).name)].some(n=>n.toLowerCase().includes(query))));
 if(mode==="starter")entries=entries.filter(e=>e.recipe.stage===1);
 else if(mode==="ready")entries=entries.filter(canBindEntry);
 else if(mode==="selected")entries=recipesUsingTower(entries,selected?.type);
 else if(mode==="tracked")entries=entries.filter(e=>recipePins.has(e.recipe.id));
 else if(mode==="compatible")entries=entries.filter(e=>recipeRoots(e.recipe.id).every(r=>roots.includes(r)));
 else if(mode==="upgrades")entries=entries.filter(e=>e.recipe.stage>1);
 list.replaceChildren();
 for(const stage of [1,2,3,4,5]){
  const group=entries.filter(e=>e.recipe.stage===stage);if(!group.length)continue;
  const heading=makeNode("h3","recipe-stage-heading",recipeStageLabel(stage)+" · "+group.length);list.append(heading);
  for(const entry of rankRecipes(group,recipePins,preview?null:trackerContext()))list.append(catalogueCard(entry,preview,roots));
 }
 if(!entries.length)list.append(makeNode("p","recipe-empty",preview?"No matching crafted towers.":"No matching crafted recipes for this loadout."));
}
$("recipeElement").onchange=renderAtlas;
$("recipeMode").onchange=renderAtlas;
$("dismissRecipeLesson").onclick=()=>{lessonDismissed=true;renderRecipeHud();};
$("recipeSearch").oninput=renderAtlas;
function toggleRecipeHud(){
 recipeOpen=recipeOpen!==true;
 if(recipeOpen){recipeSelectedOnly=false;closeStatInfo();}
 if(!recipeOpen){recipeFocus=null;recipeDestination=null;}
 renderRecipeHud();scene.update(game);
 if(!recipeOpen)$("recipeDockToggle").focus({preventScroll:true});
}
$("recipeToggle").onclick=toggleRecipeHud;
$("recipeDockToggle").onclick=toggleRecipeHud;


$("place").onclick=confirmPlacement;
$("cancelPreview").onclick=()=>{clearSelection();scene.update(game);renderUI();};
$("destroy").onclick=()=>{
  const tile=demolitionTarget();if(!tile)return;
  const tower=game.towers.find(t=>at(t,tile.x,tile.z));
  const name=tower?.name||"paper barrier";
  if(!window.confirm("Destroy "+name+" permanently? This frees the tile but gives no refund."))return;
  if(game.race)return raceSend("destroy",{x:tile.x,z:tile.z});
  const err=demolishTile(game,tile.x,tile.z);
  if(err){toast(err);return;}
  clearSelection();scene.update(game);renderUI();toast("Removed.",tower?.type);
};
$("keep").onclick=()=>{
  const id=game.selectedPlaced;
  const ids=[id];
  const otherMixed=game.placements.filter(p=>!ids.includes(p.id)&&p.mixedKeeper);
  if(otherMixed.length&&!window.confirm("Other crafted candidates used retained towers. Starting combat will turn those candidates into barriers. Continue?"))return;
  if(game.race)return raceSend("select",{id});
  const err=confirmKeeper(game,...ids);if(err){toast(err);return;}
  shownPhase=game.phase;clearSelection();scene.update(game);renderUI();
};
function executeBinding(destinationId,...ids){
  clearBindingMove();
  const pieces=ids.map(id=>bindingPool(game).find(t=>t.id===id)).filter(Boolean).map(t=>({...t}));
  if(game.race)return raceSend("bind",{destinationId,ids});
  const err=combineAt(game,destinationId,...ids);if(err){toast(err);return;}
  upcomingInspection=null;closeStatInfo();
  const result=bindingPool(game).find(t=>t.id===game.selectedTowers[0]);
  game.inspectedTile=result?{x:result.x,z:result.z}:null;
  recipeOpen=false;recipeFocus=null;recipeDestination=null;game.recipeHighlightIds=[];
  if(result)toast(game.placements.some(t=>t.id===result.id)?"Upgrade complete · keeper candidate.":"Upgrade complete.",result.type);
  scene.update(game);scene.bindingEffect(pieces,result);renderUI();
}
function bindingGroups(source,required=[source.id],exact=false){
  return groupBindingOptions(bindingOptions(game,source.id,required),findRecipe,exact?required.length:null);
}
function openBindingOptions(source,required=[source.id],exact=false){
  const currentGroups=()=>bindingGroups(source,required,exact);
  const groups=currentGroups();
  if(!groups.length){toast("No complete binding recipe in this phase.");return;}
  const dialog=$("bindDialog"),container=$("bindChoices");
  $("bindTitle").textContent="Binding · "+groups.length+(groups.length===1?" tower":" towers");
  const strip=makeNode("div","bind-card-strip");
  strip.setAttribute("aria-label","Available binding results");
  const resultPanel=makeNode("div","bind-result-panel");
  resultPanel.id="bindExpandedResult";resultPanel.hidden=true;
  let active=-1,variant=0,destination=null;
  const cards=groups.map(({recipe,variants},i)=>{
    const result=bindingResultPreview(recipe,variants[0].pieces,game.scrollRoots),profile=towerProfile(result);
    const card=makeNode("button","bind-tower-card");card.type="button";
    card.style.setProperty("--tower-accent",towerIdentity(recipe.id,result).color);
    card.setAttribute("aria-expanded","false");card.setAttribute("aria-controls",resultPanel.id);
    const copy=makeNode("span","bind-card-copy");
    const title=makeNode("b","",result.name);
    const role=makeNode("small","bind-card-role",profile.power+" · "+profile.rank);
    const summary=makeNode("small","bind-card-summary",profile.stats.slice(0,2).map(s=>s.label+" "+s.value).join(" · "));
    const count=makeNode("small","bind-card-count",variants.length+" ingredient "+(variants.length===1?"set":"sets"));
    copy.append(title,role,summary,count);
    card.append(towerIcon(recipe.id),copy,makeNode("span","bind-card-arrow","⌃"));
    card.onclick=()=>choose(i);
    strip.append(card);return card;
  });
  function choose(i){
    active=active===i?-1:i;
    cards.forEach((card,j)=>card.setAttribute("aria-expanded",String(active===j)));
    resultPanel.hidden=active<0;
    if(active<0){resultPanel.replaceChildren();cards[i]?.focus({preventScroll:true});return;}
    variant=0;destination=groups[active].variants[0].pieces[0].id;
    paint(variant,destination);
  }
  function paint(index,destinationId){
    const {recipe,pieces}=groups[active].variants[index];
    const result=bindingResultPreview(recipe,pieces,game.scrollRoots),profile=towerProfile(result),base=towerProfile(pieces[0]);
    const accent=towerIdentity(recipe.id,result).color;
    resultPanel.style.setProperty("--tower-accent",accent);
    const hero=makeNode("div","bind-result-hero");
    const portrait=portraitFrame(result,profile);
    const copy=makeNode("div","bind-result-copy");
    copy.append(makeNode("small","bind-result-eyebrow",recipe.sig?"✦ ATLAS SIGNATURE":recipe.refinement?"GRADE UPGRADE":recipe.rarity.toUpperCase()+" TOWER"),makeNode("h3","",result.name),makeNode("span","bind-result-role",profile.power+" · "+profile.rank),makeNode("p","",profile.description));
    if(!recipe.refinement&&recipe.stage===1&&pieces.some(p=>p.damage>0)&&result.damage===0)copy.append(makeNode("p","bind-keeper-note","Role change: consumes attacking pieces to create a support/control tower with no direct damage."));
    hero.append(portrait,copy);
    const stats=makeNode("div","bind-result-stats");
    for(const item of profile.stats){
      const stat=makeNode("div","bind-result-stat"),prior=base.stats.find(s=>s.label===item.label);
      const value=makeNode("b","",item.value);
      if(base.power===profile.power&&prior&&prior.value!==item.value){const change=makeNode("span","bind-stat-change",prior.value+" → ");value.prepend(change);}
      stat.title=item.explanation;stat.append(makeNode("small","",item.label),value);stats.append(stat);
    }
    const ingredients=makeNode("div","bind-ingredients");
    pieces.forEach((piece,i)=>{
      const chosen=piece.id===destinationId;
      const part=makeNode("button","bind-piece"+(chosen?" destination":""));part.type="button";part.setAttribute("aria-pressed",String(chosen));
      part.setAttribute("aria-label","Place result on "+elementInfo(piece.type).name+" at "+(piece.x+1)+", "+(piece.z+1));
      const label=makeNode("span","bind-piece-copy");label.append(makeNode("b","",elementInfo(piece.type).name),makeNode("small","",(chosen?"✓ Result here":"Becomes barrier")+" · "+(piece.x+1)+", "+(piece.z+1)));
      part.append(towerIcon(piece.type),label);part.onclick=()=>{destination=piece.id;paint(index,piece.id);resultPanel.querySelector('.bind-piece.destination')?.focus({preventScroll:true});};ingredients.append(part);
    });
    const keeper=pieces.some(p=>game.placements.some(t=>t.id===p.id));
    const note=makeNode("p","bind-keeper-note",keeper?"Result uses this round’s keeper slot. You can move it before the wave.":"You can move the result between these tiles before the wave.");
    const actions=makeNode("div","bind-result-actions");
    const cancel=makeNode("button","bind-cancel","Collapse");cancel.type="button";cancel.onclick=()=>choose(active);
    const confirm=makeNode("button","bind-confirm","Bind");confirm.type="button";
    confirm.onclick=()=>{
      if(!currentGroups().some(g=>g.recipe.id===recipe.id&&g.variants.some(o=>o.pieces.map(p=>p.id).join()===pieces.map(p=>p.id).join()))){
        toast("This recipe is no longer available.");dialog.close();renderUI();return;
      }
      dialog.close();executeBinding(destinationId,...pieces.map(p=>p.id));
    };
    actions.append(cancel,confirm);
    const variants=groups[active].variants;
    const variantControls=makeNode("div","bind-variant-strip");
    variants.forEach((option,i)=>{
      const label=option.pieces.slice(1).map(p=>elementInfo(p.type).name+" "+(p.x+1)+","+(p.z+1)).join(" · ");
      const button=makeNode("button","bind-variant",label);button.type="button";
      button.setAttribute("aria-pressed",String(i===index));
      button.onclick=()=>{
        variant=i;
        destination=option.pieces.some(p=>p.id===destination)?destination:option.pieces[0].id;
        paint(variant,destination);
        resultPanel.querySelectorAll(".bind-variant")[i]?.focus({preventScroll:true});
      };
      variantControls.append(button);
    });
    resultPanel.replaceChildren(hero,stats,...(variants.length>1?[makeNode("div","bind-ingredients-label","Ingredient sets · choose which pieces to consume"),variantControls]:[]),makeNode("div","bind-ingredients-label","Result tile · tap an ingredient to choose"),ingredients,note,actions);
  }
  container.replaceChildren(strip,resultPanel);
  dialog.showModal();
}
$("undoBinding").onclick=()=>{
  if(game.race)return raceSend("undoBinding",{id:game.selectedTowers[0]});
  const err=undoBinding(game,game.selectedTowers[0]);
  if(err){toast(err);return;}
  clearSelection();scene.update(game);renderUI();toast(game.message);
};
$("moveBinding").onclick=()=>{
  if(bindingMoveId!==null){clearBindingMove();scene.update(game);renderUI();return;}
  const selected=chosenTowers();if(selected.length!==1)return;
  const sites=bindingDestinations(game,selected[0].id);if(!sites.length)return;
  targetingTower=null;clearPreview();bindingMoveId=selected[0].id;game.bindingMoveSites=sites;scene.update(game);renderUI();toast("Tap a teal-highlighted ingredient tile.");
};
$("combine").onclick=()=>{
  clearBindingMove();scene.update(game);
  const selected=chosenTowers();
  if(!selected.length)return;
  openBindingOptions(selected[0],selected.map(t=>t.id));
};
$("seal").onclick=()=>{const err=startCombat(game);if(err){toast(err);return;}shownPhase=game.phase;clearSelection();scene.update(game);renderUI();};
function restart(){
  if(game.race){location.href="./";return;}
  guided=false;
  clearBindingMove();collapseCameraControls();
  setWavePreviewExpanded(false);
  upcomingInspection=null;closeStatInfo();combatTower=null;
  game=createGame(Math.random,null,"turbo");lessonDismissed=false;recipeSelectedOnly=false;recipeSelectedId=null;shownPhase=game.phase;shownWave=game.wave;pending=null;recipePins.clear();recipeFocus=null;recipeDestination=null;recipeOpen=false;recipePhase=game.phase;
  $("minimap").hidden=true;$("mapToggle").setAttribute("aria-pressed","false");$("mapToggle").querySelector("small").textContent="Atlas map off";
  scene.attach(game);scene.resetCamera();renderUI();
  if($("menuDialog").open)$("menuDialog").close();
  openScrollSelection();
  $("modeStart").hidden=false;
}
$("restart").onclick=()=>{if(window.confirm("Start a new game? Your current maze will be lost."))restart();};
$("retry").onclick=restart;
// Keep the focus button anchored; rotation actions are a temporary disclosure.
const cameraFocus=$("resetView"),cameraRotations=$("cameraRotations");
let cameraControlsTimer;
function collapseCameraControls(){
  clearTimeout(cameraControlsTimer);
  cameraControlsTimer=undefined;
  if(cameraRotations.contains(document.activeElement))cameraFocus.focus({preventScroll:true});
  cameraRotations.setAttribute("inert","");
  cameraRotations.setAttribute("aria-hidden","true");
  cameraFocus.setAttribute("aria-expanded","false");
}
function refreshCameraControls(){
  clearTimeout(cameraControlsTimer);
  cameraControlsTimer=setTimeout(collapseCameraControls,3000);
}
function focusBoard(){
  scene.resetCamera();
  cameraRotations.removeAttribute("inert");
  cameraRotations.setAttribute("aria-hidden","false");
  cameraFocus.setAttribute("aria-expanded","true");
  refreshCameraControls();
}
function rotateBoard(direction){
  scene.rotate(direction);
  if(cameraFocus.getAttribute("aria-expanded")==="true")refreshCameraControls();
}
$("rotL").onclick=()=>rotateBoard(-1);
$("rotR").onclick=()=>rotateBoard(1);
cameraFocus.onclick=focusBoard;
$("mapToggle").onclick=()=>{
  const visible=$("minimap").hidden;
  $("minimap").hidden=!visible;
  $("mapToggle").setAttribute("aria-pressed",String(visible));
  $("mapToggle").querySelector("small").textContent=visible?"Atlas map on":"Atlas map off";
  if(visible)updateMinimap();
  if($("menuDialog").open)$("menuDialog").close();
};
$("path").onclick=()=>{
  scene.showPath=!scene.showPath;scene.updateRoute();
  $("path").querySelector("small").textContent="Route ink "+(scene.showPath?"on":"off");
  $("path").setAttribute("aria-pressed",String(scene.showPath));
  if($("menuDialog").open)$("menuDialog").close();
};
function renderProgression(){
  const fmt=n=>Number(n.toFixed(1))+"%";
  const materials=materialOdds(game.wave,game.scrollRoots),mobs=mobOdds(game.wave);
  const panel=$("progressionOdds");
  panel.replaceChildren(makeNode("h3","","Wave "+waveNumber(game.wave)+(isBossWave(game.wave)||isBossWave(game.wave+1)?" · Boss round":" · Draw and enemy chances")));
  const columns=makeNode("div","odds-columns");
  for(const [title,rows] of [["Material draws",materials],["Enemy mix",mobs]]){
    const col=makeNode("section","odds-section");
    col.append(makeNode("h4","",title));
    for(const row of rows){
      const line=makeNode("div","odds-line");
      const label=makeNode("span","",row.category?row.name+" · "+row.category:row.name);
      if(row.category)label.prepend(mobIcon(row.id,row.tier));
      if(row.color)label.style.color="#"+row.color.toString(16).padStart(6,"0");
      line.append(label,makeNode("b","",fmt(row.chance)));col.append(line);
      const sub=makeNode("small","");
      if(row.category){const stats=mobStats(game.wave,row,game.turbo);sub.append(statValue("hp",stats.hp),statValue("speed",stats.speed,"tiles/s"));}
      else sub.textContent=row.id==="relic"?"All Stage 1 constructs":row.id==="exalted"?"All Stage 2 constructs":row.types.map(t=>elementInfo(t).name).join(" · ");
      col.append(sub);
    }
    columns.append(col);
  }
  panel.append(columns,makeNode("p","","Material odds are per draw. Enemy percentages show the opening roster share or expected share in later chapters. All crafted towers require binding."));
}
function openCatalogue(preview=false){
 catalogueMode=preview?"preview":"run";
 $("recipeSearch").value="";
 const selected=preview?null:recipeSelection();
 const modes=[["All combinations","all"],...(selected?[["Build with "+elementInfo(selected.type).name,"selected"]]:[]),["First-stage combinations","starter"],["Advanced upgrades","upgrades"],...(preview?[["Compatible with selection","compatible"]]:[["Ready to bind","ready"],["Tracked","tracked"]])];
 $("recipeMode").replaceChildren(...modes.map(([label,value])=>new Option(label,value)));
 if(selected&&recipeSelectedOnly)$("recipeMode").value="selected";
 $("recipeElement").replaceChildren(new Option(preview?"All ten elements":"All chosen elements",""),...(preview?SCROLL_ROOTS:game.scrollRoots).map(r=>new Option(elementInfo(r).name.replace(/ I$/,""),r)));
 $("craftingTutorial").open=false;$("basicGradeGuide").open=false;
 renderAtlas();if(!preview)renderProgression();$("codexDialog").showModal();
}
$("codexOpen").onclick=()=>openCatalogue(false);
$("allTowersOpen").onclick=()=>openCatalogue(true);
$("menuOpen").onclick=()=>$("menuDialog").showModal();
document.querySelectorAll("[data-close]").forEach(button=>button.onclick=() => $(button.dataset.close).close());
document.querySelectorAll("dialog").forEach(dialog=>dialog.addEventListener("click",e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
}));
$("fullscreen").onclick=async()=>{
  try{
    if(document.fullscreenElement){await document.exitFullscreen();return;}
    if(!document.documentElement.requestFullscreen)throw Error("Fullscreen unsupported");
    await document.documentElement.requestFullscreen();
    try{await screen.orientation?.lock?.("landscape");}catch{}
    $("menuDialog").close();
  }catch{toast("Fullscreen unavailable in this browser. Rotate your phone to landscape.");}
};
window.matchMedia("(orientation: landscape)").addEventListener("change",e=>{
  if(!e.matches)document.querySelectorAll("dialog[open]").forEach(d=>d.close());
});
document.addEventListener("keydown",e=>{
  if(!build()&&game.phase!=="combat"&&game.phase!=="gameover")return;
  if(!landscape()||e.altKey||e.ctrlKey||e.metaKey||document.querySelector("dialog[open]"))return;
  switch(e.key.toLowerCase()){
    case "q":rotateBoard(-1);break;
    case "e":rotateBoard(1);break;
    case "r":focusBoard();break;
    case "p":$("path").click();break;
    case "enter":
      if($("coach").contains(document.activeElement)||cameraFocus===document.activeElement||cameraRotations.contains(document.activeElement))break;
      if(game.phase==="place"&&!$("combine").hidden&&!$("combine").disabled)$("combine").click();
      else if(game.phase==="place")confirmPlacement();
      else if(game.phase==="ready"&&!$("combine").hidden&&!$("combine").disabled)$("combine").click();
      else if(game.phase==="ready")$("seal").click();
      else if(game.phase==="choose"&&!$("combine").hidden&&!$("combine").disabled)$("combine").click();
      else if(game.phase==="choose"&&game.selectedPlaced!=null)$("keep").click();
      break;
    case "escape":clearSelection();scene.update(game);renderUI();break;
  }
});
let chosenScrolls=[], disposePlanner, runAtlas=null;
function atlasBadge(button,atlas,roots,preview,swap=false){
 button.hidden=!atlas;
 if(!atlas){button.replaceChildren();button.onclick=null;return;}
 const mark=makeNode("span","atlasMark");
 mark.innerHTML=crestSVG(atlas);
 const title=makeNode("span","atlasLabel");
 title.append(makeNode("b","",(swap?"Preview · ":"")+atlas.name));
 if(preview)title.append(makeNode("small","",atlasCurve(roots).label+" · "+atlas.style+" · "+atlas.signature.r.name));
 if(!preview){
   const strip=makeNode("span","atlasMinis");
   for(const {r} of atlas.featured)strip.append(towerIcon(r.id));
   strip.append(makeNode("small","",atlas.signature.r.name));
   title.append(strip);
 }
 button.replaceChildren(mark,title,makeNode("span","atlasArrow","›"));
 button.setAttribute("aria-haspopup","dialog");
 button.onclick=()=>openAtlas(atlas,roots,preview,swap);
}
function openAtlas(atlas,roots,preview,swap){
 $("atlasEmblem").innerHTML=crestSVG(atlas);
 $("atlasNumber").textContent=(swap?"SWAP PREVIEW · ":"ATLAS ")+String(atlas.index+1).padStart(2,"0")+" / "+atlasSets.length;
 $("atlasName").textContent=atlas.name;
 $("atlasRoots").replaceChildren(...roots.map(elementBadge));
 $("atlasBreakdown").replaceChildren(...atlas.counts.map((n,i)=>makeNode("span","",["Bind I","Bind II","Bind III","Bind IV","Bind V"][i]+" · "+n)));
 for(const key of ["style","strategy","strength","weakness"])$("atlas"+key[0].toUpperCase()+key.slice(1)).textContent=atlas[key];
 const curve=atlasCurve(roots);
 $("atlasStyle").textContent=curve.label+" · "+atlas.style;
 $("atlasStrategy").textContent=curve.hint+" "+atlas.strategy;
 $("atlasTowers").replaceChildren(...atlas.featured.map(({r},i)=>{
   const card=makeNode("button","atlasTower");
   card.type="button";
   const rarity=r.sig?"Bind "+["","I","II","III","IV","V"][r.stage]:r.rarity+" tower";
   const detail=makeNode("span","atlasLabel");
   detail.append(makeNode("small","",(i===0?"Signature · ":"")+rarity),
     makeNode("b","",r.name),makeNode("small","",r.sig?r.sig.text:r.powerLabel));
   card.append(towerIcon(r.id),detail);
   card.disabled=swap;
   if(!swap){
     card.append(makeNode("span","atlasArrow","›"));
     card.onclick=()=>openRecipePath(r.id,preview);
   }
   return card;
 }));
 $("atlasProfile").showModal();
 $("atlasProfile").scrollTop=0;
}
function showSelectionAtlas(atlas,roots,swap){
 atlasBadge($("chosenAtlas"),atlas,[...roots],true,swap);
}

function openScrollSelection(){
 runAtlas=null;atlasBadge($("runAtlas"),null);
 disposePlanner?.();
 chosenScrolls=[];
 $("scrollSelection").hidden=false;
 disposePlanner=mountPlanner({chosen:chosenScrolls,pins:recipePins,icon:towerIcon,path:openRecipePath,showAtlas:showSelectionAtlas});
 $("scrollChoices").querySelector("button").focus({preventScroll:true});
}

function beginMatch(){
 if(game.phase!=="select"||!validScrolls(chosenScrolls)||!landscape())return;
 runAtlas=atlasFor(chosenScrolls,plans);
 atlasBadge($("runAtlas"),runAtlas,[...chosenScrolls],false);
 $("scrollRitual").textContent=runAtlas.name+" · Attuning the five seals…";
 game=createGame(Math.random,chosenScrolls,"turbo");game.phase="attune";shownPhase=game.phase;shownWave=game.wave;
 disposePlanner?.();
 $("scrollSelection").hidden=true;$("scrollRitual").hidden=false;
 scene.attach(game);scene.resetCamera();renderUI();
 scene.startScrollRitual(game.scrollRoots,()=>{
  game.phase="place";shownPhase=game.phase;
  $("scrollRitual").hidden=true;renderUI();scene.update(game);
 });
};
$("beginFight").onclick=beginMatch;
renderUI();
if(new URLSearchParams(location.search).has("rush")){
  $("scrollSelection").hidden=true;
  Promise.all([import("./rush.js?v=seat1"),import("./rush-board.js?v=shared1")])
    .then(([network,boards])=>mountRace(network,boards)).catch(e=>{console.error(e);alert("Could not load multiplayer. Refresh to retry.");});
}else openScrollSelection();

$("guidedMode").disabled=false;
$("guidedMode").onclick=()=>{
  if(!landscape()){ $("guidedMode").querySelector("small").textContent="Rotate to landscape, then tap Tutorial.";return; }
  guided=true;lessonSeen=0;
  chosenScrolls=[...starter];
  $("modeStart").hidden=true;
  beginMatch();
};

function mountRace({startRush},{syncBoard,seatsFrom}){
  let drafting=false,focused=false;
  function planner(banned,deadline,submit){
    if(!drafting){
      drafting=true;
      $("modeStart").hidden=true;
      openScrollSelection();
      const excluded=$("scrollChoices").children[SCROLL_ROOTS.indexOf(banned)];
      excluded.disabled=true;
      excluded.title="Banned this match";
      excluded.style.opacity=".32";
      $("beginFight").onclick=()=>{if(validScrolls(chosenScrolls)&&!chosenScrolls.includes(banned))submit([...chosenScrolls]);};
    }
    $("beginFight").textContent="Lock scrolls · "+Math.max(0,Math.ceil((deadline-Date.now())/1000))+"s";
  }
  const rows=["▼","▶","▲","◀"].map((arrow,i)=>{
    const row=makeNode("div","",""),name=makeNode("span","",""),hp=makeNode("b","",""),count=makeNode("i","","");
    row.append(name,hp,count);$("raceScores").append(row);
    return p=>{
      name.textContent=arrow+" "+(i?p.name:"You");
      name.title=p.name;
      name.style.color=seatColor(p.seat);
      hp.textContent=p.board.lives+" ♥";
      count.textContent=p.board.lives>0?p.board.used+"/7":"Out";
      row.style.opacity=p.board.lives>0?"1":".55";
    };
  });
  function focus(own){
    focused=own;
    if(own)scene.resetCamera();else scene.overview();
    $("raceFocus").textContent=own?"Show all mazes":"Focus my maze";
  }
  $("raceFocus").onclick=()=>focus(!focused);
  cameraFocus.addEventListener("click",()=>{focused=true;$("raceFocus").textContent="Show all mazes";});
  function play(state,action){
    const players=seatsFrom(state.players,state.seat),me=players[0];
    const initial=!game.race,chapter=game.chapter,oldPhase=game.phase;
    const pieces=action?.type==="bind"?bindingPool(game).filter(t=>action.ids.includes(t.id)):[];
    if(initial){
      disposePlanner?.();disposePlanner=null;
      $("scrollSelection").hidden=$("modeStart").hidden=true;
      $("raceHud").hidden=false;
      scene.shareTable(players.map(p=>seatColor(p.seat)));
    }
    game=syncBoard(initial?null:game,me,false);
    game.chapter=state.chapter;
    if(initial||chapter!==state.chapter||action?.type==="select")game.wavePlans=state.preview?[state.preview]:[];
    for(let i=0;i<4;i++){
      rows[i](players[i]);
      if(!i)continue;
      const view=scene.neighbours[i-1];
      const board=syncBoard(view.game,players[i],true);
      if(!view.game)view.attach(board);else view.update(board);
    }
    if(initial){scene.attach(game);focus(false);}
    if(state.phase==="finished"||state.phase==="error"){
      game.phase="gameover";
      const title=state.phase==="error"?"Room stopped":state.draw?"Draw":state.winner===state.seat?"Victory":state.players[state.winner].name+" wins";
      clearSelection();renderUI();
      $("inspectTitle").textContent=title;
      $("retry").textContent="Leave";
      toast(title);
      return;
    }
    if(action||initial||oldPhase!==game.phase){
      clearSelection();
      const piece=action?.type==="place"?game.placements.find(t=>at(t,action.x,action.z)):
        action?.type==="bind"?bindingPool(game).find(t=>!pieces.some(p=>p.id===t.id)&&pieces.some(p=>at(t,p.x,p.z))):null;
      if(piece){
        game.inspectedTile={x:piece.x,z:piece.z};
        game.selectedTowers=[piece.id];
        if(game.phase==="choose"&&game.placements.includes(piece))game.selectedPlaced=piece.id;
        if(pieces.length)scene.bindingEffect(pieces,piece);
      }
    }
    shownPhase=game.phase;shownWave=game.wave;
    if(!initial&&chapter!==game.chapter)toast(state.players[state.lastSeal].name+" started Wave "+game.chapter);
    if(initial||action||chapter!==game.chapter||oldPhase!==game.phase)renderUI();
    scene.update(game);
  }
  raceSend=startRush({play,planner,icon:towerIcon,toast});
}
