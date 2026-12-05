import { MATERIALS, RECIPES, createGame, placeElement, keepElement, combine, findRecipe, startCombat, stepCombat, keyOf, protectedTile, occupiedCells, calculateRoute } from "./logic.js?v=3";
import { AtlasScene } from "./scene.js?v=3";

const $=id=>document.getElementById(id);
const symbol={paper:"▱",ink:"◕",ember:"♨",wax:"✥",compass:"✧",thread:"◎",glass:"◇",feather:"⌁"};
let game=createGame(),pending=null,toastTimer=0,hudClock=0;
let shownPhase=game.phase,shownWave=game.wave;
const landscape=()=>window.matchMedia("(orientation: landscape)").matches;
function toast(message){
  $("toast").textContent=message;$("toast").hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,3300);
}
function card(type,selected,used,label,handler,enabled=true) {
  const mat=MATERIALS[type],btn=document.createElement("button");
  btn.type="button";btn.className="element-card";
  if(selected)btn.classList.add("selected");
  if(used)btn.classList.add("used");
  btn.disabled=!enabled;btn.title=label;
  btn.setAttribute("aria-label",label);btn.setAttribute("aria-pressed",String(selected));
  btn.style.setProperty("--accent","#"+mat.color.toString(16).padStart(6,"0"));
  btn.innerHTML='<span class="symbol">'+symbol[type]+'</span><b>'+mat.name+'</b>';
  btn.addEventListener("click",handler);return btn;
}
function chosenTowers(){return game.selectedTowers.map(id=>game.towers.find(t=>t.id===id)).filter(Boolean);}
function placementError(x,z){
  if(protectedTile(x,z))return "That tile is a protected seal.";
  if(occupiedCells(game).has(keyOf(x,z)))return "That tile is occupied.";
  if(!calculateRoute(game,keyOf(x,z)))return "That placement blocks a required route.";
  return null;
}
function clearPreview(){
  pending=null;scene.setPlacementPreview(null);
}
function preview(x,z){
  const error=placementError(x,z);
  pending={x,z,error,handIndex:game.selectedHand};
  scene.setPlacementPreview({x,z},game.hand[game.selectedHand],!error);
  if(error)toast(error);renderUI();
}
function confirmPlacement(){
  if(game.phase!=="place"||!pending||pending.error||pending.handIndex!==game.selectedHand)return;
  const error=placeElement(game,pending.x,pending.z,pending.handIndex);
  if(error){toast(error);return;}
  clearPreview();scene.update(game);renderUI();
}
function selectionText(){
  if(game.phase==="place"){
    if(pending?.error)return pending.error;
    if(pending)return MATERIALS[game.hand[pending.handIndex]].name+" · Tile "+(pending.x+1)+","+(pending.z+1)+" · Tap again or press Place.";
    return "Tap a tile to preview. Drag to pan · pinch to zoom.";
  }
  if(game.phase==="choose"){
    const piece=game.placements.find(p=>p.id===game.selectedPlaced);
    return piece?"Keep "+MATERIALS[piece.type].name+"? The other four become walls.":"Tap a placed element or a card.";
  }
  if(game.phase==="ready"){
    const selected=chosenTowers();
    if(!selected.length)return "Tap two defenders to bind, or start the wave.";
    if(selected.length===1){const t=selected[0];return t.name+" · DMG "+t.damage+" · Range "+t.range+" · Select another defender.";}
    const recipe=findRecipe(selected[0].type,selected[1].type);
    return recipe?selected[0].name+" + "+selected[1].name+" → "+recipe.name:"No recipe yet for this pair.";
  }
  if(game.phase==="gameover")return "Press Play again to build a new maze.";
  return "";
}
function updateHud(){
  $("wave").textContent=String(game.wave).padStart(2,"0");
  $("lives").textContent=game.lives;$("kills").textContent=game.kills;
  $("towerCount").textContent=game.towers.length;
  $("mazeLength").textContent=game.route?game.route.length-1:"—";
  $("enemies").textContent=game.enemies.length;
  $("combatCounter").textContent=game.enemies.length+" on board · "+game.spawned+"/"+game.spawnTotal+" spawned";
}
function renderUI(){
  $("app").dataset.phase=game.phase;
  $("phase").textContent=({place:"Building",choose:"Choose keeper",ready:"Ready",combat:"Defending",gameover:"Atlas overrun"})[game.phase]??game.phase;
  $("message").textContent=game.phase==="place"?"Place five Atlas elements":game.phase==="choose"?"Keep one · four become paper barriers":game.phase==="ready"?"Bind or Seal the Page":game.message;
  $("selection").textContent=selectionText();
  $("handTitle").textContent=game.phase==="choose"?"Choose a keeper":"Drawn elements";
  $("handCounter").textContent=game.phase==="choose"?"Keep 1":game.used.length+"/5";
  $("hand").hidden=game.phase!=="place";$("choiceWrap").hidden=game.phase!=="choose";
  $("hand").replaceChildren();$("choices").replaceChildren();
  if(game.phase==="place")game.hand.forEach((type,i)=>{
    const used=game.used.includes(i),selected=game.selectedHand===i;
    $("hand").append(card(type,selected,used,MATERIALS[type].name+" element "+(i+1),()=>{
      game.selectedHand=i;clearPreview();renderUI();
    },!used));
  });
  if(game.phase==="choose")game.placements.forEach((piece,i)=>{
    $("choices").append(card(piece.type,game.selectedPlaced===piece.id,false,MATERIALS[piece.type].name+" at "+(piece.x+1)+","+(piece.z+1),()=>{
      game.selectedPlaced=piece.id;scene.update(game);renderUI();
    }));
  });
  const select=chosenTowers(),recipe=select.length===2?findRecipe(select[0].type,select[1].type):null;
  $("place").hidden=game.phase!=="place";$("place").disabled=!pending||!!pending.error;
  $("cancelPreview").hidden=game.phase!=="place"||!pending;
  $("keep").hidden=game.phase!=="choose";$("keep").disabled=game.selectedPlaced==null;
  $("combine").hidden=game.phase!=="ready"||select.length===0;$("combine").disabled=!recipe;
  $("combine").textContent=recipe?"Bind · "+recipe.name:"Bind";
  $("seal").hidden=game.phase!=="ready";$("seal").disabled=game.phase!=="ready";
  $("retry").hidden=game.phase!=="gameover";
  $("combatStatus").hidden=game.phase!=="combat";
  updateHud();
}
function handleTile(x,z){
  if(!landscape())return;
  if(game.phase==="place"){
    if(pending&&pending.x===x&&pending.z===z&&pending.handIndex===game.selectedHand&&!pending.error)confirmPlacement();
    else preview(x,z);
  }else if(game.phase==="choose"){
    const piece=game.placements.find(p=>p.x===x&&p.z===z);
    if(piece){game.selectedPlaced=piece.id;scene.update(game);renderUI();}
    else toast("Choose one of the five new elements.");
  }else if(game.phase==="ready"){
    const tower=game.towers.find(t=>t.x===x&&t.z===z);
    if(!tower){game.selectedTowers=[];scene.update(game);renderUI();return;}
    const idx=game.selectedTowers.indexOf(tower.id);
    if(idx>=0)game.selectedTowers.splice(idx,1);
    else if(game.selectedTowers.length===2)game.selectedTowers=[game.selectedTowers[1],tower.id];
    else game.selectedTowers.push(tower.id);
    scene.update(game);renderUI();
  }
}
const scene=new AtlasScene($("world"),handleTile,dt=>{
  if(game.phase==="combat"&&landscape()&&!document.hidden)stepCombat(game,dt);
  scene.update(game);
  if(game.phase!==shownPhase||game.wave!==shownWave){
    shownPhase=game.phase;shownWave=game.wave;clearPreview();renderUI();
  }
  hudClock+=dt;if(hudClock>.2){hudClock=0;updateHud();}
});
scene.attach(game);
$("recipes").replaceChildren(...RECIPES.map(r=>{
  const div=document.createElement("div");div.className="recipe";
  div.innerHTML="<b>"+r.name+"</b><small>"+MATERIALS[r.a].name+" + "+MATERIALS[r.b].name+"</small><span>"+r.effect+" · DMG "+r.damage+" · Range "+r.range+"</span>";
  return div;
}));
$("place").onclick=confirmPlacement;
$("cancelPreview").onclick=()=>{clearPreview();renderUI();};
$("keep").onclick=()=>{
  const err=keepElement(game,game.selectedPlaced);if(err)toast(err);scene.update(game);renderUI();
};
$("combine").onclick=()=>{
  if(game.selectedTowers.length!==2)return;
  const err=combine(game,...game.selectedTowers);if(err)toast(err);scene.update(game);renderUI();
};
$("seal").onclick=()=>{const err=startCombat(game);if(err)toast(err);renderUI();};
function restart(){
  game=createGame();shownPhase=game.phase;shownWave=game.wave;pending=null;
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
    case "escape":clearPreview();game.selectedTowers=[];scene.update(game);renderUI();break;
  }
});
renderUI();
