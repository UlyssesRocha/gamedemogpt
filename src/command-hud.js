import {roster,MODE_COOLDOWN} from "./commands.js?v=skills2";

const effects={
 Normal:"Use the tower’s base effects only.",
 First:"Prioritise the enemy furthest along the path.",
 Strongest:"Target the most remaining HP.",
 Weakest:"Target the least remaining HP.",
 Boss:"Prioritise bosses in range.",Air:"Prioritise flying enemies.",
 Cluster:"Aim at the densest group within 1.5 tiles.",
 Haste:"All towers fire 5% faster.",Delay:"Slow susceptible enemies by 6%.",
 Pierce:"Line shots hit only the lead enemy for +65% damage.",
 Burst:"−14% per hit. Splash 40% to one foe within 1.25 tiles.",
 Acid:"Erode armour. Foes take +12% damage for 2s.",
 Numbing:"Slow susceptible enemies on hit.",
 Arc:"−14% per hit. Arc 40% to one foe within 2.5 tiles.",
 Surge:"Chains hit one foe for +50%. Other hits gain 12%.",
 Reach:"All towers gain 7% range.",Tempo:"All towers fire 5% faster.",
 Repel:"Push back 0.45 tiles per foe every 2s.",
 Gather:"Pull leaders back toward nearby foes every 2s.",
 Heavy:"+25% damage, −25% blast radius.",Wide:"+35% blast radius, −20% damage."
};
const paths={
 Normal:"M12 2 21 6v6q0 6-9 10-9-4-9-10V6Z M8 12l3 3 5-6",
 Acid:"M9 3h6M10 3v6L3 20h18L14 9V3M7 14h10M11 17h1",
 Numbing:"M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3",
 First:"M4 5l7 7-7 7M12 5l7 7-7 7",Strongest:"M5 12l7-8 7 8M5 20l7-8 7 8",Weakest:"M5 4l7 8 7-8M5 12l7 8 7-8",
 Boss:"M3 6l5 5 4-8 4 8 5-5-2 12H5ZM6 21h12",Air:"M2 5q12 1 10 15L5 14h4L3 9h5ZM22 5Q12 6 12 20l7-6h-4l6-5h-5Z",
 Cluster:"M12 2l4 5-4 5-4-5ZM6 12l4 5-4 5-4-5ZM18 12l4 5-4 5-4-5Z",
 Delay:"M5 3h14L5 21h14ZM8 17h8",Haste:"M2 8h7M2 12h5M2 16h7M11 5l9 7-9 7",
 Pierce:"M3 21 20 4M11 5l10-2-2 10M4 14l6 6",Burst:"M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z",
 Arc:"M14 2 4 14h7l-1 8 10-13h-7Z",Surge:"M2 12h5l3-9 4 18 3-9h5",
 Reach:"M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M8 12h8M12 8v8",
 Tempo:"M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 6v6l5 2",
 Repel:"M19 5l-7 7 7 7M11 5l-7 7 7 7",Gather:"M2 6l6 6-6 6M22 6l-6 6 6 6M12 4v16",
 Heavy:"M8 8a4 4 0 1 1 8 0ZM6 8h12l3 12H3Z",Wide:"M2 12h20M7 6l-5 6 5 6M17 6l5 6-5 6"
};
function glyph(label){
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");
 const path=document.createElementNS(svg.namespaceURI,"path");
 path.setAttribute("d",paths[label]??paths.Burst);svg.append(path);return svg;
}
function remaining(g,key){return Math.max(0,Math.ceil((g.modeReady?.[key]??0)-(g.modeTime??0)));}
function explain(key,label){
 if(key==="thread"&&label!=="Normal")return "Link the three "+(label==="First"?"furthest ahead":"with most HP")+" to share damage every 2s.";
 return effects[label];
}

export function commandHud(current,issue,icon,toast){
 const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const hud=node("section"),bar=node("div"),panel=node("div"),dock=document.querySelector(".action-dock");
 hud.id="orders";hud.setAttribute("aria-label","Tower commands");
 hud.append(panel,bar);document.getElementById("app").append(hud);
 let last=null,stamp="",selected=null,aim=null;
 function reset(){selected=aim=null;panel.replaceChildren();panel.hidden=true;}
 function position(){hud.style.bottom=Math.max(5,innerHeight-dock.getBoundingClientRect().top+5)+"px";}
 new ResizeObserver(position).observe(dock);
 window.addEventListener("resize",position);
 function cast(c,point){
  const error=issue(current(),c.key,point);
  if(error){toast(error);return;}
  reset();refresh();toast(c.label+(point.mode?" · "+point.mode:" activated"));
 }
 function open(c){
  const close=selected===c.key;reset();if(close)return;
  selected=c.key;panel.hidden=false;
  panel.style.maxHeight=Math.max(90,bar.getBoundingClientRect().top-14)+"px";
  const title=node("strong",c.label+(c.cd?" · "+c.cd+"s":""));
  const help=node("span",c.hint),buttons=node("div");
  panel.className=c.modes?"skillChoices":"";
  panel.append(title,help,buttons);
  if(c.modes){
   help.className="skillTimer";buttons.className="skillGrid";
   const closeButton=node("button","×");closeButton.className="skillClose";
   closeButton.setAttribute("aria-label","Close");closeButton.onclick=reset;panel.append(closeButton);
  }
  for(const label of c.modes??[c.aim?"Choose "+c.aim:"Activate"]){
   const b=node("button",label);buttons.append(b);
   if(c.modes){
    const active=(current().orders?.[c.key]??c.modes[0])===label;
    b.setAttribute("aria-pressed",String(active));
    b.replaceChildren(glyph(label),node("b",label+(active?" ✓":"")),node("small",explain(c.key,label)));
   }else b.prepend(glyph(c.aim==="enemy"?"Reach":c.aim==="tile"?"Cluster":"Burst"));
   b.onclick=()=>{
    if(!c.aim)return cast(c,c.modes?{mode:label}:{});
    aim=c;help.textContent="Tap a "+(c.aim==="tower"?"damage tower":c.aim==="enemy"?"visible enemy":"tile")+" on the battlefield.";
    panel.replaceChildren(help,cancel);
   };
  }
  const cancel=node("button","Cancel");cancel.onclick=reset;if(c.modes)refresh();else buttons.append(cancel);
 }
 function refresh(){
  const g=current();
  if(g.phase!=="combat"){hud.hidden=true;stamp="";reset();return;}
  const list=roster(g),key=[...list.values()].map(c=>c.key+c.t.id).join("/");
  hud.hidden=!list.size;
  if(last!==g||stamp!==key){
   reset();last=g;stamp=key;bar.replaceChildren();position();
   for(const c of list.values()){
    const b=node("button"),copy=node("span");
    b.title=c.hint;b.onclick=()=>open(c);b.dataset.key=c.key;
    copy.append(node("b",c.label),node("small"));
    b.append(icon(c.t.type),copy);bar.append(b);
   }
  }
  for(const b of bar.children){
   const c=list.get(b.dataset.key),seconds=Math.ceil((g.readyAt?.[c.key]??0)-g.time);
   const state=c.key==="phoenix5"&&g.rebirth;
   if(c.modes){
    const left=remaining(g,c.key);
    b.lastChild.lastChild.textContent=(g.orders?.[c.key]??c.modes[0])+(left?" · "+left+"s":" ▾");
    b.setAttribute("aria-expanded",String(selected===c.key));
    if(selected===c.key){
     panel.querySelector(".skillTimer").textContent=left?"Switch again in "+left+"s":"Switching locks this skill for "+MODE_COOLDOWN+"s";
     for(const option of panel.querySelectorAll(".skillGrid button"))option.disabled=left>0||option.getAttribute("aria-pressed")==="true";
    }
    continue;
   }
   b.disabled=!!state||seconds>0;
   b.setAttribute("aria-expanded",String(selected===c.key));
   b.lastChild.lastChild.textContent=state||(seconds>0?seconds+"s":c.modes?(g.orders?.[c.key]??c.modes[0])+" ▾":"Ready");
  }
 }
 reset();hud.hidden=true;
 return {refresh,reset,pace:()=>aim ? .35 : 1,tap(x,z,mobId){
  if(!aim){reset();return false;}
  const e=current().enemies.find(v=>v.id===mobId);
  if(e&&aim.aim==="tile"){x=Math.round(e.x);z=Math.round(e.z);}
  cast(aim,{x,z,mobId});return true;
 }};
}
