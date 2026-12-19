import {roster} from "./commands.js";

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
  const title=node("strong",c.label+(c.cd?" · "+c.cd+"s":""));
  const help=node("span",c.hint),buttons=node("div");
  panel.append(title,help,buttons);
  for(const label of c.modes??[c.aim?"Choose "+c.aim:"Activate"]){
   const b=node("button",label);buttons.append(b);
   b.setAttribute("aria-pressed",String(c.modes&&(current().orders?.[c.key]??c.modes[0])===label));
   b.onclick=()=>{
    if(!c.aim)return cast(c,c.modes?{mode:label}:{});
    aim=c;help.textContent="Tap a "+(c.aim==="tower"?"damage tower":c.aim==="enemy"?"visible enemy":"tile")+" on the battlefield.";
    panel.replaceChildren(help,cancel);
   };
  }
  const cancel=node("button","Cancel");cancel.onclick=reset;buttons.append(cancel);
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
