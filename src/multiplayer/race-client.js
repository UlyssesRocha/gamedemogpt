import {SCROLL_ROOTS,STOPS,SIZE,MATERIALS,availableBindings,elementInfo,findRecipe,recipeAccepts,bindingDestinations} from "../logic.js?v=signatures1";
import {recipeEntries,craftingSuggestions} from "../recipe-tracker.js?v=damage-first1";
let view3d=null,loading3d=false,failed3d=false,recipeOpen=false,draftKey="",recipesKey="";
const $=id=>document.getElementById(id),title=s=>s.charAt(0).toUpperCase()+s.slice(1);
let aimId=null,bindingDestinationId=null;
let session=null,state=null,busy=false,polling=false,selected=[],tile=null,banVote=null,loadout=[],lastChapter=-1,phase=null,revision=0;
const notice=s=>{$("notice").textContent=s;};
async function api(path,data){
  const response=await fetch("/api/race/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  let result;try{result=await response.json();}catch{throw Error("Multiplayer server unavailable. Start the Node server (npm start) and open its address.");}
  if(!response.ok||result.error)throw Error(result.error??"Server request failed.");
  return result;
}
function receive(s){state=s;render();}
async function connect(path){
  if(busy)return;busy=true;notice("");
  try{const r=await api(path,{name:$("name").value,code:$("code").value});session={code:r.code,token:r.token};sessionStorage.setItem("mazequill-race",JSON.stringify(session));$("lobby").hidden=true;receive(r.state);}
  catch(e){notice(e.message);}finally{busy=false;}
}
async function poll(){
  if(!session||busy||polling)return;polling=true;const requestedRevision=revision;
  try{const r=await api("state",session);if(!busy&&revision===requestedRevision)receive(r.state);if($("notice").textContent.startsWith("Connection:"))notice("");}
  catch(e){notice("Connection: "+e.message);}finally{polling=false;}
}
async function action(type,extra={}){
  if(busy||!state||!session)return;busy=true;revision++;notice("");
  const chapter=state.players[state.seat]?.board?.wave;
  try{const r=await api("action",{...session,action:{type,chapter,...extra}});
    if(type==="bind"){const before=state.players[state.seat].board,dest=[...before.towers,...before.placements].find(t=>t.id===(extra.destinationId??extra.ids[0]));const b=r.state.players[r.state.seat].board,result=dest&&[...b.towers,...b.placements].find(t=>t.bindingWave===chapter&&t.x===dest.x&&t.z===dest.z);
      if(result){selected=[result.id];tile={x:result.x,z:result.z};}bindingDestinationId=null;}
    if(type==="undoBinding"){selected=[];tile=null;bindingDestinationId=null;aimId=null;}
    if(type==="moveBinding")tile={x:extra.x,z:extra.z};receive(r.state);}
  catch(e){notice(e.message);}finally{busy=false;}
}
$("create").onclick=()=>connect("create");$("join").onclick=()=>connect("join");
$("leave").onclick=()=>{sessionStorage.removeItem("mazequill-race");location.reload();};
$("lock").onclick=()=>state.phase==="ban"?action("vote",{root:banVote}):action("draft",{roots:loadout});
$("keep").onclick=()=>action("keep",{id:selected[0]});
$("bind").onclick=()=>action("bind",{ids:selected,destinationId:bindingDestinationId??selected[0]});
$("destroy").onclick=()=>tile&&action("destroy",tile);
$("seal").onclick=()=>action("seal");
$("recipesToggle").onclick=()=>{recipeOpen=!recipeOpen;render();};
function render(){
  $("lobby").hidden=true;$("leave").hidden=false;
  if(phase!==state.phase){phase=state.phase;selected=[];tile=null;}
  $("draft").hidden=!["lobby","ban","draft","error"].includes(state.phase);
  $("table").hidden=!["race","finished"].includes(state.phase);
  $("raceHud").hidden=$("table").hidden;
  const own=state.players[state.seat];
  if(!$("draft").hidden){
    $("phaseTitle").textContent=state.phase==="lobby"?"Room "+session.code:state.phase==="ban"?"Vote for one forbidden scroll":state.phase==="draft"?"Choose five of the seven remaining scrolls":"Match interrupted";
    $("phaseDetail").textContent=state.phase==="lobby"?state.players.length+"/4 players · share this room code":state.phase==="ban"?"One vote each. The server selects one submitted vote at random.":state.phase==="draft"?"Forbidden: "+title(state.banned):"The server encountered a simulation error.";
    if(state.deadline)$("phaseDetail").textContent+=" · "+Math.max(0,Math.ceil((state.deadline-Date.now())/1000))+"s remaining";
    $("roster").textContent=state.players.map(p=>p.name+(state.phase==="ban"?(p.voted?" · voted":" · voting"):state.phase==="draft"?(p.drafted?" · locked":" · choosing"):"")).join("  |  ");
    const locked=state.phase==="ban"?own.voted:own.drafted;
    const key=JSON.stringify([state.phase,state.banned,locked,banVote,loadout]);
    if(key!==draftKey){draftKey=key;$("choices").replaceChildren();
    if(["ban","draft"].includes(state.phase)){
      for(const root of SCROLL_ROOTS){
        const b=document.createElement("button");b.textContent=title(root);b.className="draft-card";b.style.setProperty("--scroll-color","#"+MATERIALS[root].color.toString(16).padStart(6,"0"));b.disabled=locked||root===state.banned;if(root===state.banned){const note=document.createElement("small");note.textContent="Forbidden";b.append(note);}
        b.classList.toggle("selected",state.phase==="ban"?banVote===root:loadout.includes(root));
        b.onclick=()=>{if(state.phase==="ban")banVote=root;else if(loadout.includes(root))loadout=loadout.filter(x=>x!==root);else if(loadout.length<5)loadout.push(root);render();};
        $("choices").append(b);
      }
      if(state.phase==="draft"){const note=document.createElement("details");const summary=document.createElement("summary");const families=availableBindings({scrollRoots:loadout}).filter(r=>r.stage===1);summary.textContent=families.length+" available families";note.append(summary);for(const f of families){const row=document.createElement("div");row.textContent=f.name+" · "+f.powerLabel;note.append(row);} $("choices").append(note);}
    }
    }
    $("lock").hidden=!["ban","draft"].includes(state.phase)||locked;
    $("lock").disabled=state.phase==="ban"?!banVote:loadout.length!==5;
    return;
  }
  if(!own.board)return;
  selected=selected.filter(id=>[...own.board.towers,...own.board.placements].some(p=>p.id===id));
  if(!view3d&&!loading3d&&!failed3d){
    loading3d=true;
    import("./race-scene.js?v=sealwall1").then(({RaceScene})=>{
      const c=document.createElement("canvas");c.setAttribute("aria-label","Four live Atlases on a shared 3D table");
      $("table").replaceChildren(c);$("table").classList.add("race3d");
      view3d=new RaceScene(c,(x,z)=>selectTile(x,z));loading3d=false;render();
    }).catch(error=>{console.warn("Race 3D fallback",error);failed3d=true;loading3d=false;view3d=null;$("table").classList.remove("race3d");$("table").replaceChildren();notice("3D unavailable — using the live 2D table.");render();});
  }
  if(view3d){
    view3d.update(state,selected,tile);$("views").hidden=false;
    const labels=["All Atlases",...state.players.map(p=>(p.seat===state.seat?"You":p.name)+" · "+p.board.lives+" HP")];
    if(!$("views").children.length)labels.forEach((label,i)=>{const b=document.createElement("button");b.onclick=()=>i===0?view3d.overview():view3d.focus(state.players[i-1].seat);$("views").append(b);});
    labels.forEach((label,i)=>$("views").children[i].textContent=label);
  }else{
  const order=[2,1,3,0],rotations=[180,270,90,0];
  if(!$("table").children.length){
    for(let i=0;i<4;i++){const a=document.createElement("div");a.className="atlas";const n=document.createElement("div");n.className="name";const c=document.createElement("canvas");c.width=340;c.height=340;a.append(n,c);$("table").append(a);}
    const pool=document.createElement("div");pool.className="pool";$("table").append(pool);
  }
  for(let i=0;i<4;i++){
    const p=state.players[(state.seat+order[i])%4],a=$("table").children[i],c=a.querySelector("canvas"),b=p.board;
    a.classList.toggle("own",p.seat===state.seat);a.classList.toggle("lost",b.lives<=0);
    a.querySelector(".name").textContent=(p.seat===state.seat?"You · ":"")+p.name+" · "+b.lives+" HP · "+(b.lives===0?"Lost":b.canSeal?"Ready":b.activeWaves.length?b.activeWaves.map(w=>w.wave).join("+"):"Building");
    draw(c,b,rotations[i],p.seat===state.seat);
    c.onclick=p.seat===state.seat?event=>clickBoard(event,c,b):null;
  }
  if(state.chapter!==lastChapter){lastChapter=state.chapter;const pool=$("table").lastElementChild;pool.classList.remove("pulse");void pool.offsetWidth;pool.classList.add("pulse");}
  }
  const b=own.board;
  selected=selected.filter(id=>[...b.towers,...b.placements].some(p=>p.id===id));
  $("chapter").textContent=state.phase==="finished"?(state.draw?"Draw":state.players[state.winner].name+" wins the Atlas Race"):"Global chapter "+state.chapter+" · Prepare "+b.wave+" · "+b.used+"/5 placed"+(state.lastSeal!==null?" · Last seal: "+state.players[state.lastSeal].name:"");
  const pool=[...b.towers,...b.placements],pieces=selected.map(id=>pool.find(p=>p.id===id)).filter(Boolean);
  let aim=$("aimTarget");if(!aim){aim=document.createElement("button");aim.id="aimTarget";aim.type="button";$("bind").after(aim);aim.onclick=()=>{aimId=aimId===selected[0]?null:selected[0];notice(aimId!==null?"Tap a tile within the selected tower range.":"Targeting cancelled.");render();};}const aimable=pieces.length===1&&b.towers.some(t=>t.id===pieces[0].id)&&(pieces[0].fixed||["trap","directional"].includes(pieces[0].power));aim.hidden=!aimable||state.phase!=="race"||b.lives<=0;aim.textContent=aimId!==null?"Cancel aim":"Set target";
  $("selection").textContent=pieces.length?pieces.map(p=>p.name+" · "+(p.powerLabel??"Attack")).join(" + "):b.message;
  const inactive=state.phase!=="race"||b.lives<=0;
  $("keep").disabled=inactive||b.phase!=="choose"||selected.length!==1||!b.placements.some(p=>p.id===selected[0]);
  const match=findRecipe(...pieces.map(p=>p.type));
  $("bind").disabled=inactive||!match||!availableBindings({scrollRoots:own.roots}).includes(match);
  $("bind").textContent=match?"Bind · "+match.name:"Bind";
  let destinations=$("raceBindingSites");if(!destinations){destinations=document.createElement("div");destinations.id="raceBindingSites";destinations.setAttribute("role","group");$("bind").after(destinations);}
  const eligible=!inactive&&match&&availableBindings({scrollRoots:own.roots}).includes(match);
  let undo=$("undoBinding");
  if(!undo){
    undo=document.createElement("button");undo.id="undoBinding";undo.type="button";
    undo.textContent="Undo bind";undo.onclick=()=>action("undoBinding",{id:selected[0]});
    $("bind").after(undo);
  }
  undo.hidden=inactive||selected.length!==1||!b.undoable?.includes(selected[0]);
  const moveSites=!inactive&&pieces.length===1?bindingDestinations(b,pieces[0].id):[];
  if(!pieces.some(p=>p.id===bindingDestinationId))bindingDestinationId=pieces[0]?.id??null;
  destinations.hidden=!eligible&&!moveSites.length;
  if(!destinations.hidden){
    const label=document.createElement("small");label.textContent=eligible?"Result tile: ":"Move result: ";destinations.replaceChildren(label);
    for(const site of eligible?pieces:moveSites){const btn=document.createElement("button");btn.type="button";btn.textContent=(site.x+1)+", "+(site.z+1);btn.title=elementInfo(site.type).name;
      if(eligible){btn.setAttribute("aria-pressed",String(site.id===bindingDestinationId));btn.onclick=()=>{bindingDestinationId=site.id;render();};}else btn.onclick=()=>action("moveBinding",{id:pieces[0].id,x:site.x,z:site.z});destinations.append(btn);}
  }
  $("destroy").disabled=inactive||!tile||!b.olderTiles?.includes(tile.x+","+tile.z);
  $("seal").disabled=inactive||!b.canSeal;
  $("recipesToggle").setAttribute("aria-expanded",String(recipeOpen));$("raceRecipes").hidden=!recipeOpen;
  if(recipeOpen){const pool=[...b.towers,...b.placements],key=JSON.stringify([pool.map(p=>[p.id,p.type]),selected]);if(key===recipesKey)return;recipesKey=key;const recipes=availableBindings({scrollRoots:own.roots}),entries=recipeEntries(recipes,pool,selected[0]);const context=pieces[0]?.type;const relevant=context?entries.filter(e=>recipeAccepts(e.recipe,context)&&!e.recipe.refinement):entries;
    const suggestions=craftingSuggestions(relevant.length?relevant:entries,new Set(),context,5);$("raceRecipes").replaceChildren(...suggestions.map(e=>{const line=document.createElement("div");line.className="recipe-line"+(e.complete?" ready":"");line.textContent=e.recipe.name+" · "+e.ingredients.map(i=>(i.piece?"✓ ":"")+elementInfo(i.type).name).join(" + ");if(e.complete){const btn=document.createElement("button");btn.textContent="Select";btn.onclick=()=>{selected=e.pieces.map(p=>p.id);tile={x:e.pieces[0].x,z:e.pieces[0].z};render();};line.append(" ",btn);}return line;}));}
}
function clickBoard(event,canvas,b){
  if(state.phase!=="race"||b.lives<=0)return;
  const r=canvas.getBoundingClientRect(),x=Math.floor((event.clientX-r.left)/r.width*SIZE),z=Math.floor((event.clientY-r.top)/r.height*SIZE);
  selectTile(x,z);
}
function selectTile(x,z){
  const b=state.players[state.seat].board;if(state.phase!=="race"||b.lives<=0||x<0||z<0||x>=SIZE||z>=SIZE)return;
  if(aimId!==null){const id=aimId;aimId=null;action("aim",{id,x,z});return;}
  const p=[...b.towers,...b.placements].find(t=>t.x===x&&t.z===z);
  if(p){selected=selected.includes(p.id)?selected.filter(id=>id!==p.id):[...selected.slice(-2),p.id];tile={x,z};render();}
  else if(b.walls.includes(x+","+z)){tile={x,z};selected=[];render();}
  else if(b.phase==="place"){selected=[];tile=null;action("place",{x,z});}
}
function draw(canvas,b,angle,isOwn){
  const ctx=canvas.getContext("2d"),w=canvas.width,cell=w/SIZE;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,w);ctx.translate(w/2,w/2);ctx.rotate(angle*Math.PI/180);ctx.translate(-w/2,-w/2);
  ctx.fillStyle="#dcc8a4";ctx.fillRect(0,0,w,w);
  ctx.strokeStyle="#b9a27e";ctx.lineWidth=.7;
  for(let i=0;i<=SIZE;i++){ctx.beginPath();ctx.moveTo(i*cell,0);ctx.lineTo(i*cell,w);ctx.moveTo(0,i*cell);ctx.lineTo(w,i*cell);ctx.stroke();}
  const center=(x,z)=>[(x+.5)*cell,(z+.5)*cell];
  const route=b.route;ctx.strokeStyle="#8f7a61";ctx.lineWidth=2.5;ctx.setLineDash([3,3]);ctx.beginPath();route.forEach((p,i)=>{const [x,z]=center(p.x,p.z);i?ctx.lineTo(x,z):ctx.moveTo(x,z);});ctx.stroke();ctx.setLineDash([]);
  for(const stop of STOPS.slice(1,-1)){const [x,z]=center(stop.x,stop.z);ctx.fillStyle="#b59a6b";ctx.fillRect(x-6,z-6,12,12);ctx.fillStyle="#3d3025";ctx.font="9px Georgia";ctx.fillText(stop.name,x-3,z+3);}
  ctx.fillStyle="#33253c";ctx.fillRect(0,0,cell*2,cell*2);ctx.fillStyle="#f5e2ae";ctx.fillRect(w-cell*2,w-cell*2,cell*2,cell*2);
  for(const key of b.walls){const [x,z]=key.split(",").map(Number);ctx.fillStyle="#a58e6f";ctx.fillRect(x*cell+1,z*cell+1,cell-2,cell-2);}
  for(const p of [...b.towers,...b.placements]){
    const [x,z]=center(p.x,p.z);ctx.fillStyle="#"+Number(p.color??0x8c735c).toString(16).padStart(6,"0");ctx.beginPath();ctx.moveTo(x,z-cell*.42);ctx.lineTo(x+cell*.38,z+cell*.35);ctx.lineTo(x-cell*.38,z+cell*.35);ctx.closePath();ctx.fill();ctx.strokeStyle=isOwn&&selected.includes(p.id)?"#fdf2bb":"#604e40";ctx.lineWidth=isOwn&&selected.includes(p.id)?3:1;ctx.stroke();
  }
  for(const shot of b.shots){ctx.strokeStyle="#f8da91";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(...center(shot.from.x,shot.from.z));ctx.lineTo(...center(shot.to.x,shot.to.z));ctx.stroke();}
  for(const e of b.enemies){const [x,z]=center(e.x,e.z);ctx.fillStyle="#3d3147";ctx.beginPath();ctx.arc(x,z,cell*.26,0,2*Math.PI);ctx.fill();ctx.fillStyle="#59875c";ctx.fillRect(x-5,z-8,10*Math.max(0,e.hp/e.maxHp),2);}
  if(b.lives<=0){ctx.fillStyle="#38273899";ctx.fillRect(0,0,w,w);}
}
try{const saved=JSON.parse(sessionStorage.getItem("mazequill-race")??"null");if(saved?.code&&saved?.token){session=saved;api("state",session).then(r=>receive(r.state)).catch(()=>{session=null;sessionStorage.removeItem("mazequill-race");});}}catch{}
setInterval(poll,250);
