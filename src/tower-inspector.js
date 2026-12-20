// Inspector copy is derived from actual combat metadata, not the recipe name.
const title=s=>s?String(s).charAt(0).toUpperCase()+String(s).slice(1):"";
const round=n=>Number(Number(n||0).toFixed(2));
const pct=n=>Math.round(100*(n||0))+"%";
const roots=["paper","poison","wax","thread","coal","water","sand","feather","copper","gold"];
const lore={
 copper:"Copper carries the storm through the Atlas engravings.",
 gold:"Gold leaf remembers what the ink erased.",
paper:"Every fold remembers its purpose.",poison:"A little venom goes a long way.",wax:"What the seal commands, the ink obeys.",thread:"No stroke stands alone.",coal:"A quiet ember conceals a fierce heart.",water:"Even the smallest stream wears away stone.",sand:"Every grain carries the weight of time.",feather:"Light as a thought, sharp as a quill.",
"glass-prism":"A single ray, patiently divided.","steam-geyser":"Pressure turns the wheels of invention.","paper-lantern":"A patient light brands the encroaching ink.","phoenix-fold":"The flame learns to fly.","venom-tide":"A green tide gathers at the margins.","venom-quill":"Every poisoned stroke leaves its mark.","viper-web":"One thread trembles; the whole web answers.","cursed-seal":"An invitation the ink would do well to refuse.","sandstorm":"A thousand grains, one relentless current.","crane-fold":"A flock born from forgotten pages.","seal-press":"The final word is pressed into wax.","living-manuscript":"The page has plans of its own.","clay-sentinel":"A steadfast guardian of the written word.","wind-kite":"It reads the secrets carried by the breeze.","frost-quill":"Winter waits at the tip of its pen.","toxic-furnace":"A breath from the forbidden workshop.","ember-loom":"Fire travels along a woven path.","cinder-stamp":"The imprint outlasts the flame.","venom-script":"Some words are better left unread.","blight-loom":"Its tapestry is woven from decay.","venom-stamp":"One last impression.","river-script":"A flowing hand lends strength to its neighbours.","steam-folio":"The page exhales a focused current.","venom-font":"A dangerous spring beneath the parchment.","frost-seal":"An oath written in winter.","ash-kite":"A shadow rises before the falling ash.",
"solar-bombard":"The forge holds its breath before the thunder.","puppet-master":"Invisible strings decide who serves whom.","chronos-engine":"The hourglass refuses to accept the present.","patient-zero":"Every victim becomes another messenger.","stasis-sanctuary":"Within these walls, even motion falls silent.","tempest-engine":"The storm cannot be bound to a single page.","sealbolt-ballista":"A precise answer, delivered in parchment.","silk-sluice":"A thread guides the strength of a river.","incandescent-loom":"The longer it weaves, the hotter it burns.","suture-quill":"A stitch joins one wound to the next.","skipping-droplet":"A restless bead that never stays still.","steam-coil":"A spiral of pressure seeks its next outlet.","venom-ricochet":"The poison finds another way.","blot-garden":"Even the margin can grow something dreadful.","kiln-mortar":"A patient kiln shapes a violent answer.","signal-rocket":"A warning written across the sky.","tide-stamp":"Each impression sends a ripple outward.","spore-rocket":"A seed scattered by fire.","silt-snare":"A hidden fold waits for a careless step.","solar-codex":"Its brightest pages illuminate other hands.","overcharge-spindle":"A moment of brilliance, carefully wound.","fortune-seal":"Fate is another seal to be broken.","far-reaching-quill":"Its influence reaches beyond its own ink.","catalytic-reactor":"The smallest spark awakens a greater reaction.","enduring-script":"Its words lend strength to those around it.","mark-of-ruin":"The mark is a promise of what follows.","binding-testament":"A covenant that leaves the enemy exposed.","miasma-crucible":"The crucible exhales a living cloud.","tension-clock":"Every thread keeps time with its neighbours.","dune-harrier":"It watches the sky above the dunes."
};
const effects={burn:"Burn",corrosion:"Poison",slow:"Slow",freeze:"Freeze",stun:"Stun",erosion:"Erosion",link:"Linked damage",contagion:"Contagion"};
export function towerProfile(t){
 const power=t.power??"single",special=t.special??"",s=Math.max(1,t.stage??0),a=t.abilities??[],v=t.utility??0;
 let style="Precision",description="Attacks one enemy at a time.",detail="";
 const labels={single:"Single-target",multi:"Multi-target",splash:"Splash",piercing:"Piercing",chain:"Chain",beam:"Beam",area:"Area field",pulse:"Pulse",directional:"Directional",trap:"Trap",artillery:"Artillery",nuker:"Nuker",executioner:"Executioner",summoner:"Summoner","anti-air":"Anti-air",control:"Control",curse:"Curse",boost:"Boost",vision:"Vision"};
 switch(power){
 case "multi":style="Swarm defence";description="Attacks up to "+(t.targetLimit??2)+" enemies at once.";break;
 case "splash":style="Explosive";description="Hits one enemy and damages nearby enemies for 45% of the primary hit.";break;
 case "piercing":style="Line damage";description="Pierces up to three enemies in a straight line, with reduced damage after the first.";break;
 case "chain":style="Swarm defence";description="Jumps between up to "+Math.min(5,s+2)+" nearby enemies, losing 32% damage per jump.";break;
 case "beam":style="Sustained damage";description="Locks onto an enemy with a beam that grows stronger over time.";break;
 case "area":style="Persistent hazard";description="Continuously damages enemies within its surrounding field.";break;
 case "pulse":style="Radial attack";description="Periodically hits enemies around the tower with a radial pulse.";break;
 case "directional":style=t.design==="tempest-engine"?"Moving hazard":"Cone attack";description=t.design==="tempest-engine"?"Releases a travelling vortex that damages enemies in its path.":"Strikes enemies in a forward cone; choose its direction during building.";break;
 case "trap":style="Path hazard";description="Arms a nearby tile and strikes enemies when they enter its trigger area.";break;
 case "artillery":style=t.fixed?"Fixed bombardment":"Delayed impact";description=t.fixed?"Bombards a chosen location every "+round(t.interval)+"s, even when empty.":"Launches delayed explosive attacks at enemies in range.";break;
 case "nuker":style="Heavy burst";description=special.includes("accumulate")?"Accumulates energy from nearby enemies before releasing a powerful blast.":"Unleashes a powerful area strike after a long recharge.";break;
 case "executioner":style="Finisher";description="Finishes non-boss enemies below "+pct(Math.min(.12,.03+s*.02))+" health after a hit.";break;
 case "summoner":style="Autonomous";description="Creates up to "+Math.min(4,s)+" independent creatures that pursue nearby enemies.";break;
 case "anti-air":style="Interception";description="Specialises in flying enemies; cannot attack ground creatures.";break;
 case "control":
  style=special.includes("possess")?"Mind control":special.includes("rewind")?"Time reversal":"Immobilisation";
  description=special.includes("possess")?"Makes up to "+Math.min(3,s)+" enemies attack one another for "+round(1.7+s*.7)+"s. Bosses are slowed instead.":special.includes("rewind")?"Pushes enemies back along their route by up to "+round(.65+s*.55)+" tiles.":special.includes("freeze")?"Freezes groups of enemies, briefly stopping their advance.":"Attacks and periodically stuns enemies.";
  break;
 case "boost":{
  const k=special.split(",")[0];style="Global support";
  description=k==="speed"?"Increases all allied offensive towers’ attack frequency by "+pct(v)+".":k==="range"?"Increases all allied offensive towers’ range by "+pct(v)+".":k==="critical"?"Grants all allied offensive towers "+pct(v)+" critical-hit chance.":k==="overcharge"?"Boosts all allied offensive damage by "+pct(v*1.6)+" for 3s every 10s.":"Increases all allied offensive towers’ damage by "+pct(v)+".";
  detail="No direct damage.";break;
 }
 case "curse":style="Enemy support debuff";description="Makes affected enemies take "+pct(v)+" more damage from attacks for 2.3s.";if(special.includes("link"))description+=" Links their damage.";if(special.includes("slow"))description+=" Also slows.";if(special.includes("contagion"))description+=" Spreads weaker curses nearby.";detail="No direct damage.";break;
 case "vision":style="Detection";description="Reveals hidden enemies within "+round(t.detection)+" tiles for other towers.";detail="No direct damage.";break;
 default:break;
 }
 const applied=["boost","vision"].includes(power)?[]:power==="curse"?special.includes("slow")?["slow"]:[]:power==="control"&&special.includes("possess")?[]:power==="control"&&special.includes("rewind")?[]:a.filter(k=>effects[k]&&k!=="contagion");
 const otherEffects=applied.filter(k=>k!==t.sig?.extra);
 if(otherEffects.length&&power!=="curse"&&!(power==="control"&&special.includes("freeze")))description+=" Applies "+otherEffects.map(k=>effects[k].toLowerCase()).join(", ")+ ".";
 const tags=[labels[power]??title(power),style,...(power==="boost"?["Map-wide"]:power==="vision"?["Hidden enemies"]:t.air&&t.ground!==false?["Ground + air"]:t.air?["Air only"]:["Ground"]),...applied.map(k=>effects[k])];
 const stats=[];
 const add=(label,value,icon,explanation)=>stats.push({label,value:String(value),icon,explanation});
 if(power==="boost"){
  const k=special.split(",")[0];add(k==="speed"?"Attack rate":k==="range"?"Range boost":k==="critical"?"Crit chance":k==="overcharge"?"Overcharge":"Damage boost","+"+pct(k==="overcharge"?v*1.6:v),"attack",description);add("Scope","Global","range","Affects eligible towers anywhere on your board. The strongest active boost of each type applies.");
 }else if(power==="curse"){add("Vulnerability","+"+pct(v),"attack",description);add("Range",round(t.range),"range","Maximum curse application distance in tiles.");add("Duration","2.3s","attackSpeed","Duration of the vulnerability effect.");}
 else if(power==="vision"){add("Detection",round(t.detection),"range","Detection radius in tiles.");}
 else if(power==="summoner"){add("Summons",Math.min(4,s),"attack",description);add("Range",round(t.range+1),"range","Summon pursuit radius around the tower, in tiles.");add("Spawn",round(t.interval)+"s","attackSpeed","Time between spawning attempts.");}
 else{
  if(t.damage>0&&!(power==="control"&&/possess|rewind|freeze/.test(special)))add(power==="beam"||power==="area"?"Damage / tick":"Damage",round(t.damage),"attack","Nominal damage before effects, falloff and amplification.");
  add(power==="area"||power==="pulse"?"Radius":"Range",round(power==="area"||power==="pulse"?Math.min(t.range,t.effectRadius):t.range),"range","Distance in tiles.");
  add("Interval",round(t.interval)+"s","attackSpeed","Seconds between attack or ability activations.");
  if(power==="artillery"||power==="nuker"||power==="splash"||power==="trap")add("Impact",round(t.effectRadius),"range","Impact or trigger radius in tiles.");
  if(power==="control"&&special.includes("possess"))add("Duration",round(1.7+s*.7)+"s","attackSpeed","Maximum possession duration.");
  if(power==="control"&&special.includes("rewind"))add("Rewind",round(.65+s*.55),"route","Maximum backward distance in tiles; bosses receive half.");
  if(power==="executioner")add("Execute",pct(Math.min(.12,.03+s*.02)),"attack","Health threshold for non-boss enemies.");
 }
 if(t.detection>0&&power!=="vision")add("Detection",round(t.detection),"range","Reveals hidden enemies in this radius.");
 const elements=[...new Set((t.damageRoots??[t.root]).filter(r=>roots.includes(r)))];
 if(t.brand)description+=" Targets take 12% more hit damage for 2s.";
 if(t.puppetArc)description+=" Puppet attacks arc to a second foe for 40% damage.";
 if(t.rule){
  description=t.rule+" "+description;
  if(["forge","well","relay"].includes(t.artifact)){
   const link=t.artifact==="relay",v=link?.32+.06*s:.14+.035*s;
   add(t.artifact==="forge"?"Local haste":"Local power","+"+pct(v),"attack",t.rule);
  }
 }
 if(t.sig)description=t.sig.text+" "+description;
 if(t.commands)description+=" Commands · "+t.commands.map(c=>c.label+" — "+c.hint).join(" ");
 const rank=t.sig?"Signature":t.stage?["","Construct","Advanced","Ascended","Legendary","Ultimate"][t.stage]??"Crafted":"Grade "+["","I","II","III","IV","V","VI"][t.grade??1];
 return {power:labels[power]??title(power),style,description,detail,tags:[...new Set(tags)],stats,elements,rank,lore:lore[t.design??t.root]??lore[t.root]??"An invention from the enchanted Atlas."};
}
// Keep selection independent of recipe-browser disclosure.
export function inspectorRecipeState(open,previousId,selectedId,phaseChanged=false){
 const changed=previousId!==selectedId;
 return {changed,open:changed||phaseChanged?false:open===true};
}

// Build a compact, live readout from the exact combat boost totals. No mutation of tower stats.
export function towerBoostView(t,boost,sources,effective){
 const power=t.power??"single",eligible=!["boost","curse","vision"].includes(power);
 const usesDamage=t.damage>0,usesRange=!t.fixed&&power!=="trap",usesCrit=usesDamage&&power!=="summoner";
 const applicable={power:usesDamage,speed:eligible,range:usesRange,critical:usesCrit};
 const stats=towerProfile(t).stats;
 const current=towerProfile({...t,damage:effective.damage,range:usesRange?effective.range:t.range,interval:effective.interval,effectRadius:["area","pulse"].includes(power)?t.effectRadius*(1+boost.range):t.effectRadius}).stats;
 const values=stats.map((base,i)=>({...base,base:base.value,value:current[i]?.label===base.label?current[i].value:base.value}));
 const labels={power:"Damage",speed:"Attack rate",range:"Attack range",critical:"Critical chance",overcharge:"Overcharge"};
 const totals=Object.entries(boost).filter(([key,v])=>v>0&&applicable[key]);
 const lines=totals.map(([key,v])=>labels[key]+" +"+pct(v));
 const changed=values.filter(x=>x.value!==x.base);
 const rows=changed.map(x=>x.label+": "+x.base+" → "+x.value);
 if(power==="summoner"&&usesDamage){
  const base=(t.budgetDps??t.damage/t.interval)*.8/Math.min(4,Math.max(1,t.stage??0))*.7;
  if(boost.power)rows.push("Summon hit: "+round(base)+" → "+round(base*(1+boost.power)));
  if(boost.speed)rows.push("Summon attack interval: 0.7s → "+round(.7/(1+boost.speed))+"s");
 }
 if(usesCrit&&boost.critical)rows.push("Critical hit: "+pct(boost.critical)+" chance · 1.65× damage");
 const sourceLines=sources.map(s=>{
  const status=!s.active?"inactive":!applicable[s.stat]?"not used":s.bonus<boost[s.stat]?"overridden":"strongest";
  return (s.name??"Booster")+" · "+labels[s.kind]+" +"+pct(s.bonus)+" ("+status+")"+(Number.isInteger(s.x)&&Number.isInteger(s.z)?" · "+(s.x+1)+","+(s.z+1):"");
 });
 const sections=[];
 if(!eligible)sections.push("This support tower does not receive friendly boosts.");
 else if(!sources.length)sections.push("No active support in reach.");
 else{
  sections.push(lines.length?"ACTIVE BONUSES\n"+lines.join("\n"):"No applicable active bonuses.");
  if(rows.length)sections.push("BASE → EFFECTIVE\n"+rows.join("\n"));
  sections.push("SOURCES\n"+sourceLines.join("\n"));
  sections.push("Strongest active bonus per stat applies; duplicates do not stack. Overcharge is active for 3s every 10s.");
  if(!usesRange&&boost.range)sections.push("Fixed aim and trap trigger range are unchanged.");
 }
 return {count:totals.length,values,text:sections.join("\n\n")};
}
