import { towerProfile } from "./tower-inspector.js?v=boost-hud1";
import { ALL_BINDINGS, RECIPES, SCROLL_ROOTS, SCROLL_COUNT, recipeRoots, elementInfo, validScrolls } from "./logic.js?v=undo1";

const bindings = new Map(ALL_BINDINGS.map(r => [r.id,r]));
const costs = new Map();
function cost(id) {
  if (!bindings.has(id)) return {pieces:1, depth:0};
  if (!costs.has(id)) {
    const parts = bindings.get(id).ingredients.map(cost);
    costs.set(id, {pieces:parts.reduce((sum,p)=>sum+p.pieces,0), depth:1+Math.max(...parts.map(p=>p.depth))});
  }
  return costs.get(id);
}
const owners = new Map();
function skills(r) { return r.special.split(",").filter(Boolean); }
for (const r of RECIPES) for (const skill of skills(r)) {
  if (!owners.has(skill)) owners.set(skill,new Set());
  owners.get(skill).add(r.design);
}
export const plans = RECIPES.map(r=>{
  const {pieces,depth} = cost(r.id), roots = recipeRoots(r.id);
  const score = pieces + depth + roots.length - 3;
  const exclusive = skills(r).filter(s=>owners.get(s).size===1);
  return {r,roots,pieces,depth,exclusive,tier:score<=6?0:score<=19?1:2};
}).sort((a,b)=>b.exclusive.length-a.exclusive.length || a.pieces-b.pieces || a.r.name.localeCompare(b.r.name));

export function mountPlanner({chosen,pins,icon,path,track}) {
  const $ = id=>document.getElementById(id);
  const node = (tag,cls,text)=>{
    const el=document.createElement(tag);
    el.className=cls;
    if(text!=null) el.textContent=text;
    return el;
  };
  const name = id=>elementInfo(id).name.replace(/ I$/,"");
  const tabs = ["Available","Not available","All"];
  const stages = ["Early game","Mid game","Late game"];
  let tab=0, incoming=null, outgoing=null, previous=new Set();
  const fits = (p,list)=>p.roots.every(id=>list.includes(id));
  const buttons=SCROLL_ROOTS.map(id=>{
    const b=node("button","seal");
    b.append(icon(id),node("span","",name(id)),node("b",""));
    b.onclick=()=>{
      const index=chosen.indexOf(id);
      if(incoming) {
        if(id===incoming) incoming=outgoing=null;
        else if(index>=0) outgoing=id;
        else incoming=id;
      } else if(index>=0) chosen.splice(index,1);
      else if(chosen.length<SCROLL_COUNT) chosen.push(id);
      else incoming=id;
      paint();
    };
    return b;
  });
  $("scrollChoices").replaceChildren(...buttons);
  const filters=tabs.map((label,i)=>{
    const b=node("button","",label);
    b.onclick=()=>{tab=i;paint();};
    return b;
  });
  $("planTabs").replaceChildren(...filters);
  $("cancelSwap").onclick=()=>{incoming=outgoing=null;paint();};
  $("applySwap").onclick=()=>{
    if(!incoming||!outgoing)return;
    chosen[chosen.indexOf(outgoing)]=incoming;
    incoming=outgoing=null;

    paint();
  };
  function card(p,status,allowed) {
    const {r,exclusive,pieces,depth}=p;
    const b=node("button","planCard"+(exclusive.length?" rare":""));
    b.dataset.status=status;
    const art=node("span","planArt");
    art.dataset.id=r.id;
    art.append(icon(r.id));
    const info=node("span","planInfo");
    info.append(node("strong","",r.name),node("small","",r.powerLabel+" · "+pieces+" pcs"));
    const parts=node("span","planParts");
    for(const id of r.ingredients) {
      const part=icon(id);
      part.title=elementInfo(id).name;
      if(recipeRoots(id).some(root=>!chosen.includes(root))) part.classList.add("absent");
      part.append(node("i","",elementInfo(id).grade||elementInfo(id).stage));
      parts.append(part);
    }
    info.append(parts);
    const missing=p.roots.filter(id=>!chosen.includes(id));
    const tag=(exclusive.length?"★ ":"")+skills(r).join(" · ");
    if(tag) info.append(node("em","",tag));
    const label=status || (missing.length?"Needs "+missing.map(name).join(", "):pins.has(r.id)?"Tracked":"");
    if(label) info.append(node("small","flag",label));
    b.append(art,info);
    b.onclick=()=>{
      path(r.id,true);
      const details=$("planDetail");
      details.hidden=false;
      details.replaceChildren(node("span","",[towerProfile(r).description,tag,r.damage+" damage",r.range+" range",pieces+" base pieces",depth+" merge levels"].filter(Boolean).join(" · ")));
      const pin=node("button","",pins.has(r.id)?"Untrack":"Track recipe");
      pin.disabled=!allowed||(!pins.has(r.id)&&pins.size>=3);
      if(!allowed) pin.textContent="Missing scrolls";
      else if(pin.disabled) pin.textContent="3 tracked";
      pin.onclick=()=>{track(r.id);pin.textContent=pins.has(r.id)?"Untrack":"Track recipe";paint();};
      details.append(pin);
    };
    return b;
  }
  function paint(){

    const preview=outgoing?chosen.map(id=>id===outgoing?incoming:id):chosen;
    const available=plans.filter(p=>fits(p,chosen));
    const after=plans.filter(p=>fits(p,preview));
    const current=new Set(available.map(p=>p.r.id));
    for(const id of pins) if(!current.has(id)) pins.delete(id);
    buttons.forEach((b,i)=>{
      const id=SCROLL_ROOTS[i],on=chosen.includes(id);
      b.setAttribute("aria-pressed",on);
      b.dataset.swap=id===incoming?"add":id===outgoing?"drop":"";
      b.lastChild.textContent=id===incoming?"+":id===outgoing?"−":on?"✓":"";
    });
    $("scrollCount").textContent=chosen.length+" / "+SCROLL_COUNT;
    $("beginFight").disabled=!validScrolls(chosen)||!!incoming;
    $("beginFight").hidden=!!incoming;
    $("cancelSwap").hidden=$("applySwap").hidden=!incoming;
    $("applySwap").disabled=!outgoing;
    $("planTabs").hidden=!!incoming;
    $("swapHint").hidden=!incoming;
    $("swapHint").textContent=outgoing?name(outgoing)+" → "+name(incoming):incoming?"Choose a scroll to replace with "+name(incoming):"";
    filters.forEach((b,i)=>b.setAttribute("aria-pressed",tab===i));
    const shown=outgoing?plans.filter(p=>fits(p,chosen)!==fits(p,preview)):
      tab===0?available:tab===1?plans.filter(p=>!fits(p,chosen)):plans;
    const groups=stages.map((title,i)=>{
      const col=node("section","planStage"), list=node("div","planList");
      const rows=shown.filter(p=>p.tier===i);
      col.append(node("h2","",title+" · "+rows.length),list);
      for(const p of rows){
        const ok=current.has(p.r.id);
        list.append(card(p,outgoing?(ok?"− Lose":"+ Gain"):ok&&!previous.has(p.r.id)?"New":"",ok));
      }
      if(!rows.length)list.append(node("p","",outgoing?"No changes":tab===1?"All towers available":"No matching towers"));
      return col;
    });
    if(tab===0 && !shown.length && !incoming && chosen.length<SCROLL_COUNT){
      const prompt=node("section","pickPrompt");
      const progress=node("div","pickProgress");
      progress.setAttribute("aria-hidden","true");
      for(let i=0;i<SCROLL_COUNT;i++) progress.append(node("i",i<chosen.length?"filled":""));
      prompt.append(progress,node("h2","","Select "+SCROLL_COUNT+" scrolls for this match"),
        node("p","","Tap scrolls on the left to see which towers you can build."));
      $("planStages").replaceChildren(prompt);
    }else $("planStages").replaceChildren(...groups);
    previous=current;
    const families=after.filter(p=>p.r.stage===1);
    const damage=p=>p.r.damage>0;
    const control=p=>["trap","curse","control"].includes(p.r.power)||skills(p.r).some(s=>["slow","stun","freeze"].includes(s));
    const counts=[damage,control,p=>p.r.power==="boost"].map(test=>families.filter(test).length);
    $("coverage").replaceChildren(...counts.map((count,i)=>node("span","",["Damage","Control","Support"][i]+" · "+count)));
    $("planNote").textContent=preview.length<SCROLL_COUNT?"Select "+(SCROLL_COUNT-preview.length)+" more":!after.some(p=>!p.tier&&damage(p))?"Low early damage":!after.some(p=>p.tier===2)?"No late towers":families.length+" families";
  }
  const clear=()=>{$("planDetail").hidden=true;};
  $("recipePathDialog").addEventListener("close",clear);
  paint();
  return ()=>{

    $("recipePathDialog").removeEventListener("close",clear);
  };
}
