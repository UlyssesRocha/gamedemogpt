import { ingredientMatches, recipeAccepts, isStarterOffence } from "./logic.js?v=global-boost1";
// Minimum-grade progress against the visible phase-eligible roster only.
export function recipeEntries(recipes,pool,preferredId=null){
 const ordered=[...pool].sort((a,b)=>Number(b.id===preferredId)-Number(a.id===preferredId));
 return recipes.map(recipe=>{
  const used=new Set();
  const ingredients=recipe.ingredients.map(type=>{const piece=ordered.find(t=>ingredientMatches(recipe,type,t.type)&&!used.has(t.id))??null;if(piece)used.add(piece.id);return {type:piece?.type??type,piece};});
  const pieces=ingredients.flatMap(i=>i.piece?[i.piece]:[]);
  if(preferredId!=null)pieces.sort((a,b)=>Number(b.id===preferredId)-Number(a.id===preferredId));
  return {recipe,ingredients,pieces,progress:pieces.length,complete:pieces.length===ingredients.length};
 });
}

export function rankRecipes(entries,pinned,context){
 return [...entries].sort((a,b)=>Number(b.complete)-Number(a.complete)||Number(pinned.has(b.recipe.id))-Number(pinned.has(a.recipe.id))||Number(recipeAccepts(b.recipe,context))-Number(recipeAccepts(a.recipe,context))||(b.progress/b.ingredients.length)-(a.progress/a.ingredients.length)||b.progress-a.progress||Number(isStarterOffence(b.recipe))-Number(isStarterOffence(a.recipe))||a.recipe.name.localeCompare(b.recipe.name));
}

export function visibleRecipes(entries,pinned,context,limit=3){
 const ranked=rankRecipes(entries,pinned,context),visible=ranked.filter(e=>e.progress>0||pinned.has(e.recipe.id)).slice(0,limit);
 for(const e of ranked.filter(e=>pinned.has(e.recipe.id)&&!visible.includes(e))){
  let index=-1;for(let i=visible.length-1;i>=0;i--)if(!pinned.has(visible[i].recipe.id)&&!visible[i].complete){index=i;break;}
  if(index<0&&visible.length>=limit)for(let i=visible.length-1;i>=0;i--)if(!pinned.has(visible[i].recipe.id)){index=i;break;}
  if(index>=0)visible.splice(index,1,e);else visible.push(e);
 }
 return rankRecipes(visible,pinned,context);
}

// Live and pinned recipes take priority; fill empty slots with draft-specific examples.
export function guidedRecipes(entries,pinned,context,starters=[],limit=3){
 const visible=visibleRecipes(entries,pinned,context,limit);
 for(const r of starters){
  if(visible.length>=limit)break;
  const entry=entries.find(e=>e.recipe.id===r.id);
  if(entry&&!visible.includes(entry))visible.push(entry);
 }
 return visible;
}
export function craftingLesson(phase,used,hasReady){
 if(phase==="place")return used===0?"Place five random pieces from your chosen scrolls.":hasReady?"Recipe ready! Bind now using new or retained pieces.":"Place "+Math.max(0,5-used)+" more. Bind whenever ingredients match.";
 if(phase==="choose")return hasReady?"Recipe ready! Bind new and retained pieces, then keep one new defender.":"Keep one new defender for a future recipe. Other new candidates become barriers.";
 if(phase==="ready")return "Bind retained ingredients of the minimum grades shown.";
 return "";
}

// Crafted combinations are the focus; ordinary refinements remain available
// through the board's Bind action but never occupy a recipe recommendation slot.
export function craftingSuggestions(entries,pinned,context,limit=3){
 const crafted=entries.filter(e=>!e.recipe.refinement);
 const visible=visibleRecipes(crafted,pinned,context,limit);
 const fallback=[...crafted].sort((a,b)=>Number(isStarterOffence(b.recipe))-Number(isStarterOffence(a.recipe))||a.recipe.stage-b.recipe.stage||a.recipe.ingredients.reduce((s,t)=>s+gradeCost(t),0)-b.recipe.ingredients.reduce((s,t)=>s+gradeCost(t),0)||a.recipe.name.localeCompare(b.recipe.name));
 for(const e of fallback){if(visible.length>=limit)break;if(!visible.includes(e))visible.push(e);}
 return visible;
}
function gradeCost(type){return Number(type.match(/-([2-6])$/)?.[1]??1);}
export function upgradePath(recipes,target){
 const byId=new Map(recipes.filter(r=>!r.refinement).map(r=>[r.id,r])),seen=new Set(),path=[];
 function visit(id){
  const r=byId.get(id);if(!r||seen.has(id))return;
  seen.add(id);r.ingredients.forEach(visit);path.push(r);
 }
 visit(target);return path;
}
export function nextUpgrades(recipes,type){return recipes.filter(r=>!r.refinement&&recipeAccepts(r,type));}

// All visible pieces share a planning pool. Only building permits binding.
export function selectedRecipeContext(game){
 const tile=game.inspectedTile;
 if(!tile||!["place","choose","ready","combat"].includes(game.phase))return null;
 const at=t=>t.x===tile.x&&t.z===tile.z;
 const piece=game.placements.find(at),tower=piece??game.towers.find(at);
 if(!tower)return null;
 const temporary=!!piece;
 const canBind=["place","choose","ready"].includes(game.phase);
 return {tower,type:tower.type,pool:[...game.towers,...game.placements],temporary,canBind};
}
export function recipesUsingTower(entries,type){
 if(!type)return [];
 return entries.filter(e=>!e.recipe.refinement&&recipeAccepts(e.recipe,type));
}

// A new tower selection always reopens the tracker; normal rerenders do not.
export function recipeHudSelectionState(open,previousId,selectedId,phaseChanged=false){
 const changed=previousId!==selectedId;
 const nextOpen=changed&&selectedId!=null?true:phaseChanged&&open!==false?null:open;
 return {open:nextOpen,changed};
}
