// Shared original vector glyphs. Shape identifies the stat independently of colour.
const entry=(label,color,art)=>Object.freeze({label,color,art});
export const STAT_ICONS=Object.freeze({
  attack:entry("Attack damage","#dfb783",'<path d="M20 3 19 9 9 19 5 15 15 5Z" fill="currentColor" fill-opacity=".32"/><path d="m20 3-1 6L9 19m11-16-5 2L5 15m10-9-8 9M3 13l8 8M7 17l-4 4"/>'),
  defense:entry("Defence","#8ebbd4",'<path d="M12 3 20 6v6c0 4-4 7-8 9-4-2-8-5-8-9V6Z" fill="currentColor" fill-opacity=".18"/><path d="M12 6v11m-4-6 4-4 4 4"/>'),
  armor:entry("Armour","#b4bccb",'<path d="m8 3 4 3 4-3 5 4-3 5-1 9H7l-1-9-3-5Z" fill="currentColor" fill-opacity=".22"/><path d="M8 3v6l4 3 4-3V3M8 15h8m-7 3h6"/>'),
  hp:entry("Health","#8dd6a3",'<path d="M12 20C9 17 3 13 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 5-6 9-9 12Z" fill="currentColor" fill-opacity=".42"/><path d="M5 12h4l2-4 2 7 2-3h4"/>'),
  speed:entry("Movement speed","#80cbdc",'<path d="M4 20c3-4 3-8 2-13 5 1 7 5 8 7l6-9c2 6-1 11-7 14l-3 1Z" fill="currentColor" fill-opacity=".22"/><path d="m5 17 7-4m-6 7 7-4M15 13l5-8"/>'),
  attackSpeed:entry("Attack interval","#e4c981",'<path d="M7 3h10M7 21h10M8 3v4c0 2 4 4 4 5s-4 3-4 5v4m8-18v4c0 2-4 4-4 5s4 3 4 5v4"/><path d="m9 19 3-4 3 4Z" fill="currentColor"/>'),
  range:entry("Attack range","#d5c9a5",'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>'),
  dps:entry("Damage per second","#f0a873",'<path d="m13 2-9 12h7l-1 8 10-13h-7Z" fill="currentColor" fill-opacity=".35"/>'),
  resistance:entry("Resistance","#c4a4e8",'<path d="m12 3 8 4-2 10-6 4-6-4L4 7Z" fill="currentColor" fill-opacity=".16"/><path d="m12 7 4 5-4 5-4-5Zm-8 0 4 5m12-5-4 5"/>'),
  purity:entry("Source Scroll purity","#eee1ba",'<path d="M5 3h10l4 4v14H5Zm10 0v5h4" fill="currentColor" fill-opacity=".15"/><path d="m12 8 1.5 3.5L17 13l-3.5 1.5L12 18l-1.5-3.5L7 13l3.5-1.5Z" fill="currentColor" fill-opacity=".65"/>'),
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
  return [["attack",t.damage,"","Damage per hit"],["range",t.range,"","Range (tiles)"],
    ["attackSpeed",t.interval.toFixed(2),"s","Attack interval"],
    ["dps",Number((t.damage/t.interval).toFixed(1)),"","Base direct damage per second"]];
}
