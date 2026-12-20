import {roles} from "./metals.js";
import {atlasFor} from "./atlases.js?v=illumination1";
import { plannerIcon } from "./planner-icons.js";
import { towerProfile } from "./tower-inspector.js?v=illumination1";
import { towerForScrolls, ALL_BINDINGS, RECIPES, SCROLL_ROOTS, SCROLL_COUNT, recipeRoots, elementInfo, validScrolls } from "./logic.js?v=illumination1";

const bindings = new Map(ALL_BINDINGS.map(r => [r.id,r]));
const costs = new Map();
function cost(id) {
  if (!bindings.has(id)) return {pieces:1, depth:0};
  if (!costs.has(id)) {
    const parts = bindings.get(id).ingredients.map(cost);
    costs.set(id, {pieces:parts.reduce((sum,p)=>sum+p.pieces,0), depth:(bindings.get(id).refinement?0:1)+Math.max(...parts.map(p=>p.depth))});
  }
  return costs.get(id);
}
const stages = ["Bind I","Bind II","Bind III","Bind IV","Bind V"];
const owners = new Map();
function skills(r) { return r.special.split(",").filter(Boolean); }
for (const r of RECIPES) for (const skill of skills(r)) {
  if (!owners.has(skill)) owners.set(skill,new Set());
  owners.get(skill).add(r.design);
}
const rarityRank = {Exclusive:4,"Super rare":3,Rare:2,Uncommon:1,Common:0};
const rarityIcon = {Exclusive:"♛","Super rare":"✦",Rare:"◆"};
export const plans = RECIPES.map(r=>{
  const {pieces,depth} = cost(r.id), roots = recipeRoots(r.id);
  const exclusive = skills(r).filter(s=>owners.get(s).size===1);
  return {r,roots,pieces,depth,exclusive,tier:depth-1};
}).sort((a,b)=>rarityRank[b.r.rarity]-rarityRank[a.r.rarity] || a.r.name.localeCompare(b.r.name));

const node=(tag,cls,text)=>{
  const el=document.createElement(tag);
  el.className=cls;
  if(text!=null)el.textContent=text;
  return el;
};

export function plannerStats(r){
  const profile=towerProfile(r);
  const stats=profile.stats.map(stat=>({...stat}));
  const interval=stats.findIndex(s=>s.label==="Interval");
  if(interval>1)stats.splice(1,0,...stats.splice(interval,1));
  if(r.power==="summoner"){
    const count=Math.min(4,Math.max(1,r.stage||1));
    const hit=(r.budgetDps??r.damage/r.interval)*.8/count*.7;
    stats.splice(1,0,{label:"Per hit",value:String(+hit.toFixed(2)),icon:"attack"},
      {label:"Interval",value:"0.7s",icon:"attackSpeed"});
  }
  if(r.power==="beam"){
    const dmg=stats.find(s=>s.label==="Damage / tick");
    if(dmg)dmg.label="Base / tick";
  }
  if(r.design==="tempest-engine"){
    const dmg=stats.find(s=>s.label==="Damage");
    if(dmg){dmg.label="Damage / tick";dmg.value=String(+(.7*r.damage).toFixed(2));}
  }
  if(r.power==="curse")stats.push({label:"Interval",value:+r.interval.toFixed(2)+"s",icon:"attackSpeed"});
  if(r.power==="area"||r.power==="pulse"||r.power==="multi"){
    const cap=r.power==="area"?Math.max(5,r.targetLimit??5):r.power==="pulse"?7:r.targetLimit??2;
    stats.push({label:"Max targets",value:String(cap),icon:"attack"});
  }
  const push=stats.find(s=>s.label==="Rewind");
  if(push)push.label="Pushback";
  if(r.power==="control"&&r.special.includes("freeze"))stats.push({label:"Duration",value:"0.8s",icon:"attackSpeed"});
  return stats;
}
const brief={"Damage / tick":"Tick dmg","Base / tick":"Base tick","Vulnerability":"Dmg taken","Damage boost":"Damage","Range boost":"Range","Attack rate":"Atk speed","Crit chance":"Crit","Overcharge":"Burst dmg","Max targets":"Targets"};
function statRow(r,compact){
  const row=node("span","planStats");
  const stats=plannerStats(r);
  for(const stat of stats.slice(0,compact && !stats.some(s=>s.label==="Impact")?3:undefined)){
    const cell=node("span","planMetric");
    let label=compact?brief[stat.label]||stat.label:stat.label,value=stat.value;
    if(stat.label==="Interval"){
      const ability=["control","curse","trap","artillery","nuker"].includes(r.power);
      const tick=["area","beam"].includes(r.power)||r.design==="tempest-engine";
      if(ability)label="Cooldown";
      else{
        label=tick?"Ticks/s":compact?"Atk/s":"Attacks/s";
        value=String(+(1/(r.power==="summoner" ? .7 : r.interval)).toFixed(2));
      }
    }
    if(stat.label==="Pushback"){label=compact?"Tiles":"Pushback";if(!compact)value+=" tiles";}
    if(stat.label==="Duration"&&r.power==="control")label=r.special.includes("freeze")?"Freeze":"Control";
    cell.append(plannerIcon(stat.label),node("span","metricLabel",label),node("b","metricNumber",value));
    cell.title=label+" "+value+(stat.explanation&&stat.label!=="Interval"?" · "+stat.explanation:"");
    row.append(cell);
  }
  return row;
}
function combatRole(r){
  if(r.sig)return "✦ Signature · "+r.powerLabel;
  if(r.artifact)return roles[r.artifact];
  if(r.power==="control")return r.special.includes("rewind")?"Pushes enemies back":r.special.includes("possess")?"Turns enemies into allies":"Freezes enemies";
  if(r.power==="curse")return "Amplifies damage";
  if(r.power==="boost")return r.special.includes("overcharge")?"3s boost every 10s":"Allied tower boost";
  return r.powerLabel;
}

export function showPlanDetail(id,{chosen,pins,icon,track}){
  const plan=plans.find(p=>p.r.id===id);
  if(!plan)return;
  const {pieces,depth,roots}=plan, r=towerForScrolls(plan.r,chosen), profile=towerProfile(r);
  const detail=document.getElementById("planDetail");
  const art=node("div","detailArt");
  art.append(icon(id));
  const body=node("div","detailBody");
  const line=node("div","detailRole");
  line.append(node("strong","",combatRole(r)+" · "+profile.tags[2]));
  const allowed=roots.every(root=>chosen.includes(root));
  const pin=node("button","planPin");
  pin.type="button";
  function syncPin(){
    pin.disabled=!allowed||(!pins.has(id)&&pins.size>=3);
    pin.textContent=!allowed?"Missing scrolls":pins.has(id)?"Untrack":pin.disabled?"3 tracked":"Track recipe";
    pin.setAttribute("aria-pressed",String(pins.has(id)));
  }
  pin.onclick=()=>{track(id);syncPin();};
  syncPin();
  line.append(pin);
  body.append(line,statRow(r,false),node("p","detailSummary",profile.description),
    node("span","detailCost",pieces+" base pieces · "+stages[depth-1]));
  detail.replaceChildren(art,body);
  detail.hidden=false;
}

const scrollRoles = {
  paper:"Piercing attacks", poison:"Damage over time",
  wax:"Stuns & curses", thread:"Linked damage",
  coal:"Fire & explosions", water:"Slows & freezes",
  sand:"Armor reduction", feather:"Rapid attacks", copper:"Arcs & circuits", gold:"Spirits & auras"
};

// Route secondary inputs between columns, crossing columns only in a row gap.
function connectIngredients(list,cells){
  const svg=tag=>document.createElementNS("http://www.w3.org/2000/svg",tag);
  const layer=svg("svg");
  layer.setAttribute("class","ingredientLinks");
  layer.setAttribute("aria-hidden","true");
  list.append(layer);
  const links=[];
  for(const [id,target] of cells){
    const recipe=bindings.get(id);
    recipe.ingredients.slice(1).forEach((from,index)=>{
      const source=cells.get(from);
      if(!source||source===target)return;
      const group=svg("g"),line=svg("path"),tip=svg("path"),dot=svg("circle");
      dot.setAttribute("r","2.5");
      group.setAttribute("class",index?"secondInput":"firstInput");
      group.append(line,tip,dot);
      layer.append(group);
      links.push({source,target,index,group,line,tip,dot});
    });
  }
  function draw(){
    const box=list.getBoundingClientRect();
    const bounds=new Map();
    for(const cell of cells.values()){
      const b=cell.getBoundingClientRect();
      const x=b.left-box.left+list.scrollLeft,y=b.top-box.top+list.scrollTop;
      bounds.set(cell,{x,y,right:x+b.width,height:b.height});
    }
    const head=list.firstElementChild;
    const gap=parseFloat(getComputedStyle(list).rowGap);
    const gutter=parseFloat(getComputedStyle(head).columnGap);
    layer.setAttribute("width",head.offsetWidth);
    layer.setAttribute("height",Math.max(0,...Array.from(bounds.values(),b=>b.y+b.height)));
    for(const {source,target,index,line,tip,dot} of links){
      const a=bounds.get(source),b=bounds.get(target);
      const start=a.y+a.height*(index?.73:.27),end=b.y+b.height*(index?.76:.24);
      const lane=gutter*(index?.65:.35);
      const x=a.right+lane,turn=b.x-gutter+lane;
      const y=b.y-gap*(index?.68:.32);
      const bridge=Math.abs(x-turn)<1?"":" V"+y+" H"+turn;
      line.setAttribute("d","M"+a.right+" "+start+" H"+x+bridge+" V"+end+" H"+b.x);
      dot.setAttribute("cx",a.right);dot.setAttribute("cy",start);
      tip.setAttribute("d","M"+b.x+" "+end+" l-7 -4 v8 Z");
    }
  }
  function highlight(active){
    layer.classList.toggle("tracing",!!active);
    for(const {source,target,group} of links){
      const lit=source===active||target===active;
      group.classList.toggle("lit",lit);
      if(lit)layer.append(group);
    }
  }
  for(const cell of cells.values()){
    cell.onpointerenter=()=>highlight(cell);
    cell.addEventListener("focusin",()=>highlight(cell));
    cell.onpointerleave=()=>highlight(null);
    cell.addEventListener("focusout",()=>highlight(null));
  }
  const observer=new ResizeObserver(draw);
  observer.observe(list);
  for(const row of list.querySelectorAll(".bindChain,.chainHead"))observer.observe(row);
  return ()=>observer.disconnect();
}

export function mountPlanner({chosen,pins,icon,path,showAtlas}) {
  const $ = id=>document.getElementById(id);
  const name = id=>elementInfo(id).name.replace(/ I$/,"");
  const tabs = ["Available","Not available","All"];
  let disconnect;
  let tab=0, incoming=null, outgoing=null;
  const fits = (p,list)=>p.roots.every(id=>list.includes(id));
  const buttons=SCROLL_ROOTS.map(id=>{
    const b=node("button","seal");
    const label=node("span","sealLabel",name(id));
    label.append(node("small","sealRole",scrollRoles[id]));
    b.append(icon(id),label,node("b",""));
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
  function card(p,status,roots) {
    const {r,pieces}=p;
    const b=node("button","planCard"+(r.rarity==="Super rare"?" rare":""));
    if(r.sig)b.classList.add("signatureCard");
    b.dataset.status=status;
    const art=node("span","planArt");
    art.dataset.id=r.id;
    art.append(icon(r.id));
    const info=node("span","planInfo");
    info.append(node("strong","",r.name),node("small","",(r.sig?r.powerLabel:combatRole(r))+(r.commands?" · "+r.commands.at(-1).label:"")));
    if(rarityIcon[r.rarity]){
      const badge=node("span","planRarity",rarityIcon[r.rarity]+" "+r.rarity);
      badge.dataset.rank=rarityRank[r.rarity];
      info.classList.add("withRarity");
      info.append(badge);
    }
    const parts=node("span","planParts");
    for(const id of r.ingredients) {
      const part=icon(id);
      part.title=elementInfo(id).name;
      if(recipeRoots(id).some(root=>!chosen.includes(root))) part.classList.add("absent");
      part.append(node("i","",elementInfo(id).grade||elementInfo(id).stage));
      parts.append(part);
    }
    const footer=node("span","planFoot");
    const missing=p.roots.filter(id=>!chosen.includes(id));
    const label=status||(missing.length?"Needs "+missing.map(name).join(", "):pins.has(r.id)?"Tracked":"");
    footer.append(parts,node("span","pieceCost",pieces+" pcs"));
    if(label)footer.append(node("span","flag",label));
    b.append(info,art,statRow(towerForScrolls(r,roots),true),footer);
    b.onclick=()=>path(r.id,true);
    return b;
  }
  function paint(){
    disconnect?.();
    const cells=new Map();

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
    const list=node("div","planList chainList");
    const head=node("div","chainHead");
    stages.forEach((title,i)=>head.append(node("h2","",title+" · "+shown.filter(p=>p.tier===i).length)));
    list.append(head);
    // Plans arrive rarest first. Keep that priority for whole families.
    const familiesByRoot=new Map();
    for(const plan of shown){
      let root=plan.r;
      while(bindings.has(root.a)&&!bindings.get(root.a).refinement)root=bindings.get(root.a);
      if(!familiesByRoot.has(root.id))familiesByRoot.set(root.id,[]);
      familiesByRoot.get(root.id).push(plan);
    }
    function chain(line,branch=false,rails=[]){
      if(!line.length)return;
      const row=node("div",branch?"bindChain branch":"bindChain");
      const first=line[0];
      // Each row draws its own section so the rail follows variable card heights.
      for(const {parent,turn,continues} of rails){
        const rail=node("span","branchRail");
        rail.style.gridColumn=String(parent.depth);
        rail.dataset.parent=parent.r.id;
        rail.dataset.turn=String(turn);
        rail.dataset.continues=String(continues);
        rail.setAttribute("aria-hidden","true");
        row.append(rail);
      }
      if(first.tier>0&&!rails.some(rail=>rail.turn)){
        const parent=bindings.get(first.r.a);
        const origin=node("span","chainOrigin",parent.name);
        origin.style.gridColumn=String(first.tier);
        row.append(origin);
      }
      for(const plan of line){
        const cell=node("div","chainStep");
        cell.style.gridColumn=String(plan.tier+1);
        if(plan.tier)cell.classList.add("fromParent");
        const status=outgoing?(current.has(plan.r.id)?"− Lose":"+ Gain"):"";
        cell.append(card(plan,status,status==="− Lose"?chosen:preview));
        cells.set(plan.r.id,cell);
        const partners=plan.r.ingredients.slice(1).map(elementInfo).filter(part=>part.crafted);
        if(partners.length){
          const names=node("div","partnerNames");
          for(const part of partners){
            const jump=node("button","partnerJump","↖ "+part.name);
            jump.type="button";
            jump.onclick=()=>{
              const source=cells.get(part.id);
              if(!source){path(part.id,true);return;}
              source.firstElementChild.focus({preventScroll:true});
              source.scrollIntoView({block:"center",inline:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
            };
            names.append(jump);
          }
          cell.append(names);
        }
        row.append(cell);
      }
      if(branch){
        const note=node("div","branchNote");
        // At Bind IV the ability occupies the two free columns left of the fork.
        note.style.gridColumn=first.tier===3?"1 / 3":(first.tier+2)+" / -1";
        note.style.gridRow="1";
        note.append(node("strong","","Signature ability"),node("span","",first.r.sig.text));
        if(first.tier===3&&rails.some(rail=>rail.parent.depth<3)){
          row.children[row.children.length-1].append(note);
        }else row.append(note);
      }
      list.append(row);
    }
    for(const family of familiesByRoot.values()){
      const main=family.filter(p=>!p.r.sig).sort((a,b)=>a.tier-b.tier);
      chain(main);
      // Deepest forks first, keeping the earlier columns open for longer rails.
      const branches=family.filter(p=>p.r.sig).sort((a,b)=>b.tier-a.tier);
      branches.forEach((plan,index)=>{
        const later=branches.slice(index+1);
        const rails=main.map(parent=>({
          parent,turn:plan.r.a===parent.r.id,
          continues:later.some(next=>next.r.a===parent.r.id)
        })).filter(rail=>rail.turn||rail.continues);
        chain([plan],true,rails);
      });
    }
    if(!shown.length)list.append(node("p","",outgoing?"No changes":tab===1?"All towers available":"No matching towers"));
    if(tab===0 && !shown.length && !incoming && chosen.length<SCROLL_COUNT){
      const prompt=node("section","pickPrompt");
      const progress=node("div","pickProgress");
      progress.setAttribute("aria-hidden","true");
      for(let i=0;i<SCROLL_COUNT;i++) progress.append(node("i",i<chosen.length?"filled":""));
      prompt.append(progress,node("h2","","Select "+SCROLL_COUNT+" scrolls for this match"),
        node("p","","Tap scrolls on the left to see which towers you can build."));
      $("planStages").replaceChildren(prompt);
    }else{
      $("planStages").replaceChildren(list);
      if(cells.size&&typeof ResizeObserver!=="undefined")disconnect=connectIngredients(list,cells);
    }

    const atlas=atlasFor(preview,plans);
    showAtlas(atlas,preview,!!outgoing);
    $("planNote").hidden=!!atlas;
    const families=after.filter(p=>p.r.stage===1);
    const damage=p=>p.r.damage>0;
    const control=p=>["trap","curse","control"].includes(p.r.power)||skills(p.r).some(s=>["slow","stun","freeze"].includes(s));
    const counts=[damage,control,p=>p.r.power==="boost"].map(test=>families.filter(test).length);
    $("coverage").replaceChildren(...counts.map((count,i)=>node("span","",["Damage","Control","Support"][i]+" · "+count)));
    $("planNote").textContent=preview.length<SCROLL_COUNT?"Select "+(SCROLL_COUNT-preview.length)+" more":!after.some(p=>!p.tier&&damage(p))?"Low early damage":!after.some(p=>p.tier>=2)?"No Bind III upgrades":families.length+" families";
  }
  let lastPins=[...pins].join();
  const clear=()=>{
    $("planDetail").hidden=true;
    if(lastPins===[...pins].join())return;
    lastPins=[...pins].join();
    const lists=() => [...$("planStages").querySelectorAll(".planList")];
    const positions=lists().map(el=>[el.scrollLeft,el.scrollTop]);
    paint();
    lists().forEach((el,i)=>el.scrollTo(...(positions[i]??[0,0])));
  };
  $("recipePathDialog").addEventListener("close",clear);
  paint();
  return ()=>{
    disconnect?.();
    $("recipePathDialog").removeEventListener("close",clear);
  };
}
