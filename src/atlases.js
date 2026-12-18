// Stable keys are sets, independent of the order in which the seals were picked.
const codes={paper:"P",poison:"V",wax:"X",thread:"T",coal:"C",water:"W",sand:"S",feather:"F"};
const entries=[
 ["PVXTC","The Cinder Court","cinder-stamp"],
 ["PVXTW","The Marionette Library","puppet-master"],
 ["PVXCW","The Alchemist’s Codex","toxic-furnace"],
 ["PVTCW","The Fever Manuscript","patient-zero"],
 ["PXTCW","The Frozen Chapter","stasis-sanctuary"],
 ["VXTCW","The Serpent Boiler","miasma-crucible"],
 ["PVXTS","The Buried Testament","binding-testament"],
 ["PVXCS","The Scorched Edict","venom-script"],
 ["PVTCS","The Eclipse Codex","solar-bombard"],
 ["PXTCS","The Brass Archive","seal-press"],
 ["VXTCS","The Plagueforge","toxic-furnace"],
 ["PVXWS","The Drowned Archive","blot-garden"],
 ["PVTWS","The Hourglass Library","chronos-engine"],
 ["PXTWS","The Clockwork Abbey","tension-clock"],
 ["VXTWS","The Blighted Delta","blight-loom"],
 ["PVCWS","The Ashen Oasis","miasma-crucible"],
 ["PXCWS","The Porcelain Sun","solar-bombard"],
 ["VXCWS","The Saltwater Hex","mark-of-ruin"],
 ["PTCWS","The Prism Codex","glass-prism"],
 ["VTCWS","The Fever Engine","patient-zero"],
 ["XTCWS","The Obsidian Loom","incandescent-loom"],
 ["PVXTF","The Raven’s Seal","venom-stamp"],
 ["PVXCF","The Black Quill","venom-quill"],
 ["PVTCF","The Ember Flock","phoenix-fold"],
 ["PXTCF","The Phoenix Manuscript","phoenix-fold"],
 ["VXTCF","The Widow’s Crown","viper-web"],
 ["PVXWF","The Venomous Inkwell","venom-font"],
 ["PVTWF","The River of Wings","crane-fold"],
 ["PXTWF","The Winter Scriptorium","stasis-sanctuary"],
 ["VXTWF","The Frostbound Pact","frost-seal"],
 ["PVCWF","The Stormbird Chronicle","tempest-engine"],
 ["PXCWF","The Rising Phoenix","phoenix-fold"],
 ["VXCWF","The Sulphur Gale","tempest-engine"],
 ["PTCWF","The Skyfire Loom","overcharge-spindle"],
 ["VTCWF","The Thunder Coil","steam-coil"],
 ["XTCWF","The Gilded Spindle","overcharge-spindle"],
 ["PVXSF","The Viper’s Ledger","venom-quill"],
 ["PVTSF","The Dustbound Oath","binding-testament"],
 ["PXTSF","The Falcon Standard","dune-harrier"],
 ["VXTSF","The Scorpion Seal","venom-stamp"],
 ["PVCSF","The Sunfire Quill","solar-bombard"],
 ["PXCSF","The Ember Dynasty","ash-kite"],
 ["VXCSF","The Ashen Talon","ash-kite"],
 ["PTCSF","The Burning Tapestry","incandescent-loom"],
 ["VTCSF","The Blightstorm","blight-loom"],
 ["XTCSF","The Firework Guild","signal-rocket"],
 ["PVWSF","The Ripple Script","skipping-droplet"],
 ["PXWSF","The Glacier Watch","frost-quill"],
 ["VXWSF","The Bitter Tide","venom-font"],
 ["PTWSF","The Whispering Atlas","far-reaching-quill"],
 ["VTWSF","The Serpent’s Hour","chronos-engine"],
 ["XTWSF","The Sandglass Tide","tide-stamp"],
 ["PCWSF","The Shattered Rainbow","glass-prism"],
 ["VCWSF","The Venomous Tempest","tempest-engine"],
 ["XCWSF","The Monsoon Crown","tempest-engine"],
 ["TCWSF","The Tempest Weave","tempest-engine"]
];
export const atlasSets=entries.map(([key])=>Object.keys(codes).filter(k=>key.includes(codes[k])));
const catalogue=new Map(entries.map(([key,name,design],i)=>[key,{key,name,design,index:i}]));
const tactics={
 area:"Place fields at crossings to hit the same enemies on multiple passes.",
 pulse:"Keep several bends inside the pulse radius to catch groups.",
 beam:"Give beams a long stretch of path so they can build damage on one target.",
 artillery:"Aim at busy bends where enemies bunch up before impact.",
 control:"Slow the advance near your hardest hitters to give them more time.",
 curse:"Apply curses before the main damage zone so later hits land harder.",
 boost:"Build attackers first, then boost them across the board.",
 multi:"Cover crowded intersections to keep every shot on a target.",
 directional:"Aim down a straight lane to catch several enemies in one attack.",
 chain:"Cover bends where enemies cluster so attacks can jump between them.",
 summoner:"Keep enemies close to the tower so its summons spend less time chasing.",
 "anti-air":"Cover flying routes and keep ground attackers beside the path.",
 splash:"Catch tightly packed waves at a bend to spread splash damage.",
 nuker:"Cluster enemies in the blast zone and cover the cooldown with faster towers."
};
export function atlasFor(roots,plans){
 const key=Object.keys(codes).filter(k=>roots.includes(k)).map(k=>codes[k]).join("");
 const entry=catalogue.get(key);
 if(!entry||roots.length!==5)return null;
 const pool=plans.filter(p=>p.roots.every(k=>roots.includes(k)));
 const signature=pool.find(p=>p.tier===2&&p.r.design===entry.design);
 if(!signature)throw Error("Missing late tower for "+entry.name);
 const families=pool.filter(p=>p.r.stage===1).map(p=>p.r);
 const group=families.filter(r=>["chain","area","multi","splash","pulse","piercing","directional"].includes(r.power)).length;
 const support=families.filter(r=>r.power==="boost").length;
 const air=families.filter(r=>r.air&&r.damage>0).length;
 const fast=families.filter(r=>r.damage>0&&r.interval<=.8).length;
 const direct=families.filter(r=>r.damage>0&&r.ground!==false).length;
 const control=families.filter(r=>["control","trap"].includes(r.power)||/slow|freeze|stun/.test(r.special)).length;
 const strengths=[
  [group,"crowd damage"],[fast,"rapid attacks"],[control,"crowd control"],[air,"air defence"],[support,"global boosts"]
 ].sort((a,b)=>b[0]-a[0]);
 const [n,role]=strengths[0];
 const advice={
   "crowd damage":"Space out attackers to cover longer stretches of the path.",
   "rapid attacks":"Keep a fast basic tower to cover gaps between volleys.",
   "crowd control":"Use walls to keep enemies in range longer.",
   "air defence":"Keep an air-capable basic tower for flying waves.",
   "global boosts":"Prioritise strong attackers when planning upgrades."
 };
 const [few,limited]=strengths.at(-1);
 const weakness=(few===0?"No families offer ":few===1?"Just one family offers ":few+" of "+families.length+" families offer ")+limited+". "+advice[limited];
 return {...entry,signature,counts:[0,1,2].map(i=>pool.filter(p=>p.tier===i).length),
  style:signature.r.powerLabel+" · "+role,strategy:entry.key==="VCWSF"?"Poison groups with Spore Rocket, then aim the burning vortex down a long lane.":tactics[signature.r.power],
  strength:n+" of "+families.length+" tower families offer "+role+".",weakness,direct,air,group};
}

// The eight gem positions follow the picker. Lit stones encode the five scrolls.
const stones=["#fff4bf","#98eb53","#ff5478","#42f6da","#ff914a","#54bbff","#efbc64","#dab1ff"];
const emblems=[
 "M32 12 47 28 32 51 17 28Z M17 28H47M32 12 26 28 32 51 38 28Z",
 "M15 21 27 26 32 15 37 26 49 21 42 40H22ZM22 45H42M32 29V36",
 "M18 17H46L39 27 25 37 18 47H46L39 37 25 27ZM24 23H40M24 42H40",
 "M32 14 45 20V32Q44 42 32 49Q20 42 19 32V20ZM32 21V41M24 29H40",
 "M32 50 27 36 14 24 29 29 32 14 35 29 50 24 37 36ZM18 33 25 39M46 33 39 39",
 "M16 19Q24 17 32 24Q40 17 48 19V42Q40 40 32 46Q24 40 16 42ZM32 24V46M21 27 27 29M37 29 43 27",
 "M34 13 31 29 41 22Q53 40 32 49Q12 43 22 26L25 33ZM32 49Q24 44 33 35Q40 43 32 49Z",
 "M14 32Q32 10 50 32Q32 54 14 32ZM32 24 38 32 32 40 26 32ZM32 14V19M32 45V50"
];
export function crestSVG(atlas){
 const accent=stones[atlas.index%8];
 const gems=Object.values(codes).map((code,i)=>'<path transform="rotate('+i*45+' 32 32)" d="M32 1 36 6 32 11 28 6Z" fill="'+(atlas.key.includes(code)?stones[i]:"#223150")+'" stroke="#f3d58c" stroke-width=".8"/>').join("");
 return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="#0d1936" stroke="#efc275" stroke-width="2"/><circle cx="32" cy="32" r="21" fill="'+accent+'" fill-opacity=".15" stroke="'+accent+'"/>'+gems+'<path fill="none" stroke="#ffe6a9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="'+emblems[atlas.index%8]+'"/></svg>';
}
