// One grade-I opening per new pair. The partner supplies the moving motif.
export const metals=[
 // name, metal, partner, attack, status, mechanic, player-facing rule
 ["Charge Vault","K","P","single","","charge","Banks up to three seconds of idle charge for a double opening shot."],
 ["Galvanic Bloom","K","V","chain","corrosion","plague","Poisoned kills in range arc to two neighbours."],
 ["Shock Seal","K","X","pulse","","spikes","Raises automatic spikes under the front ground enemy every four seconds."],
 ["Arc Pylon","K","T","single","","fence","Links across the path to a nearby tower. Crossing the wire deals damage and briefly stuns."],
 ["Induction Forge","K","C","single","burn","forge","Speeds up attackers within two tiles. Only the strongest speed boost applies."],
 ["Storm Basin","K","W","chain","slow","storm","Every four seconds, lightning jumps to three slowed enemies."],
 ["Lodestone","K","S","area","erosion","pull","Drags the front of a group back towards its neighbours."],
 ["Thunderwing","K","F","multi","","gust","Gusts push up to three enemies back. Extra damage to fliers."],
 ["Gilded Folio","G","P","single","","guard","Folds a guardian that holds a ground enemy and strikes it twice."],
 ["Redeemer","G","V","single","","raise","Raises a fallen foe as a golden spirit that hunts for six seconds. Two spirits at most."],
 ["Reliquary","G","X","piercing","","seal","Raises a temporary barrier that stops up to three ground enemies."],
 ["Sacred Strings","G","T","single","","charm","Turns a non-boss enemy against its allies for a short time."],
 ["Solar Crucible","G","C","splash","burn","pyre","A fallen enemy ignites nearby foes. Recharges in two seconds."],
 ["Lightwell","G","W","pulse","slow","well","Strengthens attackers within two tiles. Only the strongest damage boost applies."],
 ["Memory Dial","G","S","single","erosion","clock","Rewinds a runner. Bind IV unlocks a stronger gate once per enemy."],
 ["Celestial Quill","G","F","piercing","","echo","Echoes a nearby ally’s hit as a second golden projectile."],
 ["Divine Circuit","K","G","single","","relay","Channels power into the closest attacker within four tiles. Strongest boost wins."]
];
export const metalId=name=>name.toLowerCase().replaceAll(" ","-");
const codes="PVXTCWSFKG";
// The surname identifies the primary mechanism, the epithet the companion pair.
const places=["Vault","Garden","Rampart","Bridge","Forge","Estuary","Quarry","Spire","Library","Crypt","Sanctum","Court","Caldera","Spring","Observatory","Aerie","Citadel"];
const keepers=["Custodian","Botanist","Warden","Conductor","Smith","Navigator","Mason","Falcon","Illuminator","Reclaimer","Templar","Weaver","Phoenix","Oracle","Timekeeper","Herald","Regent"];
const epithets="Amber Ashen Azure Brass Bright Ocean Coral Crimson Dawn Distant Ember Emerald Fallen Frost Glass Hollow Ivory Jade Lost Lunar Midnight Mist Moss Obsidian Opal Pearl Quiet Ruby Sable Sapphire Scarlet Silent Silver Solar Starlit Storm Sunlit Thorn Twilight Verdant Violet Winter".split(" ");
export const roles={charge:"Stored charge",plague:"Death arcs",spikes:"Road spikes",fence:"Electric fence",forge:"Local haste",storm:"Conductive slow",pull:"Magnetic pull",gust:"Wind pushback",guard:"Folded guardian",raise:"Resurrection",seal:"Barricade",charm:"Possession",pyre:"Death bursts",well:"Local power",clock:"Rewind",echo:"Repeat ally hits",relay:"Power link"};
const marks=["echo","corrosion","stun","link","burn","slow","erosion","rewind","chain","execute"];
const labels=["an echo","poison","stun","shared damage","fire","slow","armor loss","pushback","forked lightning","execution below 15% health"];
const aim=["the leading enemy","the largest pack","the toughest enemy","both ends of the group","the first four enemies"];
// Each distinct quartet of two disjoint pairs plus one catalyst has a single recipe.
// Derive both the Atlas card and combat data from the same ordered selection.
const aHash=key=>[...key].reduce((v,c)=>v*7+codes.indexOf(c),0);
export function metalSets(){
 const used=new Set();
 const sets=[],counts=metals.map(()=>0);
 for(let mask=256;mask<1024;mask++){
  const letters=[...codes].filter((_,i)=>mask>>i&1);
  if(letters.length!==5)continue;
  const key=letters.join(""),old=letters.filter(x=>!"KG".includes(x));
  const weight=letters.reduce((sum,c)=>sum+[0,-2,-1,2,-2,0,2,-1,1,1][codes.indexOf(c)],0);
  const depth=weight<0?1:weight>1?3:2;
  const both=key.includes("KG"),seed=aHash(key);
  const primary=both&&seed%4===0?["K","G"]:[both?(seed%3?"G":"K"):letters.at(-1),old.splice(seed%old.length,1)[0]];
  const family=metals.find(([_,x,y])=>x===primary[0]&&y===primary[1]);
  const index=metals.indexOf(family),epithet=epithets[(counts[index]++ + index*7)%epithets.length];
  const pair=old.length===3?old.slice(0,2):[primary[0]==="G"?"K":"G",old[0]];
  const catalyst=old.at(-1);
  const [a,b,c]=[...pair,catalyst].map(x=>codes.indexOf(x));
  const mark=marks[b],extra=marks[c];
  let pattern=(a+2*b+c)%aim.length;
  const identity=family[0]+mark+extra;
  for(let i=0;i<aim.length&&used.has(identity+pattern);i++)pattern=(pattern+1)%aim.length;
  if(used.has(identity+pattern))throw Error("Duplicate signature "+key);
  used.add(identity+pattern);
  const title="The "+epithet+" "+places[index],name=epithet+" "+keepers[index];
  sets.push({key,title,name,depth,family,pair,catalyst,pattern,mark,extra,
   text:"Strike "+aim[pattern]+" with "+labels[b]+" and "+labels[c]+"."});
 }
 return sets;
}
export const metalAtlases=metalSets();
export function appendMetalRecipes(rows,profiles,roots){
 const root=code=>Object.keys(roots).find(k=>roots[k][1]===code);
 for(const [name,a,b,power,special] of metals){
  let previous;
  for(let i=1;i<=4;i++){
   const label=name+["",""," Ascendant"," Masterwork"," Sovereign"][i];
   // Reinvest earlier constructs into the upper tiers. Total costs are
   // 3, 15, 34, 65 and 96 grade-I equivalents through the final ascension.
   const input=[null,a+"1,"+a+"1,"+b+"1",previous+","+b+"3,"+a+"4",
    previous+","+name+","+b+"5",previous+","+name+" Ascendant,"+a+"5"][i];
   rows.push([label,input,root(a),special,root(a),i]);
   profiles[metalId(label)]={power,special,roots:[root(a),root(b)],design:metalId(name)};
   previous=label;
  }
 }
}
