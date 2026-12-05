import { MATERIALS, RECIPES, createGame, placeElement, keepElement, combine, findRecipe, startCombat, stepCombat, keyOf } from "./logic.js";
import { AtlasScene } from "./scene.js";

const $ = id => document.getElementById(id);
const symbol = {paper:"▱",ink:"◕",ember:"♨",wax:"✥",compass:"✧",thread:"◎",glass:"◇",feather:"⌁"};
let game=createGame();
let toastTimeout=0;
let shownPhase=game.phase, shownWave=game.wave;
function prettyPhase(phase) {
  return ({place:"Placement",choose:"Choose a Keeper",ready:"Ready for Combat",combat:"Ink Invasion",gameover:"Atlas Overrun"})[phase]??phase;
}
function toast(msg) {
  $("toast").textContent=msg;$("toast").hidden=false;
  window.clearTimeout(toastTimeout);toastTimeout=window.setTimeout(()=>$("toast").hidden=true,3300);
}
function selectionText(){
  if(game.phase==="choose") {
    const one=game.placements.find(p=>p.id===game.selectedPlaced);
    return one?"Keep "+MATERIALS[one.type].name+" at ("+(one.x+1)+","+(one.z+1)+")? The other four become maze barriers.":"Choose a highlighted placement, here or on the map.";
  }
  if(game.phase==="ready") {
    const chosen=game.selectedTowers.map(id=>game.towers.find(t=>t.id===id)).filter(Boolean);
    if(chosen.length===0)return "Select two existing defenders on the board to see if they have an Atlas Codex recipe.";
    if(chosen.length===1)return chosen[0].name+" selected — choose a second defender to bind.";
    const recipe=findRecipe(chosen[0].type,chosen[1].type);
    return recipe?"Available: "+chosen[0].name+" + "+chosen[1].name+" → "+recipe.name+".":"No recipe yet for "+chosen[0].name+" + "+chosen[1].name+".";
  }
  if(game.phase==="place")return "Choose an element below, then click an empty map cell. Hover to preview the revised monster route.";
  if(game.phase==="combat")return "Towers attack automatically. Survive the wave to draw five more elements.";
  return "Press Reset to begin another run.";
}
function renderUI() {
  $("phase").textContent=prettyPhase(game.phase);
  $("message").textContent=game.message;
  $("stage-label").textContent=game.phase==="combat"?"DEFEND • Ink creatures advancing":
    game.phase==="ready"?"READY • Bind defenders or Seal the Page":
    game.phase==="choose"?"BUILD • Choose the one element to retain":
    game.phase==="gameover"?"THE ATLAS HAS FALLEN":"BUILD • Place five random elements";
  $("help").textContent=game.phase==="place"?"Click an empty tile to place the selected element.":
    game.phase==="choose"?"Click one of the five placed elements to keep it.":
    game.phase==="ready"?"Select two defenders to craft, or begin the ink wave.":
    game.phase==="combat"?"Ink creatures follow seals 1–5 before escaping.":"Use Reset to try again.";
  $("handCounter").textContent=game.phase==="place"||game.phase==="choose"?game.used.length+" / 5 placed":
    game.phase==="ready"?"1 retained · 4 converted to barriers":
    game.phase==="combat"?"Defending chapter "+game.wave:"Game over";
  $("handTitle").textContent=game.phase==="place"?"Place 5 randomly drawn elements":
    game.phase==="choose"?"Choose one element to retain":
    game.phase==="ready"?"Keepers and Bindings":
    game.phase==="combat"?"Towers defend automatically":"Reset to replay";
  $("hand").replaceChildren();
  game.hand.forEach((type,i)=>{
    const mat=MATERIALS[type],used=game.used.includes(i);
    const btn=document.createElement("button");btn.type="button";btn.className="element-card";
    btn.style.setProperty("--accent","#"+mat.color.toString(16).padStart(6,"0"));
    if(used)btn.classList.add("used");
    if(game.phase==="place"&&game.selectedHand===i)btn.classList.add("selected");
    btn.innerHTML='<span class="symbol">'+symbol[type]+'</span><b>'+mat.name+'</b><small>'+(used?"Placed":"Element "+(i+1))+"</small>";
    btn.disabled=game.phase!=="place"||used;
    btn.setAttribute("aria-pressed",String(game.phase==="place"&&game.selectedHand===i));
    btn.addEventListener("click",()=>{game.selectedHand=i;renderUI();});
    $("hand").append(btn);
  });
  $("choiceWrap").hidden=game.phase!=="choose";
  $("choices").replaceChildren();
  if(game.phase==="choose")for(const piece of game.placements) {
    const b=document.createElement("button");b.type="button";
    b.textContent=MATERIALS[piece.type].name+" · "+(piece.x+1)+","+(piece.z+1);
    b.className=game.selectedPlaced===piece.id?"selected":"";
    b.onclick=()=>{game.selectedPlaced=piece.id;renderUI();};
    $("choices").append(b);
  }
  $("keep").disabled=game.phase!=="choose"||game.selectedPlaced==null;
  $("combine").disabled=game.phase!=="ready" || game.selectedTowers.length!==2 ||
    !findRecipe(...game.selectedTowers.map(id=>game.towers.find(t=>t.id===id)?.type));
  $("seal").disabled=game.phase!=="ready";
  $("selection").textContent=selectionText();
  updateHud();
}
function updateHud() {
  $("wave").textContent=String(game.wave).padStart(2,"0");
  $("lives").textContent=game.lives;
  $("kills").textContent=game.kills;
  $("towerCount").textContent=game.towers.length;
  $("mazeLength").textContent=game.route?game.route.length-1:"—";
  $("enemies").textContent=game.enemies.length+(game.phase==="combat"?" / "+game.spawnTotal:"");
}
function handleTile(x,z) {
  if(game.phase==="place") {
    const error=placeElement(game,x,z,game.selectedHand);
    if(error)toast(error);
  } else if(game.phase==="choose") {
    const piece=game.placements.find(p=>p.x===x&&p.z===z);
    if(piece)game.selectedPlaced=piece.id;
    else toast("Choose one of the five new elements.");
  } else if(game.phase==="ready") {
    const picked=game.towers.find(t=>t.x===x&&t.z===z);
    if(picked) {
      const index=game.selectedTowers.indexOf(picked.id);
      if(index>=0)game.selectedTowers.splice(index,1);
      else if(game.selectedTowers.length===2)game.selectedTowers=[game.selectedTowers[1],picked.id];
      else game.selectedTowers.push(picked.id);
    } else if(game.walls.has(keyOf(x,z)))toast("A paper barrier cannot be bound as an element.");
  }
  scene.update(game);renderUI();
}
const scene=new AtlasScene($("world"),handleTile,dt=>{
  if(game.phase==="combat")stepCombat(game,dt);
  scene.update(game);
  if(game.phase!==shownPhase||game.wave!==shownWave){
    shownPhase=game.phase;shownWave=game.wave;renderUI();
  }
  hudClock+=dt;
  if(hudClock>.2) {hudClock=0;updateHud();}
});
let hudClock=0;
scene.attach(game);
$("recipes").replaceChildren(...RECIPES.map(r=>{
  const item=document.createElement("div");item.className="recipe";
  item.innerHTML="<b>"+r.name+"</b><span>↗ "+r.effect+"</span><small>"+MATERIALS[r.a].name+" + "+MATERIALS[r.b].name+"</small>";
  return item;
}));
$("keep").onclick=()=>{
  const error=keepElement(game,game.selectedPlaced);
  if(error)toast(error);scene.update(game);renderUI();
};
$("combine").onclick=()=>{
  if(game.selectedTowers.length!==2)return;
  const error=combine(game,...game.selectedTowers);
  if(error)toast(error);scene.update(game);renderUI();
};
$("seal").onclick=()=>{
  const error=startCombat(game);
  if(error)toast(error);renderUI();
};
$("restart").onclick=()=>{
  game=createGame();shownPhase=game.phase;shownWave=game.wave;
  scene.attach(game);renderUI();
};
$("rotL").onclick=()=>scene.rotate(-1);
$("rotR").onclick=()=>scene.rotate(1);
$("resetView").onclick=()=>scene.resetCamera();
$("path").onclick=()=>{
  scene.showPath=!scene.showPath;scene.updateRoute();
  $("path").textContent="Path: "+(scene.showPath?"On":"Off");
  $("path").setAttribute("aria-pressed",String(scene.showPath));
};
document.addEventListener("keydown",e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target?.matches("input,textarea"))return;
  const key=e.key.toLowerCase();
  if(key==="q")scene.rotate(-1);
  if(key==="e")scene.rotate(1);
  if(key==="r")scene.resetCamera();
  if(key==="p")$("path").click();
  if(e.key==="Enter"&&game.phase==="ready")$("seal").click();
  if(e.key==="Escape") {game.selectedTowers=[];renderUI();}
});
renderUI();
