// Keep concrete board combinations intact, but present one card per craftable result.
export function groupBindingOptions(options,findRecipe,exactSize=null){
  const groups=new Map(),seen=new Set();
  for(const option of options){
    const {recipe,pieces}=option;
    if(exactSize!==null&&pieces.length!==exactSize)continue;
    if(findRecipe(...pieces.map(p=>p.type))?.id!==recipe.id)continue;
    const key=JSON.stringify(pieces.map(p=>p.id).sort((a,b)=>a-b));
    if(seen.has(key))continue;
    seen.add(key);
    if(!groups.has(recipe.id))groups.set(recipe.id,{recipe,variants:[]});
    groups.get(recipe.id).variants.push(option);
  }
  return [...groups.values()].sort((a,b)=>compareBindingResults(a.recipe,b.recipe));
}

export function compareBindingResults(a,b){
  return Number(!!b.sig)-Number(!!a.sig)||Number(!!a.refinement)-Number(!!b.refinement)||
    (b.stage??0)-(a.stage??0)||
    b.ingredients.length-a.ingredients.length||
    (b.grade??0)-(a.grade??0)||
    a.name.localeCompare(b.name);
}
