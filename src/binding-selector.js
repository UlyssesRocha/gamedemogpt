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
  return [...groups.values()].sort((a,b)=>
    Number(!!a.recipe.refinement)-Number(!!b.recipe.refinement)||
    (b.recipe.stage??0)-(a.recipe.stage??0)||
    b.recipe.ingredients.length-a.recipe.ingredients.length||
    (b.recipe.grade??0)-(a.recipe.grade??0)||
    a.recipe.name.localeCompare(b.recipe.name));
}
