import { MATERIALS, RECIPES, createGame, placeElement, keepElement, combine, findRecipe, startCombat, stepCombat, keyOf, protectedTile, occupiedCells, calculateRoute, canDemolish, demolishTile, waveStats } from "./logic.js?v=4";
import { AtlasScene } from "./scene.js?v=4";

const $=id=>document.getElementById(id);
const symbol={paper:"▱",ink:"◕",ember:"♨",wax:"✥",compass:"✧",thread:"◎",glass:"◇",feather:"⌁"};
const effects={dart:"Direct attack",ink:"Ink damage over time",ember:"Burn damage",slow:"Slows enemies",chain:"Chain attack"};
let game=createGame(),pending=null,drawInspected=false,toastTimer=0,hudClock=0;
let shownPhase=game.phase,shownWave=game.wave;
const landscape=()=>window.matchMedia("(orientation: landscape)").matches;
const build=()=>["place","choose","ready"].includes(game.phase);
const at=(item,x,z)=>item.x===x&&item.z===z;
function toast(message){
  $("toast").textContent=message;$("toast").hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,3300);
}
function chosenTowers(){return game.selectedTowers.map(id=>game.towers.find(t=>t.id===id)).filter(Boolean);}
function placementError(x,z){
  if(protectedTile(x,z))return "That tile is a protected seal.";
  if(occupiedCells(game).has(keyOf(x,z)))return "That tile is occupied.";
  if(!calculateRoute(game,keyOf(x,z)))return "That placement blocks a required route.";
  return null;
}
function clearPreview(){pending=null;scene.setPlacementPreview(null);}
function clearSelection(){
  clearPreview();drawInspected=false;game.inspectedTile=null;game.inspectedMob=null;
  game.selectedPlaced=null;game.selectedTowers=[];
}
function preview(x,z){
  clearSelection();
  const error=placementError(x,z);
  pending={x,z,error,handIndex:game.selectedHand};
  scene.setPlacementPreview({x,z},game.hand[game.selectedHand],!error);
  if(error)toast(error);renderUI();
}
function confirmPlacement(){
  if(game.phase!=="place"||!pending||pending.error||pending.handIndex!==game.selectedHand)return;
  const {x,z}=pending;
  const error=placeElement(game,x,z,pending.handIndex);
  if(error){toast(error);return;}
  clearSelection();shownPhase=game.phase;game.inspectedTile={x,z};
  if(game.phase==="choose")game.selectedPlaced=game.placements.find(p=>at(p,x,z))?.id??null;
  scene.update(game);renderUI();
}
function inspect(title,tag,detail,extra="",icon="✦"){
  $("inspectTitle").textContent=title;$("inspectTag").textContent=tag;
  $("inspectDetail").textContent=detail;$("inspectExtra").textContent=extra;
  $("inspectIcon").textContent=icon;
}
function towerDetail(t){
  return "DMG "+t.damage+" · Range "+t.range+" · "+t.interval.toFixed(2)+"s/shot";
}
function inspectMaterial(type,tag,extra){
  const m=MATERIALS[type];if(!m)return;
  inspect(m.name,tag,towerDetail(m),extra||effects[m.effect],symbol[type]);
}
function currentMob(){
  return game.enemies.find(e=>e.id===game.inspectedMob)||
    game.enemies.reduce((best,e)=>!best||e.progress>best.progress?e:best,null);
}
function renderInspector(){
  if(game.phase==="combat"){
    const mob=currentMob(),stats=waveStats(game.wave);
    const active=game.enemies.length,finished=game.spawned-active;
    const summary=game.towers.length+" defenders · "+game.walls.size+" barriers · "+active+" active";
    if(mob){
      inspect("Ink creature",finished+"/"+game.spawnTotal+" resolved",
        "HP "+Math.max(0,Math.ceil(mob.hp))+"/"+mob.maxHp+" · Speed "+(mob.speed*(mob.slow>0?.55:1)).toFixed(1)+" tiles/s",
        summary,"◕");
    }else{
      inspect("Wave "+game.wave,"Combat",
        finished+"/"+game.spawnTotal+" resolved · Mob HP "+stats.hp+" · Speed "+stats.speed.toFixed(1),summary,"◕");
    }
    return;
  }
  if(game.phase==="gameover"){inspect("Atlas overrun","Game over","Your page integrity has been depleted.","Play again to build a new maze.");return;}
  const tile=game.inspectedTile;
  if(tile){
    const {x,z}=tile;
    const piece=game.placements.find(p=>at(p,x,z));
    const tower=game.towers.find(t=>at(t,x,z));
    const removable=canDemolish(game,x,z);
    if(piece){
      inspectMaterial(piece.type,game.selectedPlaced===piece.id?"Selected keeper":"New element",
        game.phase==="choose"?"Keep this element or select another.":"Placed this round · "+game.used.length+"/5 placed");return;
    }
    if(tower){
      const select=chosenTowers();
      const recipe=select.length===2?findRecipe(select[0].type,select[1].type):null;
      inspect(tower.name,removable?"Older defender":"Defender",towerDetail(tower),
        recipe?"Bind → "+recipe.name:select.length===2?"No recipe for this pair.":removable?"Destroy to free its tile"+(game.phase==="ready"?" · Select another to bind":""):"Placed this round · "+effects[tower.effect],symbol[tower.type]||"✦");return;
    }
    if(game.walls.has(keyOf(x,z))){
      inspect("Paper barrier",removable?"Older tile":"New tile","Blocks mob movement · No attack",
        removable?"Destroy to reopen this cell.":"Protected until the next chapter.","▱");return;
    }
    if(protectedTile(x,z)){inspect("Chapter seal","Protected","Required waypoint on the mob route.","Cannot be removed.");return;}
  }
  if(pending&&game.phase==="place"){
    inspectMaterial(game.hand[pending.handIndex],pending.error?"Invalid tile":"Placement preview",
      pending.error||"Tile "+(pending.x+1)+", "+(pending.z+1)+" · Tap again or press Place");return;
  }
  if(drawInspected&&game.phase==="place"){inspectMaterial(game.hand[game.selectedHand],"Next element",effects[MATERIALS[game.hand[game.selectedHand]].effect]+" · Tap an empty tile.");return;}
  if(game.phase==="place")inspect("Building phase",game.used.length+"/5 placed","Tap an empty tile to preview the next element.","Tap an older tile to inspect or destroy it.");
  else if(game.phase==="choose")inspect("Choose a keeper","Keep 1","Tap one of the five new elements.","The other four become paper barriers.");
  else inspect("Building phase","Ready","Bind compatible defenders or Seal the Page.","Older tiles can still be removed.");
}
function updateHud(){
  $("wave").textContent=String(game.wave).padStart(2,"0");
  $("lives").textContent=game.lives;$("kills").textContent=game.kills;
  $("towerCount").textContent=game.towers.length;
  $("mazeLength").textContent=game.route?game.route.length-1:"—";
  $("enemies").textContent=game.enemies.length;
  if(game.phase==="combat")renderInspector();
}
function renderUI(){
  $("app").dataset.phase=game.phase;
  $("phase").textContent=({place:"Building",choose:"Choose keeper",ready:"Ready",combat:"Defending",gameover:"Atlas overrun"})[game.phase]??game.phase;
  $("draw").hidden=game.phase!=="place";
  const select=chosenTowers(),recipe=select.length===2?findRecipe(select[0].type,select[1].type):null;
  const tile=game.inspectedTile;
  $("destroy").hidden=!build()||!tile||!canDemolish(game,tile.x,tile.z);
  $("place").hidden=game.phase!=="place"||!pending;$("place").disabled=!pending||!!pending.error;
  $("cancelPreview").hidden=!build()||!(pending||tile||drawInspected||select.length||game.selectedPlaced!=null);
  $("keep").hidden=game.phase!=="choose"||game.selectedPlaced==null;$("keep").disabled=game.selectedPlaced==null;
  $("combine").hidden=game.phase!=="ready"||!recipe;$("combine").disabled=!recipe;
  $("seal").hidden=game.phase!=="ready";$("seal").disabled=game.phase!=="ready";
  $("retry").hidden=game.phase!=="gameover";
  renderInspector();updateHud();
}
function handleTile(x,z,mobId=null){
  if(!landscape())return;
  if(game.phase==="combat"){
    game.inspectedMob=mobId;renderInspector();return;
  }
  if(!build())return;
  if(x==null||z==null){clearSelection();scene.update(game);renderUI();return;}
  const tower=game.towers.find(t=>at(t,x,z)),piece=game.placements.find(t=>at(t,x,z));
  const wall=game.walls.has(keyOf(x,z)),seal=protectedTile(x,z);
  if(game.phase==="place"&&!tower&&!piece&&!wall&&!seal){
    if(pending&&pending.x===x&&pending.z===z&&pending.handIndex===game.selectedHand&&!pending.error)confirmPlacement();
    else preview(x,z);
    return;
  }
  clearPreview();drawInspected=false;game.inspectedTile={x,z};game.selectedPlaced=null;
  if(piece&&game.phase==="choose"){game.selectedPlaced=piece.id;game.selectedTowers=[];}
  else if(tower&&game.phase==="ready"){
    const idx=game.selectedTowers.indexOf(tower.id);
    if(idx>=0)game.selectedTowers.splice(idx,1);
    else if(game.selectedTowers.length===2)game.selectedTowers=[game.selectedTowers[1],tower.id];
    else game.selectedTowers.push(tower.id);
    if(!game.selectedTowers.includes(tower.id)){
      const remaining=chosenTowers().at(-1);game.inspectedTile=remaining?{x:remaining.x,z:remaining.z}:null;
    }
  }else{
    game.selectedTowers=[];
    if(!tower&&!piece&&!wall&&!seal)game.inspectedTile=null;
  }
  scene.update(game);renderUI();
}
const scene=new AtlasScene($("world"),handleTile,dt=>{
  if(game.phase==="combat"&&landscape()&&!document.hidden)stepCombat(game,dt);
  if(game.phase!==shownPhase||game.wave!==shownWave){
    shownPhase=game.phase;shownWave=game.wave;clearSelection();renderUI();
  }
  scene.update(game);
  hudClock+=dt;if(hudClock>.15){hudClock=0;updateHud();}
});
scene.attach(game);
$("recipes").replaceChildren(...RECIPES.map(r=>{
  const div=document.createElement("div");div.className="recipe";
  div.innerHTML="<b>"+r.name+"</b><small>"+MATERIALS[r.a].name+" + "+MATERIALS[r.b].name+"</small><span>"+r.effect+" · DMG "+r.damage+" · Range "+r.range+"</span>";
  return div;
}));
$("draw").onclick=()=>{
  if(game.phase!=="place")return;
  const wasInspected=drawInspected||!!pending;
  clearSelection();
  const unused=game.hand.map((_,i)=>i).filter(i=>!game.used.includes(i));
  if(wasInspected&&unused.length)game.selectedHand=unused[(unused.indexOf(game.selectedHand)+1)%unused.length];
  drawInspected=true;scene.update(game);renderUI();
};
$("place").onclick=confirmPlacement;
$("cancelPreview").onclick=()=>{clearSelection();scene.update(game);renderUI();};
$("destroy").onclick=()=>{
  const tile=game.inspectedTile;if(!tile||!canDemolish(game,tile.x,tile.z))return;
  const tower=game.towers.find(t=>at(t,tile.x,tile.z));
  const name=tower?.name||"paper barrier";
  if(!window.confirm("Destroy "+name+" permanently? This frees the tile but gives no refund."))return;
  const err=demolishTile(game,tile.x,tile.z);
  if(err){toast(err);return;}
  clearSelection();scene.update(game);renderUI();toast(name+" removed.");
};
$("keep").onclick=()=>{
  const err=keepElement(game,game.selectedPlaced);if(err){toast(err);return;}
  shownPhase=game.phase;clearSelection();scene.update(game);renderUI();
};
$("combine").onclick=()=>{
  if(game.selectedTowers.length!==2)return;
  const err=combine(game,...game.selectedTowers);if(err){toast(err);return;}
  clearSelection();scene.update(game);renderUI();
};
$("seal").onclick=()=>{const err=startCombat(game);if(err){toast(err);return;}shownPhase=game.phase;clearSelection();scene.update(game);renderUI();};
function restart(){
  game=createGame();shownPhase=game.phase;shownWave=game.wave;pending=null;drawInspected=false;
  scene.attach(game);scene.resetCamera();renderUI();
  if($("menuDialog").open)$("menuDialog").close();
}
$("restart").onclick=()=>{if(window.confirm("Start a new game? Your current maze will be lost."))restart();};
$("retry").onclick=restart;
$("rotL").onclick=()=>scene.rotate(-1);
$("rotR").onclick=()=>scene.rotate(1);
$("resetView").onclick=()=>scene.resetCamera();
$("path").onclick=()=>{
  scene.showPath=!scene.showPath;scene.updateRoute();
  $("path").querySelector("small").textContent="Path "+(scene.showPath?"on":"off");
  $("path").setAttribute("aria-pressed",String(scene.showPath));
};
$("codexOpen").onclick=()=>$("codexDialog").showModal();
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
  if(!landscape()||e.altKey||e.ctrlKey||e.metaKey||document.querySelector("dialog[open]"))return;
  switch(e.key.toLowerCase()){
    case "q":scene.rotate(-1);break;
    case "e":scene.rotate(1);break;
    case "r":scene.resetCamera();break;
    case "p":$("path").click();break;
    case "enter":
      if(game.phase==="place")confirmPlacement();
      else if(game.phase==="ready")$("seal").click();
      else if(game.phase==="choose"&&game.selectedPlaced!=null)$("keep").click();
      break;
    case "escape":clearSelection();scene.update(game);renderUI();break;
  }
});
renderUI();
