// Shared original vector glyphs. Shape identifies the stat independently of colour.
const entry=(label,color,art)=>Object.freeze({label,color,art});
export const STAT_ICONS=Object.freeze({
  climb:entry("Climber","#ff9875",'<path d="M3 21v-7h7V7h7V3m-4 18v-5l7-7m-6 0h6v6"/>'),
  guard:entry("Wax seal","#ffcb66",'<path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z"/><circle cx="12" cy="11" r="4"/>'),
  dash:entry("Dash","#87f8ff",'<path d="m8 4 8 8-8 8m6-16 8 8-8 8M2 9h5m-6 6h6"/>'),
  heal:entry("Rebloom","#96ef8a",'<path d="M12 22V9m-4 5h8M12 9Q4 5 12 2q8 3 0 7ZM12 19Q1 19 2 8q8 0 10 11 2-11 10-11 1 11-10 11Z"/>'),
  adaptive:entry("Reflection","#b6baff",'<path d="M12 2 3 12l9 10 9-10ZM12 2v20M7 12l3-4m4 8 3-4"/>'),
  disrupt:entry("Ink haze","#da9bff",'<path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M5 16h8a3 3 0 1 1-3 3"/>'),
  sky:entry("Skyborne","#8bd9ff",'<path d="M3 20Q4 5 21 3L16 10 9 12 16 12 10 17Z"/>'),
  phase:entry("Phasewalker","#cea0ff",'<path d="M9 2v6m6-6v6M9 16v6m6-6v6M2 12h20l-5-5m5 5-5 5"/>'),
  leap:entry("Jumper","#a9de64",'<path d="M2 16Q12 -6 22 16l-5-2m5 2-1-6M9 21v-6h6v6Z"/>'),
  tunnel:entry("Burrower","#bdd9ff",'<path d="M2 6h5l2 5h6l2-5h5M3 12q9 17 18 0" />'),
  fracture:entry("Splitter","#db96ff",'<path d="M12 22V3m-4 4 4-4 4 4M12 18 3 9v5M3 9h5m4 9 9-9v5m0-5h-5"/>'),
  boost:entry("Received boosts","#83d8ad",'<path d="M5 15l7-7 7 7M5 9l7-7 7 7M8 21h8" stroke-width="2"/>'),
  attack:entry("Attack damage","#dfb783",'<path d="M20 3 19 9 9 19 5 15 15 5Z" fill="currentColor" fill-opacity=".32"/><path d="m20 3-1 6L9 19m11-16-5 2L5 15m10-9-8 9M3 13l8 8M7 17l-4 4"/>'),
  defense:entry("Defence","#8ebbd4",'<path d="M12 3 20 6v6c0 4-4 7-8 9-4-2-8-5-8-9V6Z" fill="currentColor" fill-opacity=".18"/><path d="M12 6v11m-4-6 4-4 4 4"/>'),
  armor:entry("Armour","#b4bccb",'<path d="m8 3 4 3 4-3 5 4-3 5-1 9H7l-1-9-3-5Z" fill="currentColor" fill-opacity=".22"/><path d="M8 3v6l4 3 4-3V3M8 15h8m-7 3h6"/>'),
  hp:entry("Health","#8dd6a3",'<path d="M12 20C9 17 3 13 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 5-6 9-9 12Z" fill="currentColor" fill-opacity=".42"/><path d="M5 12h4l2-4 2 7 2-3h4"/>'),
  speed:entry("Movement speed","#80cbdc",'<path d="M4 20c3-4 3-8 2-13 5 1 7 5 8 7l6-9c2 6-1 11-7 14l-3 1Z" fill="currentColor" fill-opacity=".22"/><path d="m5 17 7-4m-6 7 7-4M15 13l5-8"/>'),
  attackSpeed:entry("Attack interval","#e4c981",'<path d="M7 3h10M7 21h10M8 3v4c0 2 4 4 4 5s-4 3-4 5v4m8-18v4c0 2-4 4-4 5s4 3 4 5v4"/><path d="m9 19 3-4 3 4Z" fill="currentColor"/>'),
  range:entry("Attack range","#d5c9a5",'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>'),
  dps:entry("Damage per second","#f0a873",'<path d="m13 2-9 12h7l-1 8 10-13h-7Z" fill="currentColor" fill-opacity=".35"/>'),
  resistance:entry("Resistance","#c4a4e8",'<path d="m12 3 8 4-2 10-6 4-6-4L4 7Z" fill="currentColor" fill-opacity=".16"/><path d="m12 7 4 5-4 5-4-5Zm-8 0 4 5m12-5-4 5"/>'),
  purity:entry("Scroll Integrity","#eee1ba",'<path d="M5 3h10l4 4v14H5Zm10 0v5h4" fill="currentColor" fill-opacity=".15"/><path d="m12 8 1.5 3.5L17 13l-3.5 1.5L12 18l-1.5-3.5L7 13l3.5-1.5Z" fill="currentColor" fill-opacity=".65"/>'),
  corruption:entry("Corruption","#d396d4",'<path d="M12 2c3 5 7 9 7 13a7 7 0 0 1-14 0c0-4 4-8 7-13Z" fill="currentColor" fill-opacity=".32"/><path d="M8 15c0 2 1 3 3 4m8-15 2 2M3 7l2 1"/>'),
  route:entry("Route progress","#d6b77c",'<circle cx="5" cy="19" r="2" fill="currentColor"/><path d="M5 17v-4h13V6h-5" stroke-dasharray="2 2"/><path d="m13 2 5 4-5 4Z" fill="currentColor"/>'),
  slow:entry("Slow","#83a9de",'<path d="M5 20h14M7 3h10m-9 0v5l4 4-4 4v4m8-17v5l-4 4 4 4v4"/><path d="m3 10 3 3 3-3m6 0 3 3 3-3"/>'),
  freeze:entry("Freeze","#92e5fa",'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m13 9-4 1 1 4M4 14l4 1-1 4m13-9-4-1 1-4"/>'),
  stun:entry("Stun","#ffd067",'<path d="m12 2 2 6 6-3-3 6 5 3-7 1-1 7-4-6-6 4 3-7-5-3 7-1Z" fill="currentColor" fill-opacity=".28"/>'),
  burn:entry("Burn","#f28e40",'<path d="M13 2c2 5 0 7 4 9l1-4c4 5 4 10 0 13-4 3-11 2-13-3-2-4 1-8 3-10 0 4 2 4 3 2Z" fill="currentColor" fill-opacity=".32"/><path d="M12 13c-4 4-2 7 1 7 3 0 4-4-1-7Z" fill="currentColor"/>'),
  corrosion:entry("Corrosion","#b090e0",'<path d="M8 3h8m-6 0v6l-6 9c-1 2 0 3 2 3h12c2 0 3-1 2-3l-6-9V3M7 15h10" fill="currentColor" fill-opacity=".12"/><circle cx="10" cy="18" r="1" fill="currentColor"/><circle cx="15" cy="17" r="1" fill="currentColor"/>'),
  chain:entry("Chain attack","#e6ce88",'<path d="m10 7 3-3a4.5 4.5 0 0 1 7 6l-4 4m-2 3-3 3a4.5 4.5 0 0 1-7-6l4-4M8 16l8-8"/>')
});
export function statIconSvg(id){
  const icon=Object.hasOwn(STAT_ICONS,id)?STAT_ICONS[id]:null;
  if(!icon)return "";
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+icon.art+'</svg>';
}
export function statIcon(id){
  const spec=Object.hasOwn(STAT_ICONS,id)?STAT_ICONS[id]:null;
  if(!spec)throw new Error("Unknown stat icon: "+id);
  const el=document.createElement("span");
  el.className="stat-icon";el.dataset.stat=id;el.style.setProperty("--stat-color",spec.color);
  el.setAttribute("aria-hidden","true");el.innerHTML=statIconSvg(id);return el;
}
export function statValue(id,value,unit="",description=STAT_ICONS[id]?.label){
  const el=document.createElement("span"),text=document.createElement("span");
  el.className="stat-value";el.title=description+": "+value+(unit?" "+unit:"");
  el.setAttribute("aria-label",el.title);
  text.className="stat-number";text.textContent=value+(unit?" "+unit:"");
  el.append(statIcon(id),text);return el;
}
// Nominal direct DPS excludes damage from statuses and secondary chain hits.
export function towerStatValues(t){
  if(t.power==="boost")return [["attack",Math.round((t.utility??0)*100),"%","Global amplification"]];
  if(t.power==="curse")return [["range",t.range,"","Influence radius (tiles)"],["attack",Math.round((t.utility??0)*100),"%","Vulnerability"]];
  if(t.power==="vision")return [["range",t.detection,"","Detection radius (tiles)"]];
  if(t.power==="control"&&!t.damage)return [["range",t.range,"","Control range (tiles)"],["attackSpeed",t.interval.toFixed(2),"s","Ability interval"]];
  return [["attack",t.damage,"","Damage per hit"],["range",t.range,"","Range (tiles)"],
    ["attackSpeed",t.interval.toFixed(2),"s","Attack interval"],
    ["dps",Number((t.damage/t.interval).toFixed(1)),"","Base direct damage per second"]];
}

// Shared compact icon buttons. One non-modal, tap-dismissable explanation
// floats above the HUD without changing its layout or stopping combat.
const DESCRIPTIONS=Object.freeze({
  attack:"Direct damage dealt by a single hit.",
  range:"Maximum attack distance, measured in tiles.",
  attackSpeed:"Seconds between attacks; a lower number means faster attacks.",
  dps:"Nominal direct damage per second, excluding status effects and secondary hits.",
  hp:"Current and maximum hit points.",
  speed:"Current movement speed in tiles per second. The base speed is the full, unmodified speed.",
  route:"Percentage of the route already travelled.",
  corruption:"Scroll Integrity lost when this creature reaches the Ancient Scrolls.",
  slow:"Reduces movement speed while active.",
  freeze:"Prevents movement while active.",
  stun:"Prevents movement while active.",
  burn:"Deals damage over time while active.",
  corrosion:"Deals damage over time while active.",
  chain:"Hits a second eligible target for 58% of the primary hit's damage.",
  resistance:"Protection against movement-control effects.",
  emergence:"Accelerates from 30% to full movement speed over 3 seconds."
});
let activeInfo=null,infoPanel=null;
function ensureInfoPanel(){
  if(infoPanel)return infoPanel;
  infoPanel=document.createElement("div");infoPanel.className="stat-info-popover";
  infoPanel.id="statInfoPopover";infoPanel.hidden=true;infoPanel.setAttribute("role","status");
  document.body.append(infoPanel);
  document.addEventListener("pointerdown",e=>{
    if(activeInfo&&!activeInfo.button.contains(e.target)&&!infoPanel.contains(e.target))closeStatInfo();
  },true);
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&activeInfo){e.preventDefault();e.stopImmediatePropagation();closeStatInfo();}
  },true);
  window.addEventListener("resize",closeStatInfo);
  return infoPanel;
}
export function closeStatInfo(){
  if(activeInfo)activeInfo.button.setAttribute("aria-expanded","false");
  activeInfo=null;if(infoPanel)infoPanel.hidden=true;
}
function placeInfo(){
  const panel=infoPanel,anchor=activeInfo?.button;
  if(!anchor?.isConnected){closeStatInfo();return;}
  const r=anchor.getBoundingClientRect(),gap=8;
  panel.style.left="0px";panel.style.top="0px";
  const p=panel.getBoundingClientRect();
  const left=Math.max(gap,Math.min(window.innerWidth-p.width-gap,r.left+r.width/2-p.width/2));
  const top=r.top-p.height-gap>=gap?r.top-p.height-gap:Math.min(window.innerHeight-p.height-gap,r.bottom+gap);
  panel.style.left=left+"px";panel.style.top=Math.max(gap,top)+"px";
}
export function statControl(id,{label=STAT_ICONS[id]?.label,description=DESCRIPTIONS[id]??label,value="",iconOnly=false,content=null,multiline=false}={}){
  const button=document.createElement("button");button.type="button";
  button.className="stat-control"+(iconOnly?" stat-control-icon":"");button.setAttribute("aria-expanded","false");
  button.setAttribute("aria-controls","statInfoPopover");
  button.append(content??statIcon(id));
  const text=document.createElement("span");text.className="stat-number";text.hidden=iconOnly;button.append(text);
  const info={button,label,description,value:"",extra:""};
  function update(next="",extra=""){
    info.value=String(next);info.extra=extra;
    text.textContent=info.value;text.hidden=iconOnly||!info.value;
    button.setAttribute("aria-label",label+(info.value?": "+info.value:""));
    if(activeInfo===info)paint();
  }
  function paint(){
    const panel=ensureInfoPanel(),title=document.createElement("strong"),body=document.createElement("span");
    title.textContent=label+(info.value?" · "+info.value:"");
    body.textContent=description+(description&&info.extra?" ":"")+info.extra;
    panel.classList.toggle("stat-info-multiline",multiline);
    panel.replaceChildren(title,body);panel.hidden=false;placeInfo();
  }
  button.addEventListener("click",e=>{
    e.stopPropagation();
    if(activeInfo===info){closeStatInfo();return;}
    closeStatInfo();activeInfo=info;button.setAttribute("aria-expanded","true");paint();
  });
  button.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")e.stopPropagation();});
  update(value);
  return {button,update};
}
export function statusDescription(id){
  return DESCRIPTIONS[id]??STAT_ICONS[id]?.label??"Combat effect";
}
