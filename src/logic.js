import {localBoost,tickArtifact} from "./artifacts.js";
import {metals,metalId,metalAtlases,appendMetalRecipes} from "./metals.js";
import {MODE_COOLDOWN,commands,roster,priorities} from "./commands.js?v=skills2";
import {atlasSkills,stepSignature} from "./atlas-skills.js?v=illumination1";
import {compareBindingResults} from "./binding-selector.js?v=seal1";
import { tickAbilities, absorb, blockHit } from "./ink-abilities.js?v=route1";
import { movement } from "./movement.js?v=inkskills1";
import { advanceCrossing, advanceFlight, splitRevenant } from "./ink-crossings.js?v=route1";
import { MAX_PURITY, escapeDamage } from "./corruption-rules.js?v=inkskills1";
import { advanceMobStatuses, applyTowerStatuses } from "./mob-status.js?v=round-damage1";
// Mazequill prototype: deterministic rules and pathfinding (no renderer dependency).
export const SIZE = 17;
// Crossing layout inspired by the classic Gem TD waypoint geography.
// x increases rightward and z downward in map-space (before camera rotation).
export const STOPS = [
  { x: 0, z: 0, name: "Start" },
  { x: 2, z: 8, name: "I" },
  { x: 14, z: 8, name: "II" },
  { x: 14, z: 2, name: "III" },
  { x: 8, z: 2, name: "IV" },
  { x: 8, z: 14, name: "V" },
  { x: 16, z: 16, name: "Exit" },
];
const ROOTS={
 paper:["Paper","P",0xe9d9ad,12,3.2,.8,"dart",""],
 poison:["Poison","V",0x91bc57,6,3,.95,"ink","corrosion"],
 wax:["Wax","X",0xc45f69,7,2.8,1.1,"dart","stun"],
 thread:["Thread","T",0x429b88,6,3.1,.9,"dart","link"],
 coal:["Coal","C",0xc17d48,14,2.8,1.1,"ember","burn,splash"],
 water:["Water","W",0x549ed8,7,3.2,1,"slow","slow"],
 sand:["Sand","S",0xc9a45b,8,3,.95,"dart","erosion"],
 feather:["Feather","F",0xb29bd6,6,3.5,.38,"dart",""],
 copper:["Copper","K",0xe78650,6,3,.92,"chain",""],
 gold:["Gold","G",0xffda54,6,3.3,.76,"dart",""]
};
export const SCROLL_ROOTS=Object.freeze(Object.keys(ROOTS));
export const SCROLL_COUNT=5;
export function validScrolls(roots){return Array.isArray(roots)&&roots.length===SCROLL_COUNT&&new Set(roots).size===SCROLL_COUNT&&roots.every(r=>SCROLL_ROOTS.includes(r));}
export const GRADES=["I","II","III","IV","V","VI"];
export const gradeType=(root,g)=>g===1?root:root+"-"+g;
export const MATERIALS=Object.fromEntries(Object.entries(ROOTS).flatMap(([root,[name,code,color,damage,range,interval,effect,ability]])=>GRADES.map((roman,i)=>[gradeType(root,i+1),{root,grade:i+1,stage:0,code:code+(i+1),name:name+" "+roman,color,damage:Math.round(damage*[1,1.8,3.1,5.1,8,13][i]),range:range+(root==="feather"?i*.14:0),interval,effect,abilities:ability.split(",").filter(Boolean)}])));
const slug=n=>n.toLowerCase().replaceAll("'","").replaceAll(" ","-");
const decode=s=>/^[PVXTCWSFKG][1-6]$/.test(s)?gradeType(Object.keys(ROOTS).find(k=>ROOTS[k][1]===s[0]),Number(s[1])):slug(s);
// Every pair has a starter and a second design with the opposite material emphasis.
const rows=[
["Glass Prism","S1,S1,C1","coal","beam","crystal",1],
["Steam Geyser","X1,X1,W1","water","splash,slow","font",1],
["Paper Lantern","C1,C1,P1","coal","burn","lantern",1],
["Phoenix Fold","F1,F1,C1","feather","burn","phoenix",1],
["Venom Tide","V1,V1,W1","poison","corrosion,slow","tide",1],
["Venom Quill","V1,V1,P1","poison","corrosion","quill",1],
["Viper Web","F3,F2,V1","thread","corrosion,link","web",1],
["Cursed Seal","X3,X2,V1","wax","corrosion,stun","seal",1],
["Sandstorm","S1,S1,T1","sand","erosion,splash","hourglass",1],
["Crane Fold","F3,F2,P1","feather","","bird",1],
["Seal Press","X3,X2,S1","wax","stun","seal",1],
["Living Manuscript","P1,P1,X1","paper","","book",1],
["Clay Sentinel","S1,S1,W1","sand","splash","guardian",1],
["Wind Kite","F3,F2,W1","feather","","kite",1],
["Frost Quill","W2,W2,S1","water","freeze","frost",1],
["Toxic Furnace","C1,C1,V1","coal","burn","furnace",1],
["Ember Loom","T1,T1,X1","coal","burn,link","web",1],
["Cinder Stamp","X3,X2,C1","wax","burn,stun","seal",1],
["Venom Script","V3,V2,C1","poison","corrosion,burn","book",1],
["Blight Loom","V1,V1,T1","sand","corrosion","hourglass",1],
["Venom Stamp","F1,F1,X1","poison","corrosion","quill",1],
["River Script","P1,P1,T1","paper","slow,link","book",1],
["Steam Folio","W1,W1,P1","water","slow,splash","book",1],
["Venom Font","V1,V1,X1","poison","corrosion","font",1],
["Frost Seal","X3,X2,F1","wax","slow,stun","frost",1],
["Ash Kite","C2,C1,F1","feather","burn,erosion","kite",1],
["Sevenfold Prism","Glass Prism,S3,C2","coal","beam,chain","crystal",2],
["Pressure Font","Steam Geyser,X3,W2","water","splash,slow","font",2],
["Beacon Lantern","Paper Lantern,C2,P3","coal","burn,splash","lantern",2],
["Solar Phoenix","Phoenix Fold,F3,C3","feather","burn,splash","phoenix",2],
["Venom Delta","Venom Tide,V3,W2","poison","corrosion,splash","tide",2],
["Plague Quill","Venom Quill,V3,P2","poison","corrosion,chain","quill",2],
["Serpent Loom","Viper Web,F3,V2","thread","corrosion,link,stun","web",2],
["Hex Press","Cursed Seal,X3,V2","wax","corrosion,stun,erosion","seal",2],
["Dune Tempest","Sandstorm,S3,T2","sand","erosion,splash","hourglass",2],
["Whisper Crane","Crane Fold,F3,P2","feather","","bird",2],
["Bastion Crest","Seal Press,X3,S2","wax","stun","seal",2],
["Glyph Loom","Living Manuscript,P3,X2","paper","link,aura","book",2],
["Terracotta Guardian","Clay Sentinel,S3,W3","sand","splash","guardian",2],
["Gale Kite","Wind Kite,F3,W2","feather","chain","kite",2],
["Winter Quill","Frost Quill,W3,S3","water","freeze,splash","frost",2],
["Miasma Furnace","Toxic Furnace,C3,V2","coal","burn,corrosion,splash","furnace",2],
["Cinder Loom","Ember Loom,T3,X2","coal","burn,link","web",2],
["Flame Seal","Cinder Stamp,X3,C2","wax","burn,stun","seal",2],
["Blight Manuscript","Venom Script,V3,C2","poison","corrosion,burn","book",2],
["Venom Sieve","Blight Loom,V3,T2","sand","erosion,corrosion,link","hourglass",2],
["Toxic Sigil","Venom Stamp,F3,X2","poison","corrosion,stun","quill",2],
["Tidal Manuscript","River Script,P3,T2","paper","slow,link,aura","book",2],
["Mist Archive","Steam Folio,W3,P2","water","slow,splash","book",2],
["Blight Font","Venom Font,V3,X2","poison","corrosion,slow,splash","font",2],
["Glacial Seal","Frost Seal,X3,F2","wax","freeze,stun","frost",2],
["Cinder Kite","Ash Kite,C3,F2","feather","burn,erosion","kite",2],
["Dawn Archive","Sevenfold Prism,Clay Sentinel,Tempest Engine","coal","beam,burn,chain","crystal",3],
["Sunwing Guardian","Solar Phoenix,Ash Kite,Solar Bombard","feather","burn,chain","phoenix",3],
["Drowned Manuscript","Terracotta Guardian,Binding Testament,Steam Folio","paper","corrosion,link,aura","book",3],
["Widow's Scripture","Plague Quill,Spore Rocket,Viper Web","poison","corrosion,chain,link,stun","web",3],
["Royal Bulwark","Bastion Crest,Binding Testament Ascendant,Stasis Sanctuary","wax","stun,splash","guardian",3],
["Whiteout","Winter Quill,Clay Sentinel,Wind Kite","water","freeze,erosion,splash","frost",3],
["Storm Loom","Serpent Loom,Overcharge Spindle Ascendant,Puppet Master","thread","chain,link","web",3],
["Black Testament","Miasma Furnace,Blight Font,Cinder Stamp","poison","corrosion,burn,erosion","furnace",3],
["Thousand-Wing Guardian","Whisper Crane,Sealbolt Ballista Ascendant,Suture Quill","feather","beam,chain","bird",3],
["Sands of Eternity","Dune Tempest,Dune Harrier,Signal Rocket","sand","slow,erosion,splash","hourglass",3],
["Living Tapestry","Glyph Loom,Ember Loom,Stasis Sanctuary","paper","link,aura,stun","book",3],
["Caldera Engine","Pressure Font,Steam Geyser,C4","coal","burn,corrosion,splash","font",3],
["Infernal Loom","Cinder Loom,Flame Seal,Incandescent Loom","coal","burn,link,chain","web",3],
["Blazing Crest","Flame Seal,Cinder Stamp,T4","wax","burn,stun,splash","seal",3],
["Plague Archive","Blight Manuscript,Miasma Furnace,Enduring Script","poison","corrosion,burn,splash","book",3],
["Toxic Weave","Venom Sieve,Blight Loom,S4","sand","erosion,corrosion,link","hourglass",3],
["Blight Seal","Toxic Sigil,Cursed Seal,Spore Rocket","poison","corrosion,stun,chain","quill",3],
["Tidebound Archive","Tidal Manuscript,Chronos Engine,Far-Reaching Quill","paper","slow,link,aura","book",3],
["Vapor Codex","Mist Archive,Miasma Crucible,Tempest Engine","water","slow,splash,burn","book",3],
["Plague Geyser","Blight Font,Patient Zero,Venom Tide","poison","corrosion,slow,splash","font",3],
["Winter Crest","Glacial Seal,Gale Kite,Steam Geyser","wax","freeze,stun","frost",3],
["Ashwing","Cinder Kite,Glass Prism,Phoenix Fold","feather","burn,erosion,chain","kite",3],
["Eternal Codex","Living Tapestry,Suture Quill Ascendant,Ember Loom","paper","link,aura,chain","book",4],
["Venom Testament","Widow's Scripture,Hex Press,Serpent Loom","poison","corrosion,chain,splash","furnace",4],
["Keeper's Atlas","Royal Bulwark,Binding Testament Ascendant,Stasis Sanctuary Ascendant","wax","stun,erosion,splash","guardian",4],
["Storm of Leaves","Storm Loom,Mark of Ruin Ascendant,Overcharge Spindle","thread","link,chain,burn","web",4],
["Solar Palimpsest","Dawn Archive,Incandescent Loom Ascendant,Tempest Engine Ascendant","coal","beam,burn,splash","crystal",4],
["Frozen Meridian","Whiteout,Binding Testament Ascendant,Terracotta Guardian","water","freeze,slow,splash","frost",4],
["Chronicle of Dust","Sands of Eternity,Dune Harrier Ascendant,Solar Phoenix","sand","erosion,slow,splash","hourglass",4],
["Skybound Scribe","Thousand-Wing Guardian,Sealbolt Ballista Ascendant,Signal Rocket Ascendant","feather","beam,chain","bird",4],
["Crimson Weave","Infernal Loom,Flame Seal,Kiln Mortar Ascendant","coal","burn,link,chain,splash","web",4],
["Infernal Edict","Blazing Crest,Fortune Seal Ascendant,Stasis Sanctuary Ascendant","wax","burn,stun,splash","seal",4],
["Forbidden Codex","Plague Archive,Enduring Script Ascendant,Serpent Loom","poison","corrosion,burn,splash,chain","book",4],
["Pestilent Tapestry","Toxic Weave,Mark of Ruin Ascendant,Venom Ricochet","sand","erosion,corrosion,link,splash","hourglass",4],
["Pestilent Edict","Blight Seal,Glacial Seal,Hex Press","poison","corrosion,stun,chain,splash","quill",4],
["Tidal Codex","Tidebound Archive,Puppet Master Ascendant,Chronos Engine","paper","slow,link,aura,chain","book",4],
["Evermist Codex","Vapor Codex,Solar Bombard Ascendant,Tempest Engine Ascendant","water","slow,splash,burn,chain","book",4],
["Blackwater Font","Plague Geyser,Venom Delta,Steam Folio","poison","corrosion,slow,splash,chain","font",4],
["Absolute Seal","Winter Crest,Flame Seal,Wind Kite","wax","freeze,stun,splash","frost",4],
["Ashwing Sovereign","Ashwing,Sevenfold Prism,Solar Phoenix","feather","burn,erosion,chain,splash","kite",4]];
rows.push(...[["Solar Bombard","P3,P2,C1","coal","burn","furnace",1],["Solar Bombard Ascendant","Solar Bombard,P3,C4","coal","burn","furnace",2],["Solar Bombard Masterwork","Solar Bombard Ascendant,Beacon Lantern,Blot Garden Ascendant","coal","burn","furnace",3],["Solar Bombard Sovereign","Solar Bombard Masterwork,Beacon Lantern,Winter Quill","coal","burn","furnace",4],["Puppet Master","T3,T2,V1","thread","","seal",1],["Puppet Master Ascendant","Puppet Master,T3,V4","thread","","seal",2],["Puppet Master Masterwork","Puppet Master Ascendant,Hex Press,Cinder Loom","thread","","seal",3],["Puppet Master Sovereign","Puppet Master Masterwork,Solar Codex Ascendant,Cinder Stamp","thread","","seal",4],["Chronos Engine","W3,W2,T1","sand","","seal",1],["Chronos Engine Ascendant","Chronos Engine,W3,T4","sand","","seal",2],["Chronos Engine Masterwork","Chronos Engine Ascendant,Dune Tempest,Tension Clock Ascendant","sand","","seal",3],["Chronos Engine Sovereign","Chronos Engine Masterwork,Bastion Crest,Fortune Seal","sand","","seal",4],["Patient Zero","W3,W2,V1","poison","corrosion","web",1],["Patient Zero Ascendant","Patient Zero,W3,V4","poison","corrosion","web",2],["Patient Zero Masterwork","Patient Zero Ascendant,Venom Delta,Venom Sieve","poison","corrosion","web",3],["Patient Zero Sovereign","Patient Zero Masterwork,Venom Delta,Venom Sieve","poison","corrosion","web",4],["Stasis Sanctuary","X3,X2,P1","water","freeze","seal",1],["Stasis Sanctuary Ascendant","Stasis Sanctuary,X3,P4","water","freeze","seal",2],["Stasis Sanctuary Masterwork","Stasis Sanctuary Ascendant,Far-Reaching Quill Ascendant,Pressure Font","water","freeze","seal",3],["Stasis Sanctuary Sovereign","Stasis Sanctuary Masterwork,Far-Reaching Quill Ascendant,Flame Seal","water","freeze","seal",4],["Tempest Engine","W3,W2,C1","water","burn,slow","kite",1],["Tempest Engine Ascendant","Tempest Engine,W3,C4","water","burn,slow","kite",2],["Tempest Engine Masterwork","Tempest Engine Ascendant,W4,F5","water","burn,slow","kite",3],["Tempest Engine Sovereign","Tempest Engine Masterwork,Gale Kite,Miasma Crucible Ascendant","water","burn,slow","kite",4],["Sealbolt Ballista","P1,P1,F1","paper","","quill",1],["Sealbolt Ballista Ascendant","Sealbolt Ballista,P3,F4","paper","","quill",2],["Sealbolt Ballista Masterwork","Sealbolt Ballista Ascendant,Stasis Sanctuary Ascendant,Crane Fold","paper","","quill",3],["Sealbolt Ballista Sovereign","Sealbolt Ballista Masterwork,Whisper Crane,Blot Garden","paper","","quill",4],["Silk Sluice","W1,W1,X1","water","slow","crystal",1],["Silk Sluice Ascendant","Silk Sluice,W3,X4","water","slow","crystal",2],["Silk Sluice Masterwork","Silk Sluice Ascendant,Chronos Engine Ascendant,Steam Coil","water","slow","crystal",3],["Silk Sluice Sovereign","Silk Sluice Masterwork,Skipping Droplet Ascendant,Steam Coil Ascendant","water","slow","crystal",4],["Incandescent Loom","C1,C1,T1","coal","burn","crystal",1],["Incandescent Loom Ascendant","Incandescent Loom,C3,T4","coal","burn","crystal",2],["Incandescent Loom Masterwork","Incandescent Loom Ascendant,Sevenfold Prism,Sandstorm","coal","burn","crystal",3],["Incandescent Loom Sovereign","Incandescent Loom Masterwork,Dune Tempest,Glass Prism","coal","burn","crystal",4],["Suture Quill","T1,T1,P1","thread","corrosion","web",1],["Suture Quill Ascendant","Suture Quill,T3,P4","thread","corrosion","web",2],["Suture Quill Masterwork","Suture Quill Ascendant,T4,V5","thread","corrosion","web",3],["Suture Quill Sovereign","Suture Quill Masterwork,Plague Quill,Puppet Master Ascendant","thread","corrosion","web",4],["Skipping Droplet","W1,W1,F1","water","corrosion","web",1],["Skipping Droplet Ascendant","Skipping Droplet,W3,F4","water","corrosion","web",2],["Skipping Droplet Masterwork","Skipping Droplet Ascendant,Spore Rocket Ascendant,Patient Zero","water","corrosion","web",3],["Skipping Droplet Sovereign","Skipping Droplet Masterwork,Patient Zero Ascendant,Venom Ricochet Ascendant","water","corrosion","web",4],["Steam Coil","T1,T1,W1","coal","slow","web",1],["Steam Coil Ascendant","Steam Coil,T3,W4","coal","slow","web",2],["Steam Coil Masterwork","Steam Coil Ascendant,Tempest Engine Ascendant,Incandescent Loom","coal","slow","web",3],["Steam Coil Sovereign","Steam Coil Masterwork,Chronos Engine Ascendant,Tempest Engine Ascendant","coal","slow","web",4],["Venom Ricochet","V1,V1,S1","poison","corrosion","web",1],["Venom Ricochet Ascendant","Venom Ricochet,V3,S4","poison","corrosion","web",2],["Venom Ricochet Masterwork","Venom Ricochet Ascendant,Serpent Loom,Spore Rocket Ascendant","poison","corrosion","web",3],["Venom Ricochet Sovereign","Venom Ricochet Masterwork,Spore Rocket Ascendant,Viper Web","poison","corrosion","web",4],["Blot Garden","P1,P1,S1","poison","corrosion","font",1],["Blot Garden Ascendant","Blot Garden,P3,S4","poison","corrosion","font",2],["Blot Garden Masterwork","Blot Garden Ascendant,Venom Ricochet Ascendant,Venom Quill","poison","corrosion","font",3],["Blot Garden Sovereign","Blot Garden Masterwork,Plague Quill,Venom Ricochet Ascendant","poison","corrosion","font",4],["Kiln Mortar","C1,C1,X1","coal","burn","furnace",1],["Kiln Mortar Ascendant","Kiln Mortar,C3,X4","coal","burn","furnace",2],["Kiln Mortar Masterwork","Kiln Mortar Ascendant,Tide Stamp Ascendant,Cinder Stamp","coal","burn","furnace",3],["Kiln Mortar Sovereign","Kiln Mortar Masterwork,Flame Seal,Tide Stamp Ascendant","coal","burn","furnace",4],["Signal Rocket","F1,F1,T1","coal","burn","lantern",1],["Signal Rocket Ascendant","Signal Rocket,F3,T4","coal","burn","lantern",2],["Signal Rocket Masterwork","Signal Rocket Ascendant,F4,C5","coal","burn","lantern",3],["Signal Rocket Sovereign","Signal Rocket Masterwork,Cinder Kite,Incandescent Loom Ascendant","coal","burn","lantern",4],["Tide Stamp","S1,S1,X1","water","slow","font",1],["Tide Stamp Ascendant","Tide Stamp,S3,X4","water","slow","font",2],["Tide Stamp Masterwork","Tide Stamp Ascendant,Silk Sluice Ascendant,Frost Quill","water","slow","font",3],["Tide Stamp Sovereign","Tide Stamp Masterwork,Silk Sluice Ascendant,Venom Tide","water","slow","font",4],["Spore Rocket","V1,V1,F1","poison","corrosion","lantern",1],["Spore Rocket Ascendant","Spore Rocket,V3,F4","poison","corrosion","lantern",2],["Spore Rocket Masterwork","Spore Rocket Ascendant,Blight Manuscript,Viper Web","poison","corrosion","lantern",3],["Spore Rocket Sovereign","Spore Rocket Masterwork,Miasma Crucible Ascendant,Skipping Droplet Ascendant","poison","corrosion","lantern",4],["Silt Snare","S1,S1,F1","paper","","seal",1],["Silt Snare Ascendant","Silt Snare,S3,F4","paper","","seal",2],["Silt Snare Masterwork","Silt Snare Ascendant,Blot Garden Ascendant,Sealbolt Ballista","paper","","seal",3],["Silt Snare Sovereign","Silt Snare Masterwork,Dune Harrier Ascendant,Binding Testament","paper","","seal",4],["Solar Codex","T1,T1,C1","thread","","book",1],["Solar Codex Ascendant","Solar Codex,T3,C4","thread","","book",2],["Solar Codex Masterwork","Solar Codex Ascendant,Solar Bombard Ascendant,River Script","thread","","book",3],["Solar Codex Sovereign","Solar Codex Masterwork,Overcharge Spindle Ascendant,River Script","thread","","book",4],["Overcharge Spindle","T3,T2,F1","thread","","book",1],["Overcharge Spindle Ascendant","Overcharge Spindle,T3,F4","thread","","book",2],["Overcharge Spindle Masterwork","Overcharge Spindle Ascendant,Cinder Kite,Solar Codex Ascendant","thread","","book",3],["Overcharge Spindle Sovereign","Overcharge Spindle Masterwork,Signal Rocket Ascendant,Solar Codex","thread","","book",4],["Fortune Seal","X3,X2,T1","thread","","book",1],["Fortune Seal Ascendant","Fortune Seal,X3,T4","thread","","book",2],["Fortune Seal Masterwork","Fortune Seal Ascendant,X4,F5","thread","","book",3],["Fortune Seal Sovereign","Fortune Seal Masterwork,Glacial Seal,Puppet Master Ascendant","thread","","book",4],["Far-Reaching Quill","P2,P1,W1","paper","","book",1],["Far-Reaching Quill Ascendant","Far-Reaching Quill,P3,W4","paper","","book",2],["Far-Reaching Quill Masterwork","Far-Reaching Quill Ascendant,Gale Kite,Mist Archive","paper","","book",3],["Far-Reaching Quill Sovereign","Far-Reaching Quill Masterwork,Chronos Engine Ascendant,Overcharge Spindle Ascendant","paper","","book",4],["Catalytic Reactor","C1,C1,S1","coal","","book",1],["Catalytic Reactor Ascendant","Catalytic Reactor,C3,S4","coal","","book",2],["Catalytic Reactor Masterwork","Catalytic Reactor Ascendant,C4,V5","coal","","book",3],["Catalytic Reactor Sovereign","Catalytic Reactor Masterwork,Blight Manuscript,Mark of Ruin Ascendant","coal","","book",4],["Enduring Script","P1,P1,V1","poison","","book",1],["Enduring Script Ascendant","Enduring Script,P3,V4","poison","","book",2],["Enduring Script Masterwork","Enduring Script Ascendant,Binding Testament Ascendant,Mark of Ruin","poison","","book",3],["Enduring Script Sovereign","Enduring Script Masterwork,Catalytic Reactor Ascendant,Mark of Ruin Ascendant","poison","","book",4],["Mark of Ruin","S3,S2,V1","poison","","web",1],["Mark of Ruin Ascendant","Mark of Ruin,S3,V4","poison","","web",2],["Mark of Ruin Masterwork","Mark of Ruin Ascendant,Bastion Crest,Blight Font","poison","","web",3],["Mark of Ruin Sovereign","Mark of Ruin Masterwork,Bastion Crest,Catalytic Reactor Ascendant","poison","","web",4],["Binding Testament","S3,S2,P1","sand","erosion","web",1],["Binding Testament Ascendant","Binding Testament,S3,P4","sand","erosion","web",2],["Binding Testament Masterwork","Binding Testament Ascendant,Tension Clock Ascendant,Tidal Manuscript","sand","erosion","web",3],["Binding Testament Sovereign","Binding Testament Masterwork,Enduring Script Ascendant,Puppet Master Ascendant","sand","erosion","web",4],["Miasma Crucible","C1,C1,W1","poison","corrosion","font",1],["Miasma Crucible Ascendant","Miasma Crucible,C3,W4","poison","corrosion","font",2],["Miasma Crucible Masterwork","Miasma Crucible Ascendant,Patient Zero Ascendant,Venom Script","poison","corrosion","font",3],["Miasma Crucible Sovereign","Miasma Crucible Masterwork,Patient Zero Ascendant,Steam Coil Ascendant","poison","corrosion","font",4],["Tension Clock","T1,T1,S1","thread","","book",1],["Tension Clock Ascendant","Tension Clock,T3,S4","thread","","book",2],["Tension Clock Masterwork","Tension Clock Ascendant,Fortune Seal Ascendant,Seal Press","thread","","book",3],["Tension Clock Sovereign","Tension Clock Masterwork,Fortune Seal Ascendant,Tidal Manuscript","thread","","book",4],["Dune Harrier","F1,F1,S1","feather","","kite",1],["Dune Harrier Ascendant","Dune Harrier,F3,S4","feather","","kite",2],["Dune Harrier Masterwork","Dune Harrier Ascendant,Silt Snare Ascendant,Frost Seal","feather","","kite",3],["Dune Harrier Sovereign","Dune Harrier Masterwork,Kiln Mortar Ascendant,Silt Snare","feather","","kite",4]]);
const POWER_PROFILES={"glass-prism":{"power":"beam","special":"","design":"glass-prism","roots":["coal","sand","water"],"entry":"early"},"steam-geyser":{"power":"boost","special":"speed","design":"steam-geyser","roots":["coal","water","wax"],"entry":"early"},"paper-lantern":{"power":"beam","special":"burn","design":"paper-lantern","roots":["coal","paper","wax"],"entry":"early"},"phoenix-fold":{"power":"directional","special":"burn","design":"phoenix-fold","roots":["coal","feather","paper"],"entry":"early"},"venom-tide":{"power":"area","special":"corrosion,slow","design":"venom-tide","roots":["sand","poison","water"],"entry":"late"},"venom-quill":{"power":"multi","special":"corrosion","design":"venom-quill","roots":["feather","paper","poison"],"entry":"early"},"viper-web":{"power":"curse","special":"contagion,link","design":"viper-web","roots":["feather","thread","poison"],"entry":"early"},"cursed-seal":{"power":"trap","special":"corrosion,stun","design":"cursed-seal","roots":["paper","poison","wax"],"entry":"early"},"sandstorm":{"power":"chain","special":"erosion","design":"sandstorm","roots":["feather","sand","thread"],"entry":"early"},"crane-fold":{"power":"summoner","special":"","design":"crane-fold","roots":["feather","paper","thread"],"entry":"mid"},"seal-press":{"power":"curse","special":"vulnerability","design":"seal-press","roots":["paper","sand","wax"],"entry":"early"},"living-manuscript":{"power":"multi","special":"","design":"living-manuscript","roots":["paper","thread","wax"],"entry":"early"},"clay-sentinel":{"power":"piercing","special":"","design":"clay-sentinel","roots":["paper","sand","water"],"entry":"early"},"wind-kite":{"power":"curse","special":"slow","design":"wind-kite","roots":["feather","thread","water"],"entry":"early"},"frost-quill":{"power":"artillery","special":"freeze","design":"frost-quill","roots":["feather","sand","water"],"entry":"mid"},"toxic-furnace":{"power":"area","special":"burn","design":"toxic-furnace","roots":["coal","poison","wax"],"entry":"early"},"ember-loom":{"power":"chain","special":"burn,link","design":"ember-loom","roots":["coal","thread","poison"],"entry":"early"},"cinder-stamp":{"power":"curse","special":"link","design":"cinder-stamp","roots":["coal","thread","wax"],"entry":"mid"},"venom-script":{"power":"curse","special":"vulnerability","design":"venom-script","roots":["coal","paper","poison"],"entry":"early"},"blight-loom":{"power":"area","special":"corrosion","design":"blight-loom","roots":["sand","thread","poison"],"entry":"mid"},"venom-stamp":{"power":"multi","special":"corrosion","design":"venom-stamp","roots":["feather","poison","wax"],"entry":"late"},"river-script":{"power":"boost","special":"speed","design":"river-script","roots":["paper","thread","water"],"entry":"early"},"steam-folio":{"power":"beam","special":"slow","design":"steam-folio","roots":["coal","paper","water"],"entry":"mid"},"venom-font":{"power":"area","special":"corrosion","design":"venom-font","roots":["poison","water","wax"],"entry":"early"},"frost-seal":{"power":"curse","special":"slow","design":"frost-seal","roots":["feather","water","wax"],"entry":"early"},"ash-kite":{"power":"artillery","special":"fixed,burn","design":"ash-kite","roots":["coal","feather","sand"],"entry":"mid"},"sevenfold-prism":{"power":"beam","special":"","design":"glass-prism","roots":["coal","sand","water"],"entry":"early"},"pressure-font":{"power":"boost","special":"speed","design":"steam-geyser","roots":["coal","water","wax"],"entry":"early"},"beacon-lantern":{"power":"beam","special":"burn","design":"paper-lantern","roots":["coal","paper","wax"],"entry":"early"},"solar-phoenix":{"power":"directional","special":"burn","design":"phoenix-fold","roots":["coal","feather","paper"],"entry":"early"},"venom-delta":{"power":"area","special":"corrosion,slow","design":"venom-tide","roots":["sand","poison","water"],"entry":"late"},"plague-quill":{"power":"multi","special":"corrosion","design":"venom-quill","roots":["feather","paper","poison"],"entry":"early"},"serpent-loom":{"power":"curse","special":"contagion,link","design":"viper-web","roots":["feather","thread","poison"],"entry":"early"},"hex-press":{"power":"trap","special":"corrosion,stun","design":"cursed-seal","roots":["paper","poison","wax"],"entry":"early"},"dune-tempest":{"power":"chain","special":"erosion","design":"sandstorm","roots":["feather","sand","thread"],"entry":"early"},"whisper-crane":{"power":"summoner","special":"","design":"crane-fold","roots":["feather","paper","thread"],"entry":"mid"},"bastion-crest":{"power":"curse","special":"vulnerability","design":"seal-press","roots":["paper","sand","wax"],"entry":"early"},"glyph-loom":{"power":"multi","special":"stun","design":"living-manuscript","roots":["paper","thread","wax"],"entry":"early"},"terracotta-guardian":{"power":"piercing","special":"","design":"clay-sentinel","roots":["paper","sand","water"],"entry":"early"},"gale-kite":{"power":"curse","special":"slow","design":"wind-kite","roots":["feather","thread","water"],"entry":"early"},"winter-quill":{"power":"artillery","special":"freeze","design":"frost-quill","roots":["feather","sand","water"],"entry":"mid"},"miasma-furnace":{"power":"area","special":"burn,corrosion","design":"toxic-furnace","roots":["coal","poison","wax"],"entry":"early"},"cinder-loom":{"power":"chain","special":"burn,link","design":"ember-loom","roots":["coal","thread","poison"],"entry":"early"},"flame-seal":{"power":"curse","special":"link","design":"cinder-stamp","roots":["coal","thread","wax"],"entry":"mid"},"blight-manuscript":{"power":"curse","special":"vulnerability","design":"venom-script","roots":["coal","paper","poison"],"entry":"early"},"venom-sieve":{"power":"area","special":"erosion,corrosion","design":"blight-loom","roots":["sand","thread","poison"],"entry":"mid"},"toxic-sigil":{"power":"multi","special":"corrosion,stun","design":"venom-stamp","roots":["feather","poison","wax"],"entry":"late"},"tidal-manuscript":{"power":"boost","special":"speed","design":"river-script","roots":["paper","thread","water"],"entry":"early"},"mist-archive":{"power":"beam","special":"slow","design":"steam-folio","roots":["coal","paper","water"],"entry":"mid"},"blight-font":{"power":"area","special":"corrosion,slow","design":"venom-font","roots":["poison","water","wax"],"entry":"early"},"glacial-seal":{"power":"curse","special":"slow","design":"frost-seal","roots":["feather","water","wax"],"entry":"early"},"cinder-kite":{"power":"artillery","special":"fixed,burn","design":"ash-kite","roots":["coal","feather","sand"],"entry":"mid"},"dawn-archive":{"power":"beam","special":"","design":"glass-prism","roots":["coal","sand","water"],"entry":"early"},"sunwing-guardian":{"power":"directional","special":"burn","design":"phoenix-fold","roots":["coal","feather","paper"],"entry":"early"},"drowned-manuscript":{"power":"piercing","special":"","design":"clay-sentinel","roots":["paper","sand","water"],"entry":"early"},"widows-scripture":{"power":"multi","special":"corrosion","design":"venom-quill","roots":["feather","paper","poison"],"entry":"early"},"royal-bulwark":{"power":"curse","special":"vulnerability","design":"seal-press","roots":["paper","sand","wax"],"entry":"early"},"whiteout":{"power":"artillery","special":"freeze","design":"frost-quill","roots":["feather","sand","water"],"entry":"mid"},"storm-loom":{"power":"curse","special":"contagion,link","design":"viper-web","roots":["feather","thread","poison"],"entry":"early"},"black-testament":{"power":"area","special":"burn,corrosion","design":"toxic-furnace","roots":["coal","poison","wax"],"entry":"early"},"thousand-wing-guardian":{"power":"summoner","special":"","design":"crane-fold","roots":["feather","paper","thread"],"entry":"mid"},"sands-of-eternity":{"power":"chain","special":"erosion","design":"sandstorm","roots":["feather","sand","thread"],"entry":"early"},"living-tapestry":{"power":"multi","special":"stun","design":"living-manuscript","roots":["paper","thread","wax"],"entry":"early"},"caldera-engine":{"power":"boost","special":"speed","design":"steam-geyser","roots":["coal","water","wax"],"entry":"early"},"infernal-loom":{"power":"chain","special":"burn,link","design":"ember-loom","roots":["coal","thread","poison"],"entry":"early"},"blazing-crest":{"power":"curse","special":"link","design":"cinder-stamp","roots":["coal","thread","wax"],"entry":"mid"},"plague-archive":{"power":"curse","special":"vulnerability","design":"venom-script","roots":["coal","paper","poison"],"entry":"early"},"toxic-weave":{"power":"area","special":"erosion,corrosion","design":"blight-loom","roots":["sand","thread","poison"],"entry":"mid"},"blight-seal":{"power":"multi","special":"corrosion,stun","design":"venom-stamp","roots":["feather","poison","wax"],"entry":"late"},"tidebound-archive":{"power":"boost","special":"speed","design":"river-script","roots":["paper","thread","water"],"entry":"early"},"vapor-codex":{"power":"beam","special":"slow","design":"steam-folio","roots":["coal","paper","water"],"entry":"mid"},"plague-geyser":{"power":"area","special":"corrosion,slow","design":"venom-font","roots":["poison","water","wax"],"entry":"early"},"winter-crest":{"power":"curse","special":"slow","design":"frost-seal","roots":["feather","water","wax"],"entry":"early"},"ashwing":{"power":"artillery","special":"fixed,burn","design":"ash-kite","roots":["coal","feather","sand"],"entry":"mid"},"eternal-codex":{"power":"multi","special":"stun","design":"living-manuscript","roots":["paper","thread","wax"],"entry":"early"},"venom-testament":{"power":"multi","special":"corrosion","design":"venom-quill","roots":["feather","paper","poison"],"entry":"early"},"keepers-atlas":{"power":"curse","special":"vulnerability","design":"seal-press","roots":["paper","sand","wax"],"entry":"early"},"storm-of-leaves":{"power":"curse","special":"contagion,link","design":"viper-web","roots":["feather","thread","poison"],"entry":"early"},"solar-palimpsest":{"power":"beam","special":"","design":"glass-prism","roots":["coal","sand","water"],"entry":"early"},"frozen-meridian":{"power":"artillery","special":"freeze","design":"frost-quill","roots":["feather","sand","water"],"entry":"mid"},"chronicle-of-dust":{"power":"chain","special":"erosion","design":"sandstorm","roots":["feather","sand","thread"],"entry":"early"},"skybound-scribe":{"power":"summoner","special":"","design":"crane-fold","roots":["feather","paper","thread"],"entry":"mid"},"crimson-weave":{"power":"chain","special":"burn,link","design":"ember-loom","roots":["coal","thread","poison"],"entry":"early"},"infernal-edict":{"power":"curse","special":"link","design":"cinder-stamp","roots":["coal","thread","wax"],"entry":"mid"},"forbidden-codex":{"power":"curse","special":"vulnerability","design":"venom-script","roots":["coal","paper","poison"],"entry":"early"},"pestilent-tapestry":{"power":"area","special":"erosion,corrosion","design":"blight-loom","roots":["sand","thread","poison"],"entry":"mid"},"pestilent-edict":{"power":"multi","special":"corrosion,stun","design":"venom-stamp","roots":["feather","poison","wax"],"entry":"late"},"tidal-codex":{"power":"boost","special":"speed","design":"river-script","roots":["paper","thread","water"],"entry":"early"},"evermist-codex":{"power":"beam","special":"slow","design":"steam-folio","roots":["coal","paper","water"],"entry":"mid"},"blackwater-font":{"power":"area","special":"corrosion,slow","design":"venom-font","roots":["poison","water","wax"],"entry":"early"},"absolute-seal":{"power":"curse","special":"slow","design":"frost-seal","roots":["feather","water","wax"],"entry":"early"},"ashwing-sovereign":{"power":"artillery","special":"fixed,burn","design":"ash-kite","roots":["coal","feather","sand"],"entry":"mid"},"solar-bombard":{"power":"nuker","special":"burn","design":"solar-bombard","roots":["coal","sand","paper"],"entry":"late"},"solar-bombard-ascendant":{"power":"nuker","special":"burn","design":"solar-bombard","roots":["coal","sand","paper"],"entry":"late"},"solar-bombard-masterwork":{"power":"nuker","special":"burn","design":"solar-bombard","roots":["coal","sand","paper"],"entry":"late"},"solar-bombard-sovereign":{"power":"nuker","special":"burn","design":"solar-bombard","roots":["coal","sand","paper"],"entry":"late"},"puppet-master":{"power":"control","special":"possess","design":"puppet-master","roots":["poison","wax","thread"],"entry":"late"},"puppet-master-ascendant":{"power":"control","special":"possess","design":"puppet-master","roots":["poison","wax","thread"],"entry":"late"},"puppet-master-masterwork":{"power":"control","special":"possess","design":"puppet-master","roots":["poison","wax","thread"],"entry":"late"},"puppet-master-sovereign":{"power":"control","special":"possess","design":"puppet-master","roots":["poison","wax","thread"],"entry":"late"},"chronos-engine":{"power":"control","special":"rewind","design":"chronos-engine","roots":["sand","water","thread"],"entry":"late"},"chronos-engine-ascendant":{"power":"control","special":"rewind","design":"chronos-engine","roots":["sand","water","thread"],"entry":"late"},"chronos-engine-masterwork":{"power":"control","special":"rewind","design":"chronos-engine","roots":["sand","water","thread"],"entry":"late"},"chronos-engine-sovereign":{"power":"control","special":"rewind","design":"chronos-engine","roots":["sand","water","thread"],"entry":"late"},"patient-zero":{"power":"chain","special":"corrosion,contagion","design":"patient-zero","roots":["poison","water","thread"],"entry":"mid"},"patient-zero-ascendant":{"power":"chain","special":"corrosion,contagion","design":"patient-zero","roots":["poison","water","thread"],"entry":"mid"},"patient-zero-masterwork":{"power":"chain","special":"corrosion,contagion","design":"patient-zero","roots":["poison","water","thread"],"entry":"mid"},"patient-zero-sovereign":{"power":"chain","special":"corrosion,contagion","design":"patient-zero","roots":["poison","water","thread"],"entry":"mid"},"stasis-sanctuary":{"power":"control","special":"freeze","design":"stasis-sanctuary","roots":["paper","wax","water"],"entry":"mid"},"stasis-sanctuary-ascendant":{"power":"control","special":"freeze","design":"stasis-sanctuary","roots":["paper","wax","water"],"entry":"mid"},"stasis-sanctuary-masterwork":{"power":"control","special":"freeze","design":"stasis-sanctuary","roots":["paper","wax","water"],"entry":"mid"},"stasis-sanctuary-sovereign":{"power":"control","special":"freeze","design":"stasis-sanctuary","roots":["paper","wax","water"],"entry":"mid"},"tempest-engine":{"power":"directional","special":"burn,slow","design":"tempest-engine","roots":["coal","water","feather"],"entry":"late"},"tempest-engine-ascendant":{"power":"directional","special":"burn,slow","design":"tempest-engine","roots":["coal","water","feather"],"entry":"late"},"tempest-engine-masterwork":{"power":"directional","special":"burn,slow","design":"tempest-engine","roots":["coal","water","feather"],"entry":"late"},"tempest-engine-sovereign":{"power":"directional","special":"burn,slow","design":"tempest-engine","roots":["coal","water","feather"],"entry":"late"},"sealbolt-ballista":{"power":"piercing","special":"","design":"sealbolt-ballista","roots":["paper","wax","feather"],"entry":"early"},"sealbolt-ballista-ascendant":{"power":"piercing","special":"","design":"sealbolt-ballista","roots":["paper","wax","feather"],"entry":"early"},"sealbolt-ballista-masterwork":{"power":"piercing","special":"","design":"sealbolt-ballista","roots":["paper","wax","feather"],"entry":"early"},"sealbolt-ballista-sovereign":{"power":"piercing","special":"","design":"sealbolt-ballista","roots":["paper","wax","feather"],"entry":"early"},"silk-sluice":{"power":"beam","special":"slow","design":"silk-sluice","roots":["wax","thread","water"],"entry":"early"},"silk-sluice-ascendant":{"power":"beam","special":"slow","design":"silk-sluice","roots":["wax","thread","water"],"entry":"early"},"silk-sluice-masterwork":{"power":"beam","special":"slow","design":"silk-sluice","roots":["wax","thread","water"],"entry":"early"},"silk-sluice-sovereign":{"power":"beam","special":"slow","design":"silk-sluice","roots":["wax","thread","water"],"entry":"early"},"incandescent-loom":{"power":"beam","special":"burn","design":"incandescent-loom","roots":["thread","coal","sand"],"entry":"mid"},"incandescent-loom-ascendant":{"power":"beam","special":"burn","design":"incandescent-loom","roots":["thread","coal","sand"],"entry":"mid"},"incandescent-loom-masterwork":{"power":"beam","special":"burn","design":"incandescent-loom","roots":["thread","coal","sand"],"entry":"mid"},"incandescent-loom-sovereign":{"power":"beam","special":"burn","design":"incandescent-loom","roots":["thread","coal","sand"],"entry":"mid"},"suture-quill":{"power":"chain","special":"corrosion","design":"suture-quill","roots":["paper","poison","thread"],"entry":"early"},"suture-quill-ascendant":{"power":"chain","special":"corrosion","design":"suture-quill","roots":["paper","poison","thread"],"entry":"early"},"suture-quill-masterwork":{"power":"chain","special":"corrosion","design":"suture-quill","roots":["paper","poison","thread"],"entry":"early"},"suture-quill-sovereign":{"power":"chain","special":"corrosion","design":"suture-quill","roots":["paper","poison","thread"],"entry":"early"},"skipping-droplet":{"power":"chain","special":"corrosion","design":"skipping-droplet","roots":["poison","water","feather"],"entry":"early"},"skipping-droplet-ascendant":{"power":"chain","special":"corrosion","design":"skipping-droplet","roots":["poison","water","feather"],"entry":"early"},"skipping-droplet-masterwork":{"power":"chain","special":"corrosion","design":"skipping-droplet","roots":["poison","water","feather"],"entry":"early"},"skipping-droplet-sovereign":{"power":"chain","special":"corrosion","design":"skipping-droplet","roots":["poison","water","feather"],"entry":"early"},"steam-coil":{"power":"chain","special":"slow","design":"steam-coil","roots":["thread","coal","water"],"entry":"early"},"steam-coil-ascendant":{"power":"chain","special":"slow","design":"steam-coil","roots":["thread","coal","water"],"entry":"early"},"steam-coil-masterwork":{"power":"chain","special":"slow","design":"steam-coil","roots":["thread","coal","water"],"entry":"early"},"steam-coil-sovereign":{"power":"chain","special":"slow","design":"steam-coil","roots":["thread","coal","water"],"entry":"early"},"venom-ricochet":{"power":"chain","special":"corrosion","design":"venom-ricochet","roots":["poison","sand","feather"],"entry":"mid"},"venom-ricochet-ascendant":{"power":"chain","special":"corrosion","design":"venom-ricochet","roots":["poison","sand","feather"],"entry":"mid"},"venom-ricochet-masterwork":{"power":"chain","special":"corrosion","design":"venom-ricochet","roots":["poison","sand","feather"],"entry":"mid"},"venom-ricochet-sovereign":{"power":"chain","special":"corrosion","design":"venom-ricochet","roots":["poison","sand","feather"],"entry":"mid"},"blot-garden":{"power":"area","special":"corrosion","design":"blot-garden","roots":["paper","poison","water"],"entry":"early"},"blot-garden-ascendant":{"power":"area","special":"corrosion","design":"blot-garden","roots":["paper","poison","water"],"entry":"early"},"blot-garden-masterwork":{"power":"area","special":"corrosion","design":"blot-garden","roots":["paper","poison","water"],"entry":"early"},"blot-garden-sovereign":{"power":"area","special":"corrosion","design":"blot-garden","roots":["paper","poison","water"],"entry":"early"},"kiln-mortar":{"power":"artillery","special":"burn","design":"kiln-mortar","roots":["wax","coal","sand"],"entry":"early"},"kiln-mortar-ascendant":{"power":"artillery","special":"burn","design":"kiln-mortar","roots":["wax","coal","sand"],"entry":"early"},"kiln-mortar-masterwork":{"power":"artillery","special":"burn","design":"kiln-mortar","roots":["wax","coal","sand"],"entry":"early"},"kiln-mortar-sovereign":{"power":"artillery","special":"burn","design":"kiln-mortar","roots":["wax","coal","sand"],"entry":"early"},"signal-rocket":{"power":"splash","special":"burn","design":"signal-rocket","roots":["wax","coal","feather"],"entry":"early"},"signal-rocket-ascendant":{"power":"splash","special":"burn","design":"signal-rocket","roots":["wax","coal","feather"],"entry":"early"},"signal-rocket-masterwork":{"power":"splash","special":"burn","design":"signal-rocket","roots":["wax","coal","feather"],"entry":"early"},"signal-rocket-sovereign":{"power":"splash","special":"burn","design":"signal-rocket","roots":["wax","coal","feather"],"entry":"early"},"tide-stamp":{"power":"pulse","special":"slow","design":"tide-stamp","roots":["wax","water","sand"],"entry":"early"},"tide-stamp-ascendant":{"power":"pulse","special":"slow","design":"tide-stamp","roots":["wax","water","sand"],"entry":"early"},"tide-stamp-masterwork":{"power":"pulse","special":"slow","design":"tide-stamp","roots":["wax","water","sand"],"entry":"early"},"tide-stamp-sovereign":{"power":"pulse","special":"slow","design":"tide-stamp","roots":["wax","water","sand"],"entry":"early"},"spore-rocket":{"power":"splash","special":"corrosion","design":"spore-rocket","roots":["poison","coal","feather"],"entry":"early"},"spore-rocket-ascendant":{"power":"splash","special":"corrosion","design":"spore-rocket","roots":["poison","coal","feather"],"entry":"early"},"spore-rocket-masterwork":{"power":"splash","special":"corrosion","design":"spore-rocket","roots":["poison","coal","feather"],"entry":"early"},"spore-rocket-sovereign":{"power":"splash","special":"corrosion","design":"spore-rocket","roots":["poison","coal","feather"],"entry":"early"},"silt-snare":{"power":"splash","special":"","design":"silt-snare","roots":["paper","sand","feather"],"entry":"early"},"silt-snare-ascendant":{"power":"splash","special":"","design":"silt-snare","roots":["paper","sand","feather"],"entry":"early"},"silt-snare-masterwork":{"power":"splash","special":"","design":"silt-snare","roots":["paper","sand","feather"],"entry":"early"},"silt-snare-sovereign":{"power":"splash","special":"","design":"silt-snare","roots":["paper","sand","feather"],"entry":"early"},"solar-codex":{"power":"boost","special":"power","design":"solar-codex","roots":["paper","thread","coal"],"entry":"early"},"solar-codex-ascendant":{"power":"boost","special":"power","design":"solar-codex","roots":["paper","thread","coal"],"entry":"early"},"solar-codex-masterwork":{"power":"boost","special":"power","design":"solar-codex","roots":["paper","thread","coal"],"entry":"early"},"solar-codex-sovereign":{"power":"boost","special":"power","design":"solar-codex","roots":["paper","thread","coal"],"entry":"early"},"overcharge-spindle":{"power":"boost","special":"overcharge","design":"overcharge-spindle","roots":["thread","coal","feather"],"entry":"mid"},"overcharge-spindle-ascendant":{"power":"boost","special":"overcharge","design":"overcharge-spindle","roots":["thread","coal","feather"],"entry":"mid"},"overcharge-spindle-masterwork":{"power":"boost","special":"overcharge","design":"overcharge-spindle","roots":["thread","coal","feather"],"entry":"mid"},"overcharge-spindle-sovereign":{"power":"boost","special":"overcharge","design":"overcharge-spindle","roots":["thread","coal","feather"],"entry":"mid"},"fortune-seal":{"power":"boost","special":"critical","design":"fortune-seal","roots":["wax","thread","feather"],"entry":"mid"},"fortune-seal-ascendant":{"power":"boost","special":"critical","design":"fortune-seal","roots":["wax","thread","feather"],"entry":"mid"},"fortune-seal-masterwork":{"power":"boost","special":"critical","design":"fortune-seal","roots":["wax","thread","feather"],"entry":"mid"},"fortune-seal-sovereign":{"power":"boost","special":"critical","design":"fortune-seal","roots":["wax","thread","feather"],"entry":"mid"},"far-reaching-quill":{"power":"boost","special":"range","design":"far-reaching-quill","roots":["paper","water","feather"],"entry":"early"},"far-reaching-quill-ascendant":{"power":"boost","special":"range","design":"far-reaching-quill","roots":["paper","water","feather"],"entry":"early"},"far-reaching-quill-masterwork":{"power":"boost","special":"range","design":"far-reaching-quill","roots":["paper","water","feather"],"entry":"early"},"far-reaching-quill-sovereign":{"power":"boost","special":"range","design":"far-reaching-quill","roots":["paper","water","feather"],"entry":"early"},"catalytic-reactor":{"power":"boost","special":"power","design":"catalytic-reactor","roots":["poison","coal","sand"],"entry":"early"},"catalytic-reactor-ascendant":{"power":"boost","special":"power","design":"catalytic-reactor","roots":["poison","coal","sand"],"entry":"early"},"catalytic-reactor-masterwork":{"power":"boost","special":"power","design":"catalytic-reactor","roots":["poison","coal","sand"],"entry":"early"},"catalytic-reactor-sovereign":{"power":"boost","special":"power","design":"catalytic-reactor","roots":["poison","coal","sand"],"entry":"early"},"enduring-script":{"power":"boost","special":"power","design":"enduring-script","roots":["paper","poison","sand"],"entry":"early"},"enduring-script-ascendant":{"power":"boost","special":"power","design":"enduring-script","roots":["paper","poison","sand"],"entry":"early"},"enduring-script-masterwork":{"power":"boost","special":"power","design":"enduring-script","roots":["paper","poison","sand"],"entry":"early"},"enduring-script-sovereign":{"power":"boost","special":"power","design":"enduring-script","roots":["paper","poison","sand"],"entry":"early"},"mark-of-ruin":{"power":"curse","special":"vulnerability","design":"mark-of-ruin","roots":["poison","wax","sand"],"entry":"early"},"mark-of-ruin-ascendant":{"power":"curse","special":"vulnerability","design":"mark-of-ruin","roots":["poison","wax","sand"],"entry":"early"},"mark-of-ruin-masterwork":{"power":"curse","special":"vulnerability","design":"mark-of-ruin","roots":["poison","wax","sand"],"entry":"early"},"mark-of-ruin-sovereign":{"power":"curse","special":"vulnerability","design":"mark-of-ruin","roots":["poison","wax","sand"],"entry":"early"},"binding-testament":{"power":"curse","special":"erosion","design":"binding-testament","roots":["paper","thread","sand"],"entry":"early"},"binding-testament-ascendant":{"power":"curse","special":"erosion","design":"binding-testament","roots":["paper","thread","sand"],"entry":"early"},"binding-testament-masterwork":{"power":"curse","special":"erosion","design":"binding-testament","roots":["paper","thread","sand"],"entry":"early"},"binding-testament-sovereign":{"power":"curse","special":"erosion","design":"binding-testament","roots":["paper","thread","sand"],"entry":"early"},"miasma-crucible":{"power":"area","special":"corrosion","design":"miasma-crucible","roots":["poison","coal","water"],"entry":"early"},"miasma-crucible-ascendant":{"power":"area","special":"corrosion","design":"miasma-crucible","roots":["poison","coal","water"],"entry":"early"},"miasma-crucible-masterwork":{"power":"area","special":"corrosion","design":"miasma-crucible","roots":["poison","coal","water"],"entry":"early"},"miasma-crucible-sovereign":{"power":"area","special":"corrosion","design":"miasma-crucible","roots":["poison","coal","water"],"entry":"early"},"tension-clock":{"power":"boost","special":"speed","design":"tension-clock","roots":["wax","thread","sand"],"entry":"early"},"tension-clock-ascendant":{"power":"boost","special":"speed","design":"tension-clock","roots":["wax","thread","sand"],"entry":"early"},"tension-clock-masterwork":{"power":"boost","special":"speed","design":"tension-clock","roots":["wax","thread","sand"],"entry":"early"},"tension-clock-sovereign":{"power":"boost","special":"speed","design":"tension-clock","roots":["wax","thread","sand"],"entry":"early"},"dune-harrier":{"power":"anti-air","special":"","design":"dune-harrier","roots":["wax","sand","feather"],"entry":"early"},"dune-harrier-ascendant":{"power":"anti-air","special":"","design":"dune-harrier","roots":["wax","sand","feather"],"entry":"early"},"dune-harrier-masterwork":{"power":"anti-air","special":"","design":"dune-harrier","roots":["wax","sand","feather"],"entry":"early"},"dune-harrier-sovereign":{"power":"anti-air","special":"","design":"dune-harrier","roots":["wax","sand","feather"],"entry":"early"}};

export const POWER_LABELS=Object.freeze({single:"Single-target",multi:"Multi-target",splash:"Splash",piercing:"Piercing",chain:"Chain",beam:"Beam",area:"Area field",pulse:"Pulse",directional:"Directional",trap:"Trap",artillery:"Artillery",nuker:"Nuker",executioner:"Executioner",summoner:"Summoner","anti-air":"Anti-air",control:"Control",curse:"Curse",boost:"Boost",vision:"Vision"});
const basePower={paper:"piercing",poison:"single",wax:"control",thread:"multi",coal:"splash",water:"pulse",sand:"area",feather:"single",copper:"chain",gold:"single"};
const AIR_ROOTS=new Set(["paper","thread","coal","feather"]);
const VISION_ROOTS=new Set(["paper","coal","water","sand","gold"]);
const utilityPower=p=>p==="boost"||p==="curse"||p==="vision";
function powerInfo(power,special,roots,stage,budget,interval,root,design,entry){
 const abilities=special.split(",").filter(Boolean),s=Math.max(1,stage);
 const fixed=abilities.includes("fixed")||design==="meridian-mortar"||design==="ash-kite";
 const radius=power==="area"?1.85+s*.19:power==="pulse"?2.25+s*.20:power==="nuker"?2.1+s*.24:power==="artillery"?1.1+s*.20:power==="trap"?.85+s*.11:1.1;
 const delay=design==="tempest-engine"?.25:power==="nuker"?Math.max(8,15-s):power==="artillery"?Math.max(3,6-s*.5):power==="trap"?3.5:power==="summoner"?3:power==="beam"||power==="area"?.25:interval;
 const multiplier=({multi:.65,piercing:.85,chain:.8,beam:.8,area:.40,pulse:.55,directional:.60,splash:.8,trap:.85,artillery:.9,nuker:1.05,executioner:.65,summoner:.9,"anti-air":1.5,control:.4})[power]??1;
 return {power,powerLabel:POWER_LABELS[power]??power,special,damageRoots:roots,design,entry,activation:fixed?"fixed":power==="area"||power==="beam"?"continuous":power==="boost"||power==="vision"?"passive":power==="trap"?"triggered":power==="summoner"?"autonomous":power==="nuker"?"charged":"targeted",air:power==="anti-air"||(!["trap","area","artillery","pulse"].includes(power)&&roots.some(r=>AIR_ROOTS.has(r))),ground:power!=="anti-air",detection:power==="vision"?4+s*.45:stage>0&&roots.some(r=>VISION_ROOTS.has(r))?.0:0,effectRadius:radius,budgetDps:budget,interval:delay,damage:utilityPower(power)?0:Number((budget*delay*multiplier).toFixed(2)),utility:[.12,.18,.25,.35][s-1],targetLimit:Math.min(7,2+s),fixed};
}
for(const m of Object.values(MATERIALS)){
 const {grade,interval,root}=m;
 // Refinement preserves ingredient investment without turning a single scroll into a carry.

 const budget=({paper:6.5,poison:4,wax:5,thread:5,coal:5,water:5,sand:4,feather:7,copper:4.6,gold:6.8})[root]+(grade-1)*.5;
 Object.assign(m,powerInfo(basePower[root],m.abilities.join(","),[root],0,budget,interval,root,root,"early"));
 if(root==="copper")m.air=true;
 m.basePieces=2**(grade-1);m.bindValue=m.basePieces;
 m.damage=Number((budget*m.interval).toFixed(2));
 m.range=root==="sand"?1.9+grade*.07:m.range;
 m.targetLimit=root==="paper"?3:root==="thread"?2:root==="sand"?5:4;
 m.detection=VISION_ROOTS.has(root)?1.35+grade*.18:0;
 m.rarity="Common";
 m.utility=.10+grade*.025;
}

// A grade VI scroll represents 32 grade I pieces. Count each consumed copy,
// including repeated branches. Combat bonuses never become ingredient value.
function costOf(parents){
 return parents.reduce((n,p)=>n+p.basePieces,0);
}
function craftBudget(pieces,stage){
 return 6+5.6*pieces+4*(stage-1);
}
function supportStrength(power,stage,pieces){
 const base=power==="curse"?[0,.135,.188,.255,.31]:[0,.085,.135,.195,.26];
 return base[stage]+.008*Math.sqrt(pieces);
}
appendMetalRecipes(rows,POWER_PROFILES,ROOTS);
const known={...MATERIALS};
// Resolve every lower bind before a recipe can draw from a different family.
export const RECIPES=rows.sort((a,b)=>a[5]-b[5]).map(([name,input,root,ability,family,stage])=>{
 const ingredients=input.split(",").map(decode),parents=ingredients.map(t=>known[t]),abilities=ability.split(",").filter(Boolean);
 if(ingredients.length!==3||parents.some(p=>!p))throw Error("Invalid three-piece recipe "+name);
 const interval=ROOTS[root][5]*(stage===4?.85:1),p=POWER_PROFILES[slug(name)];
 const basePieces=costOf(parents),budget=craftBudget(basePieces,stage);
 const breadth=new Set(parents.flatMap(v=>v.damageRoots)).size;
 const effect=abilities.includes("chain")?"chain":abilities.includes("burn")?"ember":abilities.includes("corrosion")?"ink":abilities.includes("slow")?"slow":"dart";
 const stats=powerInfo(p?.power??"single",p?.special??ability,p?.roots??[root],stage,budget,interval,root,p?.design??slug(name),p?.entry??"early");
 // Preserve targeting by design, but use the actual ingredients for elemental immunities.
 stats.basePieces=basePieces;
 stats.rarity=({2:"Uncommon",3:"Rare",4:"Super rare"})[breadth];
 stats.damageRoots=[...new Set(parents.flatMap(parent=>parent.damageRoots))];
 const r={id:slug(name),name,ingredients,a:ingredients[0],b:ingredients[1],root,stage,family,abilities:[...new Set([...abilities,...(p?.special??"").split(",").filter(x=>["burn","corrosion","slow","freeze","stun","erosion","link"].includes(x))])],range:Math.min(5.4,Math.max(...parents.map(p=>p.range))+.15),effect,color:ROOTS[root][2],crafted:true,accent:parents[1].color,...stats};
 const metal=metals.find(([n])=>metalId(n)===r.design);
 const legacy={"terracotta-guardian":"guard","drowned-manuscript":"raise","bastion-crest":"seal","gale-kite":"gust","glyph-loom":"relay","flame-seal":"pyre","hex-press":"spikes","storm-loom":"fence"}[r.id];
 if(legacy){r.artifact=legacy;r.rule=metals.find(m=>m[5]===legacy)[6];}
 if(metal){
   if(["redeemer","reliquary","arc-pylon","storm-basin"].includes(r.design))r.air=true;
   r.accent=parents[2].color;r.artifact=metal[5];r.rule=metal[6];
   // Reserve part of the attack budget for the secondary skill.
   r.damage*=.86+.035*(stage-1);
 }
 if(stage===1)r.entry=ingredients.some(i=>MATERIALS[i]?.grade>=3)?"late":ingredients.some(i=>MATERIALS[i]?.grade>=2)?"mid":"early";else r.entry=parents[0].entry??r.entry;
 // Even continuous area attacks clear the Common ceiling before secondary effects.
 if(r.damage>0)r.damage=Math.max(r.damage,13.65*r.interval);
 if(stats.power==="artillery")r.range=Math.max(r.range,5);
 if(stats.power==="control"&&/possess|rewind|freeze/.test(stats.special))r.damage=0;
 if(stats.power==="curse")r.range=2.6+stage*.30;
 if(stats.power==="boost"){
   r.range=0;r.globalBoost=true;
   // The parent already requires both scrolls. Reserve the higher grade first,
   // then allow either scroll to supply the lower-grade catalyst.
   if(stage===2){
     const [parent,...parts]=ingredients;
     parts.sort((a,b)=>MATERIALS[b].grade-MATERIALS[a].grade);
     r.ingredients=[parent,...parts];r.b=parts[0];
     r.alternate=gradeType(MATERIALS[parts[0]].root,MATERIALS[parts[1]].grade);
   }
 }
 if(utilityPower(r.power))r.utility=supportStrength(r.power,stage,basePieces);
 if(r.power==="control")r.interval/=1+.035*Math.sqrt(basePieces)+.07*(stage-1);
 // Dedicated advanced detection on the range-boost branch; basic detection is universal.
 if(p?.design==="far-reaching-quill"&&stage>=3)r.detection=4+stage*.4;
 // A mixed damage tower keeps one on-hit effect from a secondary family.
 if(r.damage>0&&stage>=3){
   const inherited=parents.slice(1).filter(p=>p.crafted&&p.design!==r.design)
     .flatMap(p=>p.abilities).find(a=>["burn","corrosion","slow","link","erosion"].includes(a)&&!r.abilities.includes(a));
   if(inherited)r.abilities.push(inherited);
 }
 if(["black-testament","infernal-loom","crimson-weave"].includes(r.id))r.brand=.12;
 if(["puppet-master-masterwork","puppet-master-sovereign"].includes(r.id))r.puppetArc=true;
 known[r.id]=r;return r;
});
const expanded=metalAtlases.map(set=>{
 const {key,name,depth,family,pair,catalyst,text}=set;
 const first=metalId(family[0])+["","","-ascendant","-masterwork"][depth];
 const second=RECIPES.find(r=>isStarterOffence(r)&&r.damageRoots.length===2&&r.damageRoots.every(root=>pair.includes(ROOTS[root][1])));
 return [key,name,[first,second.id,decode(catalyst+depth)],6,text,set];
});
for(const [index,[key,name,ingredients,period,ability,set]] of [...atlasSkills,...expanded].entries()){
 const [parent,b,c]=ingredients.map(id=>known[id]);
 const id="signature-"+key.toLowerCase(),stage=parent.stage+1;
 const entry=["","","early","mid","late"][stage];
 const basePieces=costOf([parent,b,c]);
 const budgetDps=craftBudget(basePieces,stage);
 const utility=supportStrength(parent.power,stage,basePieces)+.02;
 const sig={key,index,period,text:period+"s · "+ability};
 if(set)Object.assign(sig,{pattern:set.pattern,mark:set.mark,extra:set.extra});
 const r={...parent,id,name,stage,entry,sig,rarity:"Exclusive",ingredients,a:ingredients[0],b:ingredients[1],
   basePieces,budgetDps,utility,damage:parent.damage?Number((parent.damage*budgetDps/parent.budgetDps).toFixed(2)):0,
   interval:parent.power==="control"?parent.interval*.88:parent.interval,
   targetLimit:parent.targetLimit+1,range:parent.range?parent.range+.15:0,
   effectRadius:parent.effectRadius+.12,
   damageRoots:[...new Set([parent,b,c].flatMap(p=>p.damageRoots))]};
 delete r.alternate;
 known[id]=r;
 RECIPES.push(r);
}
// Re-bind the two supporting families alongside the completed primary tower.
// This keeps the scroll requirements of the original branch.
function ascend(parent,b,c,name){
 const ingredients=[parent.id,b,c],stage=parent.stage+1,id=slug(name);
 const basePieces=costOf(ingredients.map(k=>known[k])),budgetDps=craftBudget(basePieces,stage);
 const r={...parent,name,id,ingredients,a:parent.id,b,stage,basePieces,budgetDps,entry:"late",
  damage:parent.damage*budgetDps/parent.budgetDps,
  range:parent.range?parent.range+.15:0,interval:parent.interval*(parent.power==="control"?.86:1)};
 if(utilityPower(parent.power))r.utility=parent.utility+.055;
 known[id]=r;RECIPES.push(r);
}
ascend(known["sunwing-guardian"],"whisper-crane","cinder-kite","Dawnfire Phoenix");
for(const p of RECIPES.filter(r=>r.stage===4&&!r.sig)){
 const [,b,c]=p.ingredients;
 ascend(p,p.design==="puppet-master"?"incandescent-loom-ascendant":b,c,({"puppet-master":"The Puppet Sovereign","phoenix-fold":"The Undying Sun","chronos-engine":"The Last Hour","steam-coil":"Storm Crown","tempest-engine":"Eye of the Tempest","living-manuscript":"The Living Library","patient-zero":"The Pale Host","ash-kite":"Skyfire Armada"})[p.design]??p.name+" Prime");
}
for(const r of RECIPES){
 const list=commands(r);
 if(r.stage===5&&r.design==="puppet-master"){
  list[1]={...list[1],label:"Coordinated discharge",hint:list[1].hint+" Hits from three different towers trigger a lightning strike once per second."};
 }
 for(const id of r.ingredients)for(const c of known[id].commands??[])if(!list.some(x=>x.key===c.key))list.push(c);
 if(list.length)r.commands=list;
}
export const REFINEMENTS=Object.keys(ROOTS).flatMap(root=>[1,2,3,4,5].map(g=>{const a=gradeType(root,g),id=gradeType(root,g+1);return {...MATERIALS[id],id,a,b:a,ingredients:[a,a],refinement:true};}));
export const ALL_BINDINGS=[...REFINEMENTS,...RECIPES];
export const elementInfo=type=>known[type];
// A crafted tower is possible only if every leaf of its ingredient tree is in the loadout.
const requiredRoots=new Map();
export function recipeRoots(type){
 if(!requiredRoots.has(type)){
  const r=RECIPES.find(r=>r.id===type);
  requiredRoots.set(type,Object.freeze(r?[...new Set(r.ingredients.flatMap(recipeRoots))]:MATERIALS[type]?[MATERIALS[type].root]:[]));
 }
 return requiredRoots.get(type);
}
export function availableBindings(game){const roots=game.scrollRoots??SCROLL_ROOTS;return ALL_BINDINGS.filter(r=>recipeRoots(r.id).every(root=>roots.includes(root)));}
// Grade I ground-damage examples are accessible from the first chapter.
export function isStarterOffence(r){return !r.refinement&&r.stage===1&&r.ingredients.every(t=>MATERIALS[t]?.grade===1)&&r.damage>0&&r.ground&&!r.fixed&&!["boost","curse","vision","control","trap","summoner","executioner","nuker"].includes(r.power);}
// Diversify the
// suggested ingredients and include one refinement to teach the two-piece rule.
export function starterBindings(game,limit=3){
 const available=availableBindings(game).filter(r=>r.ingredients.every(t=>MATERIALS[t]?.grade===1));
 const pool=available.filter(isStarterOffence),chosen=[],covered=new Set();
 while(pool.length&&chosen.length<Math.max(0,limit-1)){
  pool.sort((a,b)=>recipeRoots(b.id).filter(r=>!covered.has(r)).length-recipeRoots(a.id).filter(r=>!covered.has(r)).length||a.name.localeCompare(b.name));
  const r=pool.shift();chosen.push(r);recipeRoots(r.id).forEach(root=>covered.add(root));
 }
 const refinements=available.filter(r=>r.refinement).sort((a,b)=>Number(covered.has(a.root))-Number(covered.has(b.root))||a.name.localeCompare(b.name));
 if(chosen.length<limit&&refinements.length)chosen.push(refinements.shift());
 for(const r of [...pool,...available.filter(r=>!r.refinement&&!isStarterOffence(r)),...refinements]){if(chosen.length>=limit)break;chosen.push(r);}
 return chosen;
}
export const keyOf = (x, z) => x + "," + z;
// Count each occurrence in the ordered route (waypoint joins are already deduplicated).
export function routePassCounts(route) {
  const counts=new Map();
  for(const p of route??[]){
    const key=keyOf(p.x,p.z);
    counts.set(key,(counts.get(key)??0)+1);
  }
  return counts;
}
export function inAttackRange(tower,x,z) {
  return tower.power!=="boost"&&Math.hypot(x-tower.x,z-tower.z)<=tower.range;
}
// Grid cells whose centers are within the same Euclidean radius used in combat.
export function rangeCells(tower) {
  if(!tower||!Number.isFinite(tower.range)||tower.range<0)return [];
  const cells=[];
  for(let x=0;x<SIZE;x++)for(let z=0;z<SIZE;z++){
    if((x!==tower.x||z!==tower.z)&&inAttackRange(tower,x,z))cells.push({x,z});
  }
  return cells;
}
export const inside = (x, z) => Number.isInteger(x) && Number.isInteger(z) && x >= 0 && z >= 0 && x < SIZE && z < SIZE;
// The two portal plazas each reserve four cells but remain walkable.
export function portalArea(x,z){
  if(!inside(x,z))return null;
  if(x<2&&z<2)return "Start";
  if(x>=SIZE-2&&z>=SIZE-2)return "Exit";
  return null;
}
export const protectedTile = (x, z) => !!portalArea(x,z)||STOPS.some(p => p.x === x && p.z === z);
// Corner coordinates remain the visual anchors; route endpoints may be any
// of the four protected plaza cells.
export function portalCells(name){
  if(name!=="Start"&&name!=="Exit")return [];
  const edge=name==="Start"?0:SIZE-2;
  return [{x:edge,z:edge},{x:edge+1,z:edge},{x:edge,z:edge+1},{x:edge+1,z:edge+1}];
}
const directions = [[1,0],[0,1],[-1,0],[0,-1]];
export function shortestPath(from, to, occupied) {
  const queue = [[from.x, from.z]], parents = new Map(), origin = keyOf(from.x,from.z);
  parents.set(origin, null);
  for (let head = 0; head < queue.length; head++) {
    const [x, z] = queue[head], here = keyOf(x,z);
    if (x === to.x && z === to.z) {
      const path = []; let current = here;
      while (current) {
        const [px,pz] = current.split(",").map(Number);
        path.push({x:px,z:pz}); current = parents.get(current);
      }
      return path.reverse();
    }
    for (const [dx,dz] of directions) {
      const nx=x+dx, nz=z+dz, next=keyOf(nx,nz);
      if (!inside(nx,nz) || occupied.has(next) || parents.has(next)) continue;
      parents.set(next,here); queue.push([nx,nz]);
    }
  }
  return null;
}
export function occupiedCells(game, extra = null) {
  const set = new Set(game.walls);
  for (const tower of game.towers) set.add(keyOf(tower.x,tower.z));
  for (const piece of game.placements) set.add(keyOf(piece.x,piece.z));
  if (extra) set.add(extra);
  return set;
}
// Choose the shortest legal leg over all possible cells of a portal.
// Ties are deterministic, so the preview and actual wave always agree.
function shortestPortalLeg(fromCells,toCells,blocked){
  let best=null;
  for(const from of fromCells)for(const to of toCells){
    if(blocked.has(keyOf(from.x,from.z))||blocked.has(keyOf(to.x,to.z)))continue;
    const path=shortestPath(from,to,blocked);
    if(path&&(!best||path.length<best.length))best=path;
  }
  return best;
}
export function calculateRoute(game, extra = null) {
  const occupied = occupiedCells(game, extra);
  const result = [];
  for (let i = 1; i < STOPS.length; i++) {
    // Numbered seals are protected from construction, but walkable on every leg.
    const segmentBlocks = new Set(occupied);
    // Only the first and last legs may use their respective portal plazas.
    for(let x=0;x<2;x++)for(let z=0;z<2;z++){
      if(i!==1)segmentBlocks.add(keyOf(x,z));
      if(i!==STOPS.length-1)segmentBlocks.add(keyOf(SIZE-1-x,SIZE-1-z));
    }
    const segment=i===1
      ?shortestPortalLeg(portalCells("Start"),[STOPS[i]],segmentBlocks)
      :i===STOPS.length-1
        ?shortestPortalLeg([STOPS[i-1]],portalCells("Exit"),segmentBlocks)
        :shortestPath(STOPS[i-1],STOPS[i],segmentBlocks);
    if (!segment) return null;
    result.push(...(i === 1 ? segment : segment.slice(1)));
  }
  return result;
}
// Waypoint order is based on the actual routed path, not geographic proximity.
export function checkpointIndices(route){
  let cursor=0;
  return STOPS.map(stop=>{
    const index=(route??[]).findIndex((p,i)=>i>=cursor&&(
      stop.name==="Start"||stop.name==="Exit"
        ?portalArea(p.x,p.z)===stop.name
        :p.x===stop.x&&p.z===stop.z));
    if(index>=0)cursor=index+1;
    return index;
  });
}
export function checkpointStates(game,indices=checkpointIndices(game.route)){
  const active=game.phase==="combat"||game.phase==="gameover";
  const progress=active?(game.waveFrontier??-1):-1;
  // Start is an entrance, not the next objective. Pulse seal I before the first spawn.
  const next=game.phase==="combat"?indices.findIndex((n,i)=>i>0&&n>=0&&n>progress):-1;
  return indices.map((n,i)=>active&&n>=0&&n<=progress?"reached":i===next?"focus":"dormant");
}
// Percentages interpolate between chapter milestones; all draws use injected RNG.
function progressionWeights(wave,rows){
  const w=Math.max(1,wave);
  for(let i=1;i<rows.length;i++){
    if(w<=rows[i][0]){
      const [a,...left]=rows[i-1],[b,...right]=rows[i];
      const t=(w-a)/(b-a);
      return left.map((v,j)=>v+(right[j]-v)*t);
    }
  }
  return rows.at(-1).slice(1);
}
function weightedIndex(weights,rng){
  let n=Math.max(0,Math.min(1-Number.EPSILON,rng()))*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<weights.length;i++){if(weights[i]>0&&n<weights[i])return i;n-=weights[i];}
  return weights.findLastIndex(v=>v>0);
}
export const MATERIAL_TIERS=GRADES.map((n,i)=>({id:"grade-"+(i+1),name:"Grade "+n,types:Object.keys(ROOTS).map(root=>gradeType(root,i+1))}));
const DRAW_CURVE=[[1,100,0,0,0,0,0],[5,75,25,0,0,0,0],[10,50,35,15,0,0,0],[20,28,28,25,14,5,0],[30,18,20,24,20,13,5],[40,12,15,20,23,20,10]];
export function materialOdds(wave,roots=SCROLL_ROOTS){const w=progressionWeights(wave,DRAW_CURVE);return MATERIAL_TIERS.map((t,i)=>({...t,types:t.types.filter(type=>roots.includes(MATERIALS[type].root)),chance:w[i]}));}
export function materialTier(type){return MATERIAL_TIERS.find(t=>t.types.includes(type));}
export function drawMaterial(wave,rng=Math.random,roots=SCROLL_ROOTS){
 if(!roots.length)throw Error("Choose scrolls before drawing.");
 const t=MATERIAL_TIERS[weightedIndex(progressionWeights(wave,DRAW_CURVE),rng)];
 const types=t.types.filter(type=>roots.includes(MATERIALS[type].root));
 return types[Math.max(0,Math.min(types.length-1,Math.floor(rng()*types.length)))];
}
function newHand(game, rng) {
  delete game.bindingHistory;
  game.waveFrontier=-1;
  for(const t of game.towers){if(!game.race){delete t.skillJobs;delete t.skillWait;}delete t.bindingSites;delete t.bindingWave;}
  // Only pre-existing tiles are removable this round, not the five new placements.
  game.olderTiles = new Set([...game.walls, ...game.towers.map(t=>keyOf(t.x,t.z))]);
  game.hand = Array.from({length:game.turbo||game.race?7:5}, () => drawMaterial(game.wave,rng,game.scrollRoots));
  prepareWavePlans(game,rng);
  game.used = [];
  game.placements = [];
  game.selectedHand = 0;
  game.selectedPlaced = null;
  game.selectedTowers = [];
  game.phase = "place";
  game.message = game.turbo||game.race?"Place seven, keep one.":isBossWave(game.wave)?"Boss chapter! Place all five elements, then keep one.":"Place all five elements, then keep one.";
}
export function createGame(rng = Math.random, roots = SCROLL_ROOTS, mode = "classic") {
  if(roots!==null&&roots!==SCROLL_ROOTS&&!validScrolls(roots))throw Error("Choose exactly five distinct scrolls.");
  const game = { race:mode==="race", turbo:mode==="turbo", nextId:0, scrollRoots:Object.freeze(roots===null?[]:[...roots]), wave:1, lives:MAX_PURITY, kills:0, phase:roots===null?"select":"place", walls:new Set(), towers:[], placements:[],
    enemies:[], shots:[], mobDeaths:[], mobEscapes:[], hand:[], used:[], selectedHand:0, selectedPlaced:null, selectedTowers:[],
    spawnClock:0, spawned:0, spawnTotal:0, spawnSequence:0, route:[], message:"", time:0 };
  game.route = calculateRoute(game);
  if(roots!==null)newHand(game,rng);
  else {game.olderTiles=new Set();game.message="Choose five scrolls.";}
  return game;
}
export function canBuildOnWall(game,x,z) {
  const key=keyOf(x,z);
  return game.phase==="place" && game.walls.has(key) && game.olderTiles?.has(key)
    && !game.towers.some(t=>t.x===x&&t.z===z) && !game.placements.some(t=>t.x===x&&t.z===z);
}
// All waves share the current maze. A creature midway through a leg may need
// its own approach to the next seal until it rejoins the common route.
function liveRoutes(game,route,blocks){
  if(!game.race||!game.activeWaves.length)return ()=>{};
  const indices=checkpointIndices(route),changes=[],cache=new Map();
  function leg(start,k){
    const key=k+":"+keyOf(start.x,start.z);
    if(cache.has(key))return cache.get(key);
    const blocked=new Set(blocks);
    if(k!==1)for(const p of portalCells("Start"))blocked.add(keyOf(p.x,p.z));
    const exit=k===STOPS.length-1;
    if(!exit)for(const p of portalCells("Exit"))blocked.add(keyOf(p.x,p.z));
    const path=exit?shortestPortalLeg([start],portalCells("Exit"),blocked):shortestPath(start,STOPS[k],blocked);
    const result=path&&!exit?path.concat(route.slice(indices[k]+1)):path;
    cache.set(key,result);
    return result;
  }
  for(const e of game.enemies){
    const old=e.liveRoute??game.activeWaves.find(w=>w.wave===e.wave)?.route??game.route;
    if(e.flying){changes.push(()=>{e.liveRoute=old;});continue;}
    const stops=checkpointIndices(old);
    const k=stops.findIndex((v,i)=>i>0&&v>e.progress);
    if(k<0)continue;
    const c=e.crossing;
    let i=Math.floor(e.progress),fraction=e.progress-i;
    let prefix=old.slice(0,i+1),a=old[i],b=old[i+1];
    if(c){
      // Finish an airborne jump at its real landing, including shortcuts.
      const landing={x:old[c.i].x+c.dx,z:old[c.i].z+c.dz};
      if(blocks.has(keyOf(landing.x,landing.z)))return null;
      const tail=leg(landing,k);
      if(!tail)return null;
      const path=old.slice(0,c.j).concat(tail);
      changes.push(()=>{e.liveRoute=path;delete c.walk;e.rewindFloor=c.j;});
      continue;
    }
    if(e.walk){
      const w=e.walk,n=Math.floor(w.done);
      a={x:w.x+n*w.dx,z:w.z+n*w.dz};
      b={x:a.x+w.dx,z:a.z+w.dz};
      prefix=old.slice(0,w.start).concat(a);
      fraction=w.done-n;
    }
    const free=p=>p&&!blocks.has(keyOf(p.x,p.z));
    const ahead=fraction>0&&free(b)?leg(b,k):null;
    const back=free(a)?leg(a,k):null;
    if(!ahead&&!back)return null;
    // Maintain the fractional world position even if the new wall forces a U-turn.
    let path,progress=prefix.length-1+fraction;
    if(!fraction)path=prefix.slice(0,-1).concat(back);
    else if(ahead&&(!back||ahead.length+1-fraction<=back.length+fraction)){
      path=prefix.concat(ahead);
    }else{
      path=prefix.concat(b,back);
      progress=prefix.length+1-fraction;
    }
    let floor=0;
    for(let j=0;j<=Math.ceil(progress);j++)if(!free(path[j]))floor=j+1;
    changes.push(()=>{
      e.liveRoute=path;e.progress=progress;e.rewindFloor=Math.min(floor,progress);
      delete e.walk;
    });
  }
  return ()=>{
    for(const apply of changes)apply();
    for(const wave of game.activeWaves){wave.route=route;wave.blocks=blocks;}
  };
}

export function placeElement(game, x, z, handIndex) {
  if (game.phase !== "place") return "Finish the current phase first.";
  if (!inside(x,z) || protectedTile(x,z)) return "That tile is a protected seal, ink pool or parchment.";
  if (game.used.includes(handIndex) || !game.hand[handIndex]) return "Select an unused Atlas element.";
  const replacingWall=canBuildOnWall(game,x,z);
  if (occupiedCells(game).has(keyOf(x,z))&&!replacingWall) return "This tile is occupied.";
  if(game.race && game.enemies.some(e=>Math.round(e.x)===x&&Math.round(e.z)===z))return "Occupied by an enemy.";

  const route=calculateRoute(game,keyOf(x,z));
  if (!route) return "That placement blocks a required checkpoint route.";
  const applyRoutes=liveRoutes(game,route,occupiedCells(game,keyOf(x,z)));
  if(!applyRoutes)return "This would trap a creature before its next seal.";
  applyRoutes();
  const type=game.hand[handIndex],info=elementInfo(type);
  const piece={...info,id:++game.nextId,x,z,type,cooldown:0};
  if(replacingWall){game.walls.delete(keyOf(x,z));game.olderTiles.delete(keyOf(x,z));}
  game.placements.push(piece);
  game.used.push(handIndex);
  game.route=route;
  game.selectedHand = game.hand.findIndex((_,i)=>!game.used.includes(i));
  if (game.used.length===game.hand.length) {
    game.phase="choose";
    game.message=game.turbo||game.race?"Choose one defender or bind first.":"All five placed. Bind compatible pieces or choose one new defender to keep.";
  } else {
    game.message=(game.hand.length-game.used.length)+" placements remaining.";
  }
  return null;
}
// This reservation is independent of the selection used by Bind and Move.
export function keepElement(game, pieceId) {
  if (game.phase !== "choose") return "Finish placement first.";
  const chosen=game.placements.find(p=>p.id===pieceId);
  if (!chosen) return "Select a new piece or crafted keeper candidate.";
  const keep=new Set([pieceId]);

  for (const piece of game.placements) {
    if (keep.has(piece.id)) {
      const base=piece.crafted?piece:MATERIALS[piece.type];
      const kept={...base,...piece,name:base.name,cooldown:0};delete kept.mixedKeeper;game.towers.push(kept);
    } else game.walls.add(keyOf(piece.x,piece.z));
  }
  game.placements=[];
  game.phase="ready";
  game.selectedPlaced=null;
  game.selectedTowers=[];
  game.route=calculateRoute(game);
  game.message="Element kept. Bind compatible defenders or Seal the Page.";
  return null;
}
export function canDemolish(game,x,z) {
  const key=keyOf(x,z);
  return ["place","choose","ready"].includes(game.phase)
    && inside(x,z) && !protectedTile(x,z)
    && game.olderTiles?.has(key)
    && (game.walls.has(key)||game.towers.some(t=>t.x===x&&t.z===z));
}
export function demolishTile(game,x,z) {
  if(!canDemolish(game,x,z))return "Only older barriers and defenders can be removed during building.";
  const key=keyOf(x,z);
  const oldTower=game.towers.find(t=>t.x===x&&t.z===z);
  game.walls.delete(key);
  if(oldTower){
    game.towers=game.towers.filter(t=>t.id!==oldTower.id);
    game.selectedTowers=game.selectedTowers.filter(id=>id!==oldTower.id);
  }
  game.olderTiles.delete(key);
  game.route=calculateRoute(game);
  liveRoutes(game,game.route,occupiedCells(game))?.();
  game.message=(oldTower?oldTower.name:"Paper barrier")+" removed.";
  return null;
}
export function bindingPool(game){return ["place","choose","ready"].includes(game.phase)?[...game.towers,...game.placements]:[];}
// Crafted material grades are minimum requirements; refinements and crafted components remain exact.
export function ingredientMatches(recipe,required,actual){
 if(required===actual)return true;
 if(recipe.refinement)return false;
 const a=MATERIALS[required],b=MATERIALS[actual];
 return !!a&&!!b&&(a.root===b.root||(!!recipe.alternate&&required===recipe.ingredients[2]&&b.root===MATERIALS[recipe.alternate].root))&&b.grade>=a.grade;
}
export function recipeAccepts(recipe,type){return recipe.ingredients.some(i=>ingredientMatches(recipe,i,type));}
function removeIngredient(recipe,left,type){const i=left.findIndex(x=>ingredientMatches(recipe,x,type));if(i<0)return false;left.splice(i,1);return true;}
function match(recipe,pool,required=[]){const remaining=[...recipe.ingredients],used=[];
 for(const t of required){if(used.some(x=>x.id===t.id)||!removeIngredient(recipe,remaining,t.type))return null;used.push(t);}
 for(const type of remaining){const t=pool.filter(x=>ingredientMatches(recipe,type,x.type)&&!used.some(y=>y.id===x.id)).sort((a,b)=>(MATERIALS[a.type]?.grade??0)-(MATERIALS[b.type]?.grade??0))[0];if(!t)return null;used.push(t);}return used;}
export function findRecipe(...types){
 const exact=ALL_BINDINGS.find(r=>r.ingredients.length===types.length&&r.ingredients.slice().sort().join("|")===types.slice().sort().join("|"));
 if(exact)return exact;
 const pieces=types.map((type,id)=>({type,id}));
 return ALL_BINDINGS.find(r=>!r.refinement&&r.ingredients.length===types.length&&match(r,pieces,pieces))??null;
}
// A valid partial selection must be completable using distinct pieces in this phase.
function selectedPieces(pool,ids){const pieces=ids.map(id=>pool.find(t=>t.id===id));return pieces.every(Boolean)&&new Set(ids).size===ids.length?pieces:null;}
export function canSelectBinding(game,...ids){const pool=bindingPool(game),pieces=selectedPieces(pool,ids);return !!pieces&&pieces.length>0&&availableBindings(game).some(r=>match(r,pool,pieces));}
export function bindingOptions(game,sourceId,requiredIds=[sourceId]){
 const pool=bindingPool(game),source=pool.find(t=>t.id===sourceId),required=selectedPieces(pool,[sourceId,...requiredIds.filter(id=>id!==sourceId)]);
 if(!source||!required)return [];
 const options=[];
 for(const recipe of availableBindings(game)){
  if(!match(recipe,pool,required))continue;
  const remaining=[...recipe.ingredients];for(const p of required)removeIngredient(recipe,remaining,p.type);
  const seen=new Set();
  function collect(pieces,left){
   if(!left.length){const key=pieces.map(p=>p.id).sort((a,b)=>a-b).join(",");if(!seen.has(key)){seen.add(key);options.push({source,partner:pieces[1],recipe,pieces});}return;}
   for(const p of pool)if(ingredientMatches(recipe,left[0],p.type)&&!pieces.some(q=>q.id===p.id))collect([...pieces,p],left.slice(1));
  }
  collect(required,remaining);
 }
 return options;
}
export function bindableTowerIds(game){const pool=bindingPool(game);return new Set(pool.filter(t=>availableBindings(game).some(r=>recipeAccepts(r,t.type)&&match(r,pool,[t]))).map(t=>t.id));}
export function bindingMarkerIds(game){
 const pool=bindingPool(game),ids=(game.selectedTowers??[]).filter(id=>pool.some(t=>t.id===id));if(!ids.length)return bindableTowerIds(game);
 const required=selectedPieces(pool,ids);if(!required)return new Set();
 const complete=findRecipe(...required.map(t=>t.type));if(complete&&!complete.refinement)return new Set(ids);
 return new Set(pool.filter(t=>availableBindings(game).some(r=>match(r,pool,ids.includes(t.id)?required:[...required,t]))).map(t=>t.id));
}
export function recipeGuide(game,type){
 const pool=[...game.towers,...game.placements],newIds=new Set(game.placements.map(t=>t.id)),building=["place","choose","ready"].includes(game.phase);
 return availableBindings(game).filter(r=>recipeAccepts(r,type)).map(recipe=>{
  const used=new Set(),ingredients=recipe.ingredients.map(type=>{
   const piece=pool.filter(t=>ingredientMatches(recipe,type,t.type)&&!used.has(t.id)).sort((a,b)=>(MATERIALS[a.type]?.grade??0)-(MATERIALS[b.type]?.grade??0))[0];if(piece)used.add(piece.id);
   const placed=Number(!!piece&&newIds.has(piece.id)),owned=Number(!!piece&&!placed);
   return {type:piece?.type??type,owned,placed,drawn:0,status:piece?"owned":"missing"};
  });
  const owned=ingredients.filter(i=>i.owned).length,progress=ingredients.filter(i=>i.owned||i.placed).length,available=progress===ingredients.length;
  return {recipe,ingredients,owned,progress,available,temporaryAvailable:ingredients.every(i=>i.placed),scope:"board",canBind:available&&building,crafted:pool.filter(t=>t.type===recipe.id).length};
 }).sort((a,b)=>Number(b.canBind)-Number(a.canBind)||b.progress-a.progress);
}
// Profiles follow signature timing. The same bind always has the same power
// within a match, regardless of when it was built or in which scroll order.
const curves={
 early:{label:"Early advantage",factors:[1,1.22,1.13,.95,.83],hint:"Binds I–II hit harder. Power gains taper off at III–IV."},
 mid:{label:"Steady growth",factors:[1,1,1,1,1],hint:"Consistent power across all four binds."},
 late:{label:"Late advantage",factors:[1,.88,.94,1.11,1.24],hint:"Weaker Binds I–II. Binds III–IV gain extra power."}
};
const curveBySet=new Map(RECIPES.filter(r=>r.sig).map(r=>[r.sig.key,curves[r.entry]]));
export function atlasCurve(roots){
 if(!validScrolls(roots))return null;
 const key=SCROLL_ROOTS.filter(k=>roots.includes(k)).map(k=>ROOTS[k][1]).join("");
 return curveBySet.get(key);
}
export function towerForScrolls(recipe,roots,investment=recipe.basePieces){
 if(!recipe.crafted)return recipe;
 const profile=atlasCurve(roots);
 const factor=profile?.factors[Math.min(4,recipe.stage)]??1;
 // Only reward surplus grades once. A higher-grade substitute should help
 // without making an inexpensive recipe stronger than its next evolution.
 const premium=1+Math.min(.25,Math.max(0,investment/recipe.basePieces-1)*.18);
 const scale=factor*premium;
 const result={...recipe,investment,budgetDps:recipe.budgetDps*scale};
 if(recipe.damage)result.damage=Number(Math.max(12*recipe.interval,recipe.damage*scale).toFixed(2));
 if(utilityPower(recipe.power))result.utility=recipe.utility*Math.sqrt(scale);
 if(recipe.power==="control")result.interval=recipe.interval/scale**.3;
 return result;
}
export function bindingResultPreview(recipe,pieces,roots){
 const investment=pieces.reduce((sum,t)=>sum+(t.investment??elementInfo(t.type).basePieces),0);
 return {...towerForScrolls(elementInfo(recipe.id),roots,investment),type:recipe.id};
}

export function combine(game,...ids){return combineAt(game,ids[0],...ids);}
export function combineAt(game,destinationId,...ids){
 if(!["place","choose","ready"].includes(game.phase))return "Binding is available only during building.";
 const pool=bindingPool(game),pieces=selectedPieces(pool,ids);
 if(!pieces||pieces.length<2)return "Select distinct pieces already on the board.";
 const recipe=findRecipe(...pieces.map(t=>t.type));if(!recipe||!availableBindings(game).includes(recipe))return "No available recipe matches these materials and minimum grades.";
 const a=pieces.find(t=>t.id===destinationId);
 if(!a)return "Choose a result tile occupied by one of the binding ingredients.";
 const consumed=pieces.filter(t=>t.id!==a.id),result={...bindingResultPreview(recipe,pieces,game.scrollRoots),id:++game.nextId,x:a.x,z:a.z,cooldown:0,bindingWave:game.wave,bindingSites:pieces.map(t=>({x:t.x,z:t.z,type:t.type}))};
 // Any new ingredient uses this round's keeper slot, regardless of destination.
 const temporary=game.placements.some(t=>ids.includes(t.id));
 // Keep the original objects, including prior merge IDs, outside board snapshots.
 (game.bindingHistory??=new Map()).set(result.id,{
   temporary,
   inputs:pieces.map(piece=>({
     piece, pool:game.placements.includes(piece)?"placements":"towers",
     older:game.olderTiles.has(keyOf(piece.x,piece.z))
   }))
 });
 if(temporary)result.mixedKeeper=game.towers.some(t=>ids.includes(t.id))||pieces.some(t=>t.mixedKeeper);
 game.towers=game.towers.filter(t=>!ids.includes(t.id));game.placements=game.placements.filter(t=>!ids.includes(t.id));
 (temporary?game.placements:game.towers).push(result);
 for(const t of consumed)game.walls.add(keyOf(t.x,t.z));
 for(const t of pieces)game.olderTiles.delete(keyOf(t.x,t.z));
 game.selectedTowers=[result.id];game.selectedPlaced=temporary?result.id:null;
 game.route=calculateRoute(game);game.message=(recipe.refinement?"Refined ":"Crafted ")+recipe.name+(temporary?"! Select it as your keeper at the end of placement.":"!");return null;
}
export function canUndoBinding(game,id){
 const record=game.bindingHistory?.get(id);
 if(!record||game.activeWaves?.length||(record.temporary&&game.phase==="ready"))return false;
 return bindingPool(game).some(t=>t.id===id&&t.bindingWave===game.wave);
}
export function undoBinding(game,id){
 if(!canUndoBinding(game,id))return "Select a binding from this build before combat.";
 const {inputs}=game.bindingHistory.get(id);

 game.bindingHistory.delete(id);
 game.towers=game.towers.filter(t=>t.id!==id);
 game.placements=game.placements.filter(t=>t.id!==id);
 for(const {piece,pool,older} of inputs){
   const key=keyOf(piece.x,piece.z);
   game.walls.delete(key);
   if(older)game.olderTiles.add(key);
   game[pool].push(piece);
 }
 game.selectedTowers=[];
 game.selectedPlaced=null;
 game.inspectedTile=null;
 game.route=calculateRoute(game);
 game.message="Binding undone.";
 return null;
}
// A merge swaps the result with its own newly created barriers, never with unrelated tiles.
export function bindingDestinations(game,id){
 const t=bindingPool(game).find(p=>p.id===id);
 if(!t||t.bindingWave!==game.wave||!t.bindingSites||game.activeWaves?.length)return [];
 const walls=game.walls instanceof Set?game.walls:new Set(game.walls);
 return t.bindingSites.filter(s=>(s.x!==t.x||s.z!==t.z)&&walls.has(keyOf(s.x,s.z))&&!protectedTile(s.x,s.z));
}
export function moveBindingResult(game,id,x,z){
 const t=bindingPool(game).find(p=>p.id===id);
 if(!t||!bindingDestinations(game,id).some(s=>s.x===x&&s.z===z))return "Choose one of this chapter’s original binding tiles before the wave starts.";
 const old=keyOf(t.x,t.z);game.walls.delete(keyOf(x,z));game.walls.add(old);
 t.x=x;t.z=z;
 if(t.fixedTarget&&Math.hypot(t.fixedTarget.x-x,t.fixedTarget.z-z)>t.range)delete t.fixedTarget;
 delete t.trap;
 game.selectedTowers=[id];game.selectedPlaced=game.placements.some(p=>p.id===id)?id:null;
 game.inspectedTile={x,z};game.message="Binding result moved.";return null;
}
// Stronger waves reward repeated route coverage and staged crafting.
export function normalWaveStats(wave) {
  // Increase by one per chapter; reach the cap before the chapter 10 boss.
  const count=Math.min(16,7+wave);
  const oldCount=Math.min(35,5+Math.floor((wave-1)*.65));
  const baseHp=16+5*(wave-1)+Math.floor(.8*(wave-1)**2);
  // Every grade I tower can one-shot the first Blots. Fade the help
  // through the first two bosses and restore full difficulty at wave 15.
  const ease=Math.max(0, (15-wave)/14);
  // Once the old curve would exceed the new cap, retain its total HP budget.
  return {
    count,
    hp: Math.round(baseHp*Math.max(1,oldCount/count)*(1-.625*ease)),
    speed: 5+Math.min((wave-1)*.1,1.8)-ease,
    spawnInterval: Math.max(.42,.60-(wave-1)*.012)+.32*ease,
  };
}
export const isBossWave=wave=>Number.isInteger(wave)&&wave>0&&wave%5===0;
export function waveStats(wave){
  const normal=normalWaveStats(wave);
  if(!isBossWave(wave))return {...normal,boss:false};
  const count=Math.min(3,wave/5);
  // Match the weighted normal wave's total health budget, with a 15% premium.
  const weights=mobWeights(wave);
  const average=MOB_TYPES.reduce((sum,type,i)=>sum+weights[i]*Math.round(normal.hp*type.hpFactor),0)/100;
  return {count,hp:Math.ceil(normal.count*average*1.15/count),
    speed:Math.round(normal.speed*.85*100)/100,spawnInterval:1.8,boss:true};
}
// Store the just-started round until the next solo round starts; snapshot tower identity.
export function beginDamageRound(game){
  game.roundDamage={wave:game.wave,revision:0,total:0,rows:Object.fromEntries(game.towers.map(t=>[t.id,{id:t.id,type:t.type,name:t.name,x:t.x,z:t.z,damage:0}]))};
}
export function recordRoundDamage(game,towerId,hpBefore,amount){
  const round=game.roundDamage,row=round?.rows[towerId];
  if(!row||game.race)return;
  const applied=Math.min(Math.max(0,hpBefore),Math.max(0,amount));
  if(!Number.isFinite(applied)||applied<=0)return;
  row.damage+=applied;round.total+=applied;round.revision++;
}
export function rankedRoundDamage(game){
  return Object.values(game.roundDamage?.rows??{}).sort((a,b)=>b.damage-a.damage||a.id-b.id);
}
function damageEnemy(game,towerId,enemy,amount){
  amount=absorb(enemy,amount);
  recordRoundDamage(game,towerId,enemy.hp,amount);
  enemy.hp-=amount;
}
export function startCombat(game,rng=Math.random) {
  if (game.phase!=="ready") return "Complete placement and select a keeper first.";
  prepareWavePlans(game,rng);
  delete game.bindingHistory;
  game.phase="combat";game.fallen=[];
  for(const t of game.towers){delete t.relic;delete t.lastHit;}
  delete game.focusUntil;delete game.discharge;
  game.crossingBlocks=occupiedCells(game);
  beginDamageRound(game);
  game.waveFrontier=-1;
  game.waveSeconds=0;
  game.rushSpeed=game.turbo&&!game.race?waveSpeed(0):1;
  game.spawned=0;
  game.spawnTotal=(game.turbo?game.pairs[0]:game.wavePlans[0]).roster.length;
  if(game.turbo)game.groups=game.pairs[0].plans.map(plan=>{
    const interval=waveStats(plan.wave).spawnInterval;
    return {plan,wave:plan.wave,spawned:0,interval,clock:interval};
  });
  // Stagger the second entrance between spawns, even for a single opening boss.
  if(game.turbo)game.groups[1].clock-=game.groups[0].interval/2;
  game.extraSpawned=0;
  game.spawnInterval=waveStats(game.wave).spawnInterval;
  game.spawnClock=game.spawnInterval;
  game.enemies=[];
  game.shots=[];
  game.mobDeaths=[];game.mobEscapes=[];
  game.message=isBossWave(game.wave)?"Boss chapter — "+game.wavePlans[0].roster[0].name+" incoming.":"Ink creatures incoming — defend the five Chapter Seals.";
  return null;
}
// UI confirmation is one atomic transition; keepElement remains usable by tests/tools.
export function confirmKeeper(game,id){
  const error=keepElement(game,id);return error||startCombat(game);
}
// Keep the same result order as the Bind sheet. Extra copies of a piece
// provide alternate destinations, not additional tower designs.
export function bindingMarkerGroups(game){
 const pool=bindingPool(game), hints=new Map();
 if(!pool.length)return hints;
 const selected=pool.filter(t=>game.selectedTowers?.includes(t.id));
 const exact=selected.length===3?findRecipe(...selected.map(t=>t.type)):null;
 const recipes=availableBindings(game).filter(r=>!exact||r.id===exact.id).sort(compareBindingResults);
 for(const tower of pool){
   if(exact&&!selected.includes(tower))continue;
   const required=selected.includes(tower)?selected:[...selected,tower];
   const results=new Map();
   for(const recipe of recipes){
     if(!recipeAccepts(recipe,tower.type)||!match(recipe,pool,required))continue;
     results.set(recipe.id,recipe);
     if(results.size===3)break;
   }
   if(!results.size)continue;
   const [first,second]=results.values();
   hints.set(tower.id,{result:first.id,upgrade:!!first.refinement,second:second?.id??null,more:results.size>2});
 }
 return hints;
}
export function beginNextWave(game,rng=Math.random) {
  game.wave+=game.turbo?2:1;
  newHand(game,rng);
}
// Normal enemy categories retain their existing weighted stat modifiers.
export const MOB_TYPES=[
  {id:"blot",name:"Ink Blot",category:"Easy",hpFactor:1,speedFactor:.90,color:0x80cba2},
  {id:"crawler",name:"Blot Crawler",category:"Standard",hpFactor:1.15,speedFactor:1,color:0x93b9ec},
  {id:"wisp",name:"Ink Wisp",category:"Swift",hpFactor:.90,speedFactor:1.22,color:0xb9a3ef},
  {id:"scarab",name:"Paper Scarab",category:"Heavy",hpFactor:1.43,speedFactor:.78,color:0xe4bc72},
  {id:"serpent",name:"Stain Serpent",category:"Elite",hpFactor:1.82,speedFactor:1.05,color:0xed8a85},
  {id:"quill",name:"Quill Stalker",category:"Swift",hpFactor:1.23,speedFactor:1.16,color:0x48cfbf,unlock:7},
  {id:"moth",name:"Parchment Moth",category:"Swift",hpFactor:.65,speedFactor:1.12,color:0xf4dfb0,unlock:8},
  {id:"wax",name:"Wax Colossus",category:"Heavy",hpFactor:2.07,speedFactor:.68,color:0xfa9b49,unlock:9},
  {id:"burrower",name:"Ink Silverfish",category:"Standard",hpFactor:1.36,speedFactor:1.02,color:0xbacde6,unlock:11},
  {id:"revenant",name:"Obsidian Revenant",category:"Heavy",hpFactor:1.62,speedFactor:.84,color:0xc1c8df,unlock:12},
  {id:"mirror",name:"Mirror Shade",category:"Swift",hpFactor:1.08,speedFactor:1.30,color:0x8ee7f8,unlock:13},
  {id:"bloom",name:"Abyssal Bloom",category:"Elite",hpFactor:2.12,speedFactor:.90,color:0xf47ab6,unlock:14},
  {id:"hopper",name:"Foldhopper",category:"Swift",hpFactor:.98,speedFactor:1.06,color:0x96df67,unlock:16},
  {id:"bat",name:"Blotwing",category:"Easy",hpFactor:.36,speedFactor:1.12,color:0xc587ff,unlock:17},
  {id:"mantis",name:"Margin Mantis",category:"Heavy",hpFactor:1.52,speedFactor:.82,color:0x75df76,unlock:18},
  {id:"worm",name:"Bookworm",category:"Heavy",hpFactor:1.67,speedFactor:.76,color:0xffac35,unlock:19},
  {id:"raven",name:"Ink Raven",category:"Heavy",hpFactor:1.19,speedFactor:.81,color:0x929aff,unlock:21},
  {id:"hare",name:"Ribbon Hare",category:"Swift",hpFactor:.83,speedFactor:1.25,color:0xf47bad,unlock:22},
  {id:"mole",name:"Folio Mole",category:"Standard",hpFactor:1.23,speedFactor:1.04,color:0xc6bed8,unlock:23},
  {id:"fox",name:"Violet Vixen",category:"Swift",hpFactor:.96,speedFactor:1.15,color:0xbe79fc,unlock:24},
  {id:"dragonfly",name:"Ruby Skimmer",category:"Swift",hpFactor:.52,speedFactor:1.24,color:0xff5572,unlock:26},
  {id:"ram",name:"Gilt Ram",category:"Heavy",hpFactor:1.82,speedFactor:.72,color:0xffbb55,unlock:27},
  {id:"pangolin",name:"Copper Pangolin",category:"Heavy",hpFactor:1.53,speedFactor:.86,color:0xe78954,unlock:28},
  {id:"mask",name:"Hollow Masque",category:"Heavy",hpFactor:1.58,speedFactor:.82,color:0xffdb97,unlock:29},
  {id:"ray",name:"Starveil Ray",category:"Standard",hpFactor:.93,speedFactor:.94,color:0x889df7,unlock:31},
  {id:"cricket",name:"Nib Cricket",category:"Easy",hpFactor:.72,speedFactor:1.13,color:0x9dd85b,unlock:32},
  {id:"squid",name:"Inkwell Squid",category:"Swift",hpFactor:.92,speedFactor:1.17,color:0x50dfed,unlock:33},
  {id:"spider",name:"Ink Spider",category:"Standard",hpFactor:1.14,speedFactor:.96,color:0xe75663,unlock:36},
  {id:"jelly",name:"Lantern Bell",category:"Standard",hpFactor:1.26,speedFactor:.97,color:0x68f3d8,unlock:34}
].map(m=>({...m,flying:movement(m.id).style==="Skyborne"}));
export const BOSS_TYPE=Object.freeze({id:"boss",name:"Ink Sovereign",category:"Boss",hpFactor:1,speedFactor:1,color:0xffc45e});
export const BOSS_TYPES=Object.freeze([BOSS_TYPE,Object.freeze({id:"scribe",name:"Hollow Scribe",category:"Boss",hpFactor:1,speedFactor:1,color:0x8e9dff}),Object.freeze({id:"unwritten",name:"The Unwritten",category:"Boss",hpFactor:1,speedFactor:1,color:0xf2eee5})]);
export const BASE_MOB_ROSTER=Object.freeze([...MOB_TYPES,...BOSS_TYPES]);
export const mobVisualTier=wave=>Math.min(4,Math.max(1,Math.floor((wave-1)/15)+1));
export const MOB_FORM_NAMES=Object.freeze(["","Ascended","Corrupted","Mythic"]);
function mobForm(wave,type){const tier=mobVisualTier(wave);return {...type,tier,name:tier===1?type.name:MOB_FORM_NAMES[tier-1]+" "+type.name};}
function bossFor(wave){return BOSS_TYPES[(Math.floor(wave/5)-1)%BOSS_TYPES.length];}
const MOB_CURVE=[
  [1,70,25,5,0,0],[5,40,35,15,10,0],[10,20,30,25,20,5],
  [20,10,15,25,30,20],[30,5,10,20,35,30]
];
// Preserve opening probabilities, then blend unlocked families into the existing pool.
function mobWeights(wave){
  const legacy=progressionWeights(wave,MOB_CURVE);
  const extra=MOB_TYPES.slice(5).map(t=>Math.max(0,Math.min(1,(wave-t.unlock+1)/4)));
  const total=extra.reduce((a,b)=>a+b,0),share=Math.min(65,total*11);
  return [...legacy.map(w=>w*(100-share)/100),...extra.map(w=>total?share*w/total:0)];
}
// Opening chapters teach one family at a time. Small scouting groups introduce
// the next family near the end of the roster; bosses retain their own chapters.
const OPENING_MIX={
  1:[0,0,0],2:[0,1,1],3:[1,2,2],4:[2,3,2],
  6:[3,4,2],7:[4,5,1],8:[5,6,2],9:[5,7,2],
  11:[7,8,2],12:[8,9,2],13:[9,10,3],14:[10,11,3]
};
function openingMix(wave){
  const entry=OPENING_MIX[wave];
  if(!entry)return null;
  const [primary,secondary,support]=entry;
  if(wave===9)return [[primary,normalWaveStats(wave).count-support-2],[6,2],[secondary,support]];
  return [[primary,normalWaveStats(wave).count-support],[secondary,support]];
}
function rosterWeights(wave){
  const mix=openingMix(wave);
  if(!mix)return mobWeights(wave);
  const total=normalWaveStats(wave).count,weights=MOB_TYPES.map(()=>0);
  for(const [index,count] of mix)weights[index]+=100*count/total;
  return weights;
}
export function mobOdds(wave){
  if(isBossWave(wave))return [{...mobForm(wave,bossFor(wave)),chance:100}];
  const weights=rosterWeights(wave);
  return MOB_TYPES.map((type,i)=>({...mobForm(wave,type),chance:weights[i]}));
}
export function mobTypeFor(wave,rng=Math.random){
  if(isBossWave(wave))return mobForm(wave,bossFor(wave));
  return mobForm(wave,MOB_TYPES[weightedIndex(rosterWeights(wave),rng)]);
}
export function mobStats(wave,type,turbo=false){
  const base=type.category==="Boss"?waveStats(wave):normalWaveStats(wave);
  return {hp:Math.max(1,Math.round(base.hp*type.hpFactor)),speed:Math.round(base.speed*type.speedFactor*100)/100*(turbo ? 0.9 : 1)*(type.flying ? 0.9 : 1)};
}
// Roll each roster once, before it becomes visible. Retain the announced
// next roster when the chapter advances; combat consumes it in spawn order.
export function planWave(wave,rng=Math.random){
  const count=waveStats(wave).count;
  if(isBossWave(wave))return {wave,roster:Array.from({length:count},()=>mobTypeFor(wave,rng))};
  const mix=openingMix(wave);
  if(mix){
    const roster=mix.flatMap(([index,n])=>Array.from({length:n},()=>mobForm(wave,MOB_TYPES[index])));
    return {wave,roster};
  }
  // Chapters 16–24 gradually relax the dominant family before fully mixed
  // weighted waves take over. The random primary uses the same unlocked pool.
  if(wave<25){
    const primary=mobTypeFor(wave,rng);
    const fraction=.70-.20*Math.max(0,Math.min(1,(wave-16)/8));
    const dominant=Math.max(Math.floor(count/2)+1,Math.floor(count*fraction)+1);
    const roster=Array.from({length:count},(_,i)=>i<dominant?{...primary}:mobTypeFor(wave,rng));
    return limitFlight(wave,roster);
  }
  return limitFlight(wave,Array.from({length:count},()=>mobTypeFor(wave,rng)));
}
// Keep ground defenses relevant. Cluster small bats without adding extra spawns.
function limitFlight(wave,roster){
  let slots=Math.max(1,Math.floor(roster.length*.30));
  // Reserve slots before the air cap so an unlucky roll cannot hide a debut.
  const debut=MOB_TYPES.find(m=>m.unlock===wave);
  if(debut){
    const count=debut.id==="bat"?3:2;
    for(let i=0;i<Math.min(count,roster.length);i++)roster[i]=mobForm(wave,debut);
  }
  const capped=roster.map(m=>{
    if(!m.flying)return m;
    if(!slots)return mobForm(wave,MOB_TYPES[1]);
    slots--;
    return m;
  });
  // Replace slots, keeping both the wave size and aerial cap unchanged.
  let pack=capped.filter(m=>m.id==="bat").length;
  for(let i=capped.length-1;pack>0&&pack<3&&i>=2;i--){
    if(capped[i].id==="bat"||(!capped[i].flying&&!slots))continue;
    if(!capped[i].flying)slots--;
    capped[i]=mobForm(wave,MOB_TYPES.find(m=>m.id==="bat"));pack++;
  }
  const bats=capped.filter(m=>m.id==="bat");
  const first=capped.findIndex(m=>m.id==="bat");
  const rest=capped.filter(m=>m.id!=="bat");
  if(first>=0)rest.splice(first,0,...bats);
  return {wave,roster:rest};
}
function prepareWavePlans(game,rng){
  const previous=game.wavePlans??[];
  game.wavePlans=Array.from({length:game.turbo?4:2},(_,i)=>game.wave+i).map(wave=>previous.find(plan=>plan.wave===wave)??planWave(wave,rng));
  if(game.turbo)game.pairs=[0,2].map(i=>{
    const plans=game.wavePlans.slice(i,i+2);
    return {wave:plans[0].wave,plans,roster:plans.flatMap(p=>p.roster)};
  });
}
export function upcomingWave(game){
  if(game.race)return game.wavePlans?.[0];
  if(game.turbo)return game.pairs?.[game.phase==="combat"?1:0];
  return game.wavePlans?.find(plan=>plan.wave===game.wave+(game.phase==="combat"?1:0));
}
export function summarizeWave(plan,turbo=false){
  if(plan.plans)return plan.plans.flatMap(p=>summarizeWave(p,true).map(row=>({...row,wave:p.wave}))).sort((a,b)=>b.count-a.count);
  const counts=new Map();
  for(const type of plan.roster){
    const row=counts.get(type.id);
    if(row)row.count++;
    else counts.set(type.id,{...type,...mobStats(plan.wave,type,turbo),count:1});
  }
  return [...counts.values()].sort((a,b)=>b.count-a.count||BASE_MOB_ROSTER.findIndex(t=>t.id===a.id)-BASE_MOB_ROSTER.findIndex(t=>t.id===b.id));
}
function spawnEnemy(game,group=null) {
  const wave=group?.wave??game.wave,route=group?.route??game.route;
  const variant=(group?.plan??game.wavePlans[0]).roster[group?.spawned??game.spawned],{hp,speed}=mobStats(wave,variant,game.turbo);
  game.spawnSequence=(game.spawnSequence??0)+1;
  game.enemies.push({id:++game.nextId,variant:variant.id,flying:!!variant.flying,name:variant.name,category:variant.category,categoryColor:variant.color,boss:variant.category==="Boss",tier:variant.tier??1,
    age:0,progress:0,x:route[0].x,z:route[0].z,hp,maxHp:hp,speed,statuses:{},controlLock:0,wave});
  if(group)group.spawned++;else game.spawned++;
}

const living=e=>e.hp>0&&!e.escaped;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const visible=e=>!e.invisible||e.revealed;
const isAlly=e=>(e.possessed??0)>0;
const stageOf=t=>Math.max(1,t.stage??0);
function targetable(t,e,untargeted=false){
 if(!living(e)||isAlly(e)||(!untargeted&&!visible(e)))return false;
 if(e.flying?!t.air:t.ground===false)return false;
 return !(e.powerImmunities??[]).includes(t.power);
}
function rootFraction(t,e){
 const roots=t.damageRoots??[t.root],immune=e.elementImmunities??[];
 return roots.filter(r=>!immune.includes(r)).length/Math.max(1,roots.length);
}
function shotEvent(game,t,e,from=t,hop=0){
 if(!e)return;
 // Visual metadata survives serialization to the four-board renderer.
 game.shotSerial=(game.shotSerial??0)+1;
 game.shots.push({serial:game.shotSerial,design:t.design,hop,sourceId:hop?from.id:undefined,
  flying:!!e.flying,from:{x:from.x,z:from.z},to:{x:e.x,z:e.z},targetId:e.id,towerId:t.id,towerType:t.type,root:t.root,family:t.family,stage:t.stage??0,abilities:t.abilities,grade:t.grade,power:t.power,activation:t.activation,effect:t.effect,color:t.color,ttl:.16});
}
function skillTarget(t,e){
 const reveal=t.sig.key==="VXCWS"||t.sig.key==="PTCWF"||t.sig.key==="PTWSF";
 return targetable(t,e,reveal)&&rootFraction(t,e)>0;
}
function skillImpact(game,t,e,{m,fx,progress}){
 const amount=t.budgetDps*m*rootFraction(t,e)*(1+Math.max(e.curse??0,e.erosion??0));
 damageEnemy(game,t.id,e,blockHit(e,t,amount));
 shotEvent(game,t,e);
 if(!living(e)||!fx)return;
 if(fx==="echo"){damageEnemy(game,t.id,e,blockHit(e,t,amount*.35));}
 else if(fx==="execute"){
   if(!e.boss&&e.hp/e.maxHp<.15)damageEnemy(game,t.id,e,e.hp);
 }else if(fx==="recall"||fx==="rewind"){
   if(e.controlImmune||e.controlLock>0)return;
   const back=fx==="recall"?Math.max(0,e.progress-progress):1.55;
   if(back<=0)return;
   delete e.crossing;delete e.walk;e.rest=2;
   e.progress=Math.max(0,e.progress-back*(e.boss?.4:1));e.controlLock=1.6;
 }else if(fx==="link"){
   e.linkShare=.26;e.linkTime=3;
 }else if(fx==="erosion"){
   e.erosion=Math.max(e.erosion??0,.28);e.erosionTime=3;
 }else{
   const root={corrosion:"poison",burn:"coal",freeze:"water",slow:"water"}[fx];
   if((e.elementImmunities??[]).includes(root)||e.controlImmune&&["freeze","stun","slow"].includes(fx))return;
   applyTowerStatuses(e,{...t,abilities:[fx]});
 }
}
function attack(game,t,e,amount,mult=1,show=true,untargeted=false,from=t,hop=0){
 if(!targetable(t,e,untargeted))return 0;
 const fraction=rootFraction(t,e);if(!fraction)return 0;
 const mode=t.stage>=3?game.modes?.[t.commands?.[0]?.key]:null;
 if(game.echo?.id===t.id&&game.echo.end>game.time)mult*=1+game.echo.bonus;
 if(mode==="Surge")mult*=t.power==="chain"?1.5:1.12;
 if(mode==="Arc"||mode==="Burst")mult*=.86;
 const hit=Math.max(0,amount*mult*fraction*(movement(e.variant).style==="Burrower"&&e.crossing?.len ? .6 : 1)*(1+Math.max(e.erosion??0,e.curse??0)));
 damageEnemy(game,t.id,e,blockHit(e,t,hit));
 if(show)t.lastHit={time:game.time,id:e.id};
 if((mode==="Acid"||mode==="Numbing")&&!e.elementImmunities?.includes("poison"))applyTowerStatuses(e,{...t,abilities:["corrosion"]});
 if(mode==="Acid"){e.erosion=Math.max(.12,e.erosion??0);e.erosionTime=2;}
 if(mode==="Numbing"&&!e.controlImmune)applyTowerStatuses(e,{...t,abilities:["slow"]});
 if((mode==="Gather"||mode==="Repel")&&!(e.gustUntil>game.time)){
  const centre=game.enemies.filter(n=>targetable(t,n)&&dist(n,e)<2);
  const avg=centre.reduce((n,x)=>n+x.progress,0)/Math.max(1,centre.length);
  shiftEnemy(e,mode==="Repel"?-.45:Math.min(0,avg-e.progress));e.gustUntil=game.time+2;
 }
 if(mode==="Arc"||mode==="Burst"||game.networkUntil>game.time&&!(t.arcUntil>game.time)){
  const n=game.enemies.find(n=>n!==e&&targetable(t,n)&&rootFraction(t,n)&&dist(n,e)<(mode==="Burst"?1.25:2.5));
  if(n){damageEnemy(game,t.id,n,blockHit(n,t,hit*.4*rootFraction(t,n)));shotEvent(game,t,n,e,1);t.arcUntil=game.time+1;}
 }
 const arc=game.discharge;
 if(arc&&game.focusUntil>game.time&&game.focusId===e.id&&arc.next<=game.time&&living(e)&&!arc.ids.includes(t.id)){
  arc.ids.push(t.id);
  if(arc.ids.length>=3){
   const source=game.towers.find(v=>v.id===arc.source);
   if(source&&targetable(source,e))skillImpact(game,source,e,{m:.45});
   arc.ids=[];arc.next=game.time+1;
  }
 }
 if(t.brand){e.curse=Math.max(e.curse??0,t.brand);e.curseTime=Math.max(e.curseTime??0,2);}
 if(t.abilities?.includes("erosion")){e.erosion=Math.min(.4,.10+(t.grade??1)*.006+(t.stage??0)*.045);e.erosionTime=2.5;}
 if(t.abilities?.includes("link")){e.linkTime=2.5;e.linkShare=.18+stageOf(t)*.04;}
 if(hit>0&&e.linkTime>0)for(const other of game.enemies.filter(x=>x!==e&&targetable(t,x,true)&&x.linkTime>0&&(dist(x,e)<=2.3||e.wovenUntil>game.time&&x.wovenUntil>game.time)).slice(0,2))damageEnemy(game,t.id,other,hit*(e.linkShare??.2)*rootFraction(t,other));
 // A fully immune element cannot apply its associated damage-over-time status.
 const statusTower={...t,abilities:(t.abilities??[]).filter(a=>a!=="burn"||!(e.elementImmunities??[]).includes("coal")).filter(a=>a!=="corrosion"||!(e.elementImmunities??[]).includes("poison")).filter(a=>a!=="freeze"||!(e.elementImmunities??[]).includes("water"))};
 applyTowerStatuses(e,statusTower);
 if(t.special?.includes("contagion")&&!(e.elementImmunities??[]).includes("poison")){for(const n of game.enemies.filter(n=>n!==e&&targetable(t,n,true)&&dist(n,e)<=1.15).slice(0,2)){if(!(n.elementImmunities??[]).includes("poison"))applyTowerStatuses(n,{...t,abilities:["corrosion"]});}}
 if(show)shotEvent(game,t,e,from,hop);
 return hit;
}
// Optionally collect the same source contributions used by combat for the inspector.
export function boostsFor(t,towers,time,sources=null){
 const out={power:0,speed:0,range:0,critical:0};
 if(utilityPower(t.power))return out;
 for(const b of towers){if(b.id===t.id)continue;
  if(b.artifact){
   const local=localBoost(b,t,towers);
   if(local){
    const [stat,bonus]=local;out[stat]=Math.max(out[stat],bonus);
    sources?.push({id:b.id,name:b.name,x:b.x,z:b.z,kind:stat,stat,bonus,active:true});
   }
  }
  if(b.power!=="boost")continue;
  const kind=(b.special??"power").split(",")[0],v=b.utility??.12;
  const stat=Object.hasOwn(out,kind)?kind:"power",bonus=kind==="overcharge"?v*1.6:v;
  const active=kind!=="overcharge"||time%10<3;
  if(active)out[stat]=Math.max(out[stat],bonus);
  if(sources)sources.push({id:b.id,name:b.name??elementInfo(b.type)?.name??b.type,x:b.x,z:b.z,kind,stat,bonus,active});
 }
 return out;
}
// Nominal values before critical rolls, target resistance, falloff and temporary enemy debuffs.
export function boostedCombatStats(t,boost){
 return {damage:t.damage*(1+boost.power),range:t.range*(1+boost.range),interval:t.interval/(1+boost.speed)/(1-(t.haze??0))};
}
function impactPoint(t,route){
 if(t.fixedTarget)return t.fixedTarget;
 const nodes=route.filter(p=>dist(p,t)<=t.range);
 return nodes.length?nodes.reduce((a,b)=>dist(a,t)<dist(b,t)?a:b):{x:t.x,z:t.z};
}
export function setTowerTarget(game,id,x,z){
 const t=game.towers.find(v=>v.id===id);
 if(!t||(!t.fixed&&t.power!=="trap"&&t.power!=="directional")||!Number.isInteger(x)||!Number.isInteger(z)||!inside(x,z)||dist(t,{x,z})>t.range||!["place","choose","ready"].includes(game.phase))return false;
 t.fixedTarget={x,z};if(t.power==="trap")t.trap=null;return true;
}
function controlEnemy(game,t,e){
 if(t.special?.includes("possess")&&game.focusUntil>game.time&&e.id===game.focusId)return;
 const s=stageOf(t),special=t.special??"";
 if((e.controlLock??0)>0||e.controlImmune||!rootFraction(t,e))return;
 if(special.includes("possess")&&e.boss){applyTowerStatuses(e,{...t,abilities:["slow"]});e.controlLock=3;return;}
 if(special.includes("possess")&&!e.boss){if(game.enemies.filter(x=>x.possessedBy===t.id&&isAlly(x)&&living(x)).length>=Math.min(3,s))return;e.possessed=1.7+s*.7;e.possessedBy=t.id;e.puppetArc=t.puppetArc;e.possessionDamage=Math.min(e.maxHp*.13,(t.budgetDps??20)*1.4);e.controlLock=e.possessed+3;e.mobAttackClock=0;return;}
 if(special.includes("rewind")){delete e.crossing;delete e.walk;e.rest=2;e.progress=Math.max(0,e.progress-(e.boss?.5:1)*(.65+s*.55));e.controlLock=2.8;return;}
 if(special.includes("freeze")){applyTowerStatuses(e,{...t,abilities:["freeze"]});}
 else applyTowerStatuses(e,{...t,abilities:["stun"],hitCount:3});
}
function shiftEnemy(e,n){
 if(e.controlImmune)return;
 delete e.walk;delete e.crossing;e.rest=2;
 e.progress=Math.max(0,e.progress+n*(e.boss?.4:1));
}
export function issueCommand(g,key,point={}){
 const c=roster(g).get(key);
 if(!c||g.phase!=="combat")return "Command unavailable.";
 const {t}=c;
 if(c.modes){
  if(!c.modes.includes(point.mode))return "Choose a mode.";
  if(point.mode===(g.orders?.[key]??c.modes[0]))return null;
  if(g.modeReady?.[key]>(g.modeTime??0))return "Still recharging.";
  (g.orders??={})[key]=point.mode;
  (g.modeReady??={})[key]=(g.modeTime??0)+MODE_COOLDOWN;
  return null;
 }
 if(g.readyAt?.[key]>g.time)return "Still recharging.";
 if(c.aim==="tile"&&!inside(point.x,point.z))return "Choose a tile.";
 const foes=g.enemies.filter(e=>targetable(t,e,key==="ward4"||key==="ward5")&&rootFraction(t,e)>0).sort((a,b)=>b.progress-a.progress);
 const victim=foes.find(e=>e.id===point.mobId);
 if(c.aim==="enemy"&&!victim)return "Tap a visible, vulnerable enemy.";
 const near=(p,r)=>foes.filter(e=>dist(p,e)<=r);
 let targets=foes;
 if(c.aim==="tile")targets=near(point,key==="gun4"?2:2.5);
 if(key==="puppet5")targets=targets.filter(e=>!e.boss&&!e.controlImmune&&!e.controlLock).slice(0,8);
 if(key==="venom4")targets=foes.filter(e=>e.statuses?.corrosion>0).slice(0,12);
 if(key==="thread4")targets=foes.filter(e=>e.linkTime>0);
 if(key==="phoenix4"){
  const x=point.x-t.x,z=point.z-t.z,l=Math.hypot(x,z);
  targets=foes.filter(e=>l&&x*(e.x-t.x)+z*(e.z-t.z)>0&&Math.abs(x*(e.z-t.z)-z*(e.x-t.x))<l);
 }
 if(["clock4","clock5","wind4","wind5"].includes(key))targets=targets.filter(e=>!e.controlImmune);
 if(!targets.length&&key!=="phoenix5"&&c.aim!=="tower")return "No valid targets yet.";
 const impact=(e,m,fx)=>skillImpact(g,t,e,{m,fx});
 switch(key){
 case "puppet4":g.discharge=t.stage===5?{source:t.id,ids:[],next:0}:null;g.focusId=victim.id;g.focusUntil=g.time+6;shotEvent(g,t,victim);break;
 case "puppet5":
  for(const e of targets){
   Object.assign(e,{possessed:8,possessedBy:t.id,controlLock:11,mobAttackClock:0,puppetArc:true,possessionDamage:Math.min(e.maxHp*.13,t.budgetDps*1.4)});
   shotEvent(g,t,e);
  }break;
 case "clock4":for(const e of targets){shiftEnemy(e,-3);shotEvent(g,t,e);}break;
 case "clock5":case "wind5":case "ward5":
  for(const e of targets){
   if(key==="ward5")e.exposedUntil=g.time+5;
   if(!e.controlImmune)e[key==="wind5"?"reverseUntil":"stopUntil"]=g.time+(key==="ward5"?3:4)*(e.boss?.4:1);
   shotEvent(g,t,e);
  }break;
 case "phoenix4":for(const e of targets.slice(0,12))impact(e,1.2,"burn");break;
 case "phoenix5":
  if(g.rebirth)return "Rebirth already used or armed.";
  g.rebirth="armed";break;
 case "venom4":for(const e of targets){e.statuses.corrosion=0;impact(e,1.25);}break;
 case "venom5":
  g.epidemic={id:t.id,end:g.time+8,next:g.time+1};
  for(const e of targets)impact(e,.65,"corrosion");break;
 case "storm4":for(const e of near(victim,1.8))impact(e,e===victim?3:.4,"stun");break;
 case "storm5":g.networkUntil=g.time+7;break;
 case "book4":case "book5":{
  const copy=g.towers.find(v=>v.x===point.x&&v.z===point.z&&v.damage>0);
  if(!copy)return "Choose a damage tower.";
  g.echo={id:copy.id,end:g.time+(key==="book4"?6:12),bonus:key==="book4"?.5:1};break;
 }
 case "wind4":case "thread4":{
  const anchor=key==="wind4"?targets.reduce((a,b)=>dist(a,point)<dist(b,point)?a:b):targets.at(-1);
  for(const e of targets){shiftEnemy(e,Math.min(0,anchor.progress-e.progress));impact(e,.55,"slow");}break;
 }
 case "gun4":case "gun5":for(const e of targets.slice(0,key==="gun4"?8:24))impact(e,key==="gun4"?1.65:1.2);break;
 case "thread5":for(const e of targets.slice(0,16)){e.linkTime=6;e.linkShare=.25;e.wovenUntil=g.time+6;shotEvent(g,t,e);}break;
 case "ward4":for(const e of targets){e.exposedUntil=g.time+5;e.erosion=Math.max(.25,e.erosion||0);e.erosionTime=5;shotEvent(g,t,e);}break;
 default:return "Command unavailable.";
 }
 (g.readyAt??={})[key]=g.time+c.cd;
 return null;
}
function updateOrders(g){
 const modes=g.modes={};
 for(const t of g.towers)for(const c of t.commands??[])if(c.modes)modes[c.key]=g.orders?.[c.key]??c.modes[0];
 if(!modes.puppet)delete g.focusUntil;
 if(!modes.storm)delete g.networkUntil;
 if(!modes.book)delete g.echo;
 if(!modes.phoenix&&g.rebirth==="armed")delete g.rebirth;
 if(g.epidemic?.end>g.time&&g.epidemic.next<=g.time){
  g.epidemic.next++;
  const t=g.towers.find(t=>t.id===g.epidemic.id);
  const sources=g.enemies.filter(e=>living(e)&&e.statuses?.corrosion>0);
  if(t)for(const e of g.enemies)if(targetable(t,e)&&!e.statuses?.corrosion&&sources.some(s=>dist(e,s)<2))skillImpact(g,t,e,{m:.3,fx:"corrosion"});
 }
}

function combatTowers(game,dt,rng){
 const modes=game.modes,order=priorities(game,modes);
 const active=!!modes.puppet;
 if(modes.thread&&modes.thread!=="Normal"&&!(game.linkNext>game.time)){
  const owner=game.towers.find(t=>t.commands?.some(c=>c.key==="thread"));
  if(owner){
   const sorted=game.enemies.filter(e=>targetable(owner,e)&&rootFraction(owner,e)).sort((a,b)=>modes.thread==="First"?b.progress-a.progress:b.hp-a.hp);
   for(const e of sorted.slice(0,3)){e.linkTime=Math.max(e.linkTime??0,2);e.linkShare=Math.max(.16,e.linkShare??0);}
   game.linkNext=game.time+2;
  }
 }

 const towers=game.towers;
 for(const e of game.enemies){
  e.revealed=!e.invisible||e.exposedUntil>game.time||towers.some(t=>(t.detection??0)>0&&dist(t,e)<=t.detection);
  e.curseTime=Math.max(0,(e.curseTime??0)-dt);if(!e.curseTime)e.curse=0;
  if(isAlly(e)){
   e.possessed=Math.max(0,e.possessed-dt);e.mobAttackClock=(e.mobAttackClock??0)-dt;
   if(e.mobAttackClock<=0&&isAlly(e)){
    const victim=game.enemies.filter(v=>v!==e&&living(v)&&!isAlly(v)&&dist(v,e)<=1.35).sort((a,b)=>dist(a,e)-dist(b,e))[0];
    if(victim){damageEnemy(game,e.possessedBy,victim,e.possessionDamage*(1+(victim.curse??0)));if(e.puppetArc){
      const next=game.enemies.find(n=>n!==victim&&living(n)&&!isAlly(n)&&dist(n,victim)<1.6);
      if(next)damageEnemy(game,e.possessedBy,next,e.possessionDamage*.4);
     }
     damageEnemy(game,e.possessedBy,e,Math.min(e.maxHp*.04,victim.maxHp*.025));e.mobAttackClock=.65;}
   }
  }
 }
 for(const t of towers){
  if(t.artifact&&!["relay","forge","well"].includes(t.artifact)){
   const foes=game.enemies.filter(e=>targetable(t,e)&&rootFraction(t,e)>0&&dist(t,e)<=(t.artifact==="fence"?6:t.range)).sort(order);
   tickArtifact(game,t,dt,foes,{
    strike:(e,m,from=t)=>attack(game,t,e,t.budgetDps*m,1,false,false,from)&&shotEvent(game,t,e,from,from===t?0:1),
    status:(e,id)=>{if(!e.controlImmune)applyTowerStatuses(e,{...t,abilities:[id]});},
    shift:shiftEnemy,charm:e=>controlEnemy(game,{...t,special:"possess"},e)
   });
  }
  if(t.sig)stepSignature(game,t,dt,skillTarget,skillImpact);
  const power=t.power??basePower[t.root]??"single",s=stageOf(t),boost=boostsFor(t,towers,game.time);
  if(power==="boost"||power==="vision")continue;
  if(modes.book==="Reach"||modes.ward==="Reach")boost.range+=.07;
  if(modes.book==="Tempo"||modes.ward==="Tempo"||modes.clock==="Haste")boost.speed+=.05;
  const mode=t.stage>=3?modes[t.commands?.[0]?.key]:null;
  const {range,interval,damage}=boostedCombatStats(t,boost);
  const radius=t.effectRadius*(mode==="Heavy"?.75:mode==="Wide"?1.35:1);
  const candidates=game.enemies.filter(e=>targetable(t,e)&&dist(t,e)<=range&&(!active||rootFraction(t,e)>0)).sort(order);
  const target=candidates[0];
  const focus=active&&game.focusUntil>game.time&&target?.id===game.focusId&&!t.fixedTarget;
  t.cooldown=(t.cooldown??0)-dt*(focus?1.2:1);
  const dmg=damage*(mode==="Heavy"?1.25:mode==="Wide"?.8:1)*(boost.critical>0&&rng()<boost.critical?1.65:1);
  if(power==="summoner"){
   t.summons??=[];
   if(t.cooldown<=0&&t.summons.length<Math.min(4,s)){t.summons.push({x:t.x,z:t.z,life:12,clock:0});t.cooldown=interval;}
   for(const unit of t.summons){unit.life-=dt;unit.clock-=dt;const victim=game.enemies.filter(e=>targetable(t,e)&&dist(t,e)<=range+1).sort(active?order:(a,b)=>dist(unit,a)-dist(unit,b))[0];if(!victim)continue;
    const d=dist(unit,victim);if(d>.45){const step=Math.min(d,dt*3);unit.x+=(victim.x-unit.x)*step/d;unit.z+=(victim.z-unit.z)*step/d;}
    else if(unit.clock<=0){attack(game,t,victim,(t.budgetDps??dmg/interval)*.8/Math.min(4,s)*.7*(1+boost.power),1,false);shotEvent(game,t,victim,unit);unit.clock=.7/(1+boost.speed);}
   }t.summons=t.summons.filter(u=>u.life>0);continue;
  }
  if(t.pendingImpact){
   t.pendingImpact.time-=dt;
   if(t.pendingImpact.time<=0){const p=t.pendingImpact;for(const e of game.enemies.filter(e=>targetable(t,e,true)&&dist(p,e)<=radius).sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,power==="nuker"?12:8))attack(game,t,e,p.damage,1,false,true);t.pendingImpact=null;}
  }
  if(t.cooldown>0)continue;
  if(power==="curse"){
   if(mode==="Acid"||mode==="Numbing")for(const e of candidates.slice(0,t.targetLimit??5))if(rootFraction(t,e)&&!e.elementImmunities?.includes("poison")){
    applyTowerStatuses(e,{...t,abilities:mode==="Numbing"&&!e.controlImmune?["corrosion","slow"]:["corrosion"]});
    if(mode==="Acid"){e.erosion=Math.max(e.erosion??0,.12);e.erosionTime=2;}
   }
   const v=t.utility??.12;for(const e of candidates.slice(0,t.targetLimit??5)){if(!rootFraction(t,e))continue;e.curse=Math.max(e.curse??0,v);e.curseTime=2.3;if(t.special?.includes("link")){e.linkTime=2.3;e.linkShare=v;}if(t.special?.includes("slow"))applyTowerStatuses(e,{...t,abilities:["slow"]});if(t.special?.includes("contagion")){for(const n of game.enemies.filter(n=>n!==e&&targetable(t,n,true)&&dist(n,e)<1.3).slice(0,2)){if(rootFraction(t,n)){n.curse=Math.max(n.curse??0,v*.65);n.curseTime=2.3;}}}shotEvent(game,t,e);}
   t.cooldown=interval;continue;
  }
  if(power==="artillery"||power==="nuker"){
   if(t.pendingImpact)continue;
   if(t.special?.includes("accumulate")){
    t.storedEnergy=(t.storedEnergy??0)+candidates.length*dt;
    if(t.storedEnergy<8)continue;
    t.storedEnergy=0;
   }
   const p=t.fixed&&(!active||t.fixedTarget)?impactPoint(t,game.route):target;
   if(!p)continue;
   t.pendingImpact={x:p.x,z:p.z,damage:dmg,time:power==="nuker"?.85:.55};
   shotEvent(game,t,{x:p.x,z:p.z});t.cooldown=interval;continue;
  }
  if(power==="trap"){
   const p=t.fixedTarget??impactPoint(t,game.route);
   if(!t.trap)t.trap={x:p.x,z:p.z};
   const near=game.enemies.filter(e=>targetable(t,e,true)&&dist(t.trap,e)<=t.effectRadius);
   if(!near.length)continue;
   for(const e of near.slice(0,4))attack(game,t,e,dmg,1,true,true,t.trap);
   t.trap=null;t.cooldown=interval;continue;
  }
  if(power==="area"||power==="pulse"){
   const near=game.enemies.filter(e=>targetable(t,e,true)&&dist(t,e)<=Math.min(range,radius*(1+boost.range))).sort(order);
   if(!near.length)continue;
   t.fieldCast={sequence:(t.fieldCast?.sequence??0)+1,radius:Math.min(range,t.effectRadius*(1+boost.range))};
   for(const [i,e] of near.slice(0,power==="area"?Math.max(5,t.targetLimit??5):7).entries())attack(game,t,e,dmg,1,i===0&&power==="pulse",true);
   t.cooldown=interval;continue;
  }
  if(t.design==="tempest-engine"){
   const aim=t.fixedTarget??target;
   if(!t.vortex&&aim){const dx=aim.x-t.x,dz=aim.z-t.z,len=Math.hypot(dx,dz)||1;t.vortex={x:t.x,z:t.z,dx:dx/len,dz:dz/len,life:2.5};t.cooldown=interval;}
   if(t.vortex){const v=t.vortex;v.x+=v.dx*.5;v.z+=v.dz*.5;v.life-=interval;for(const e of game.enemies.filter(e=>targetable(t,e,true)&&dist(v,e)<1.1).slice(0,5))attack(game,t,e,dmg*.7,1,false,true);if(v.life<=0)t.vortex=null;t.cooldown=interval;}
   continue;
  }
  if(!target)continue;
  t.hitCount=(t.hitCount??0)+1;
  if(power==="control"){
   if(t.special?.includes("possess")||t.special?.includes("rewind")||t.special?.includes("freeze")){
    for(const e of candidates.slice(0,t.special.includes("possess")?Math.min(3,s):Math.min(5,s+1))){controlEnemy(game,t,e);shotEvent(game,t,e);}
   }else attack(game,t,target,dmg);
  }else if(power==="executioner"){
   attack(game,t,target,dmg);if(!target.boss&&rootFraction(t,target)>0&&target.hp>0&&target.hp/target.maxHp<=Math.min(.12,.03+s*.02))damageEnemy(game,t.id,target,target.hp);
  }else if(power==="beam"){
   t.beamCharge=t.beamTarget===target.id?Math.min(1,(t.beamCharge??0)+interval/2):0;t.beamTarget=target.id;attack(game,t,target,dmg*(.7+t.beamCharge*.95));
  }else if(power==="multi"){
   candidates.slice(0,t.targetLimit??2).forEach(e=>attack(game,t,e,dmg));
  }else if(power==="chain"){
   let e=target,source=t;const hit=new Set();
   for(let i=0;i<(mode==="Surge"?1:Math.min(5,s+2))&&e;i++){
    attack(game,t,e,dmg,Math.pow(.68,i),true,false,source,i);
    source=e;hit.add(e.id);const prev=e;e=game.enemies.filter(n=>targetable(t,n)&&!hit.has(n.id)&&dist(prev,n)<=2.0).sort((a,b)=>dist(prev,a)-dist(prev,b))[0];}
  }else if(power==="piercing"||power==="directional"){
   const aim=t.fixedTarget??target,dx=aim.x-t.x,dz=aim.z-t.z,length=Math.hypot(dx,dz)||1;
   const line=candidates.filter(e=>{const x=e.x-t.x,z=e.z-t.z,d=Math.hypot(x,z)||1,along=(x*dx+z*dz)/length;return along>0&&(power==="directional"?along/d>=.72:Math.abs(x*dz-z*dx)/length<.38);}).sort((a,b)=>dist(a,t)-dist(b,t));
   if(active&&!t.fixedTarget)line.sort(order);
   const volley=line.slice(0,mode==="Pierce"?1:power==="piercing"?3:5);
   // Send one continuous pass through a line, or one feather per fan target.
   const before=game.shots.length;
   volley.forEach((e,i)=>attack(game,t,e,dmg,mode==="Pierce"?1.65:power==="piercing"?[1,.55,.35][i]:1,power==="directional"||i===0));
   if(power==="piercing"&&game.shots.length>before&&volley.length>1){
    const last=volley.at(-1);
    game.shots.at(-1).through={x:last.x,z:last.z,id:last.id};
   }
  }else if(power==="splash"){
   attack(game,t,target,dmg);for(const e of game.enemies.filter(e=>e!==target&&targetable(t,e,true)&&dist(e,target)<=radius).slice(0,6))attack(game,t,e,dmg,.45,false,true);
  }else attack(game,t,target,dmg);
  t.cooldown=interval;
 }
}

// Both packs share the active wave clock, including late spawns and summons.
export function waveSpeed(seconds) {
  if(seconds>=60)return 1.5;
  if(seconds>=30)return 1;
  if(seconds>=15)return .85;
  return .75;
}

export function stepCombat(game,dt,rng=Math.random,elapsed=dt) {
  if(game.race?game.phase==="gameover":game.phase!=="combat") return;
  // Render-only events survive the final kill and chapter transition; never retain dead combat targets.
  game.mobDeaths=[];game.mobEscapes=[];
  if(!game.race)game.modeTime=(game.modeTime??0)+Math.max(0,elapsed);
  // Count active seconds before applying the simulation or command speed.
  if(game.turbo&&!game.race){
    game.waveSeconds=(game.waveSeconds??0)+Math.max(0,elapsed);
    game.rushSpeed=waveSpeed(game.waveSeconds);
  }
  dt=Math.min(Math.max(dt,0),.1)*(game.turbo?1.5:1);
  game.time+=dt;
  if(game.race){
    for(const group of game.activeWaves){
      group.clock+=dt;
      if(group.spawned<group.plan.roster.length&&group.clock>=group.interval){group.clock-=group.interval;spawnEnemy(game,group);}
    }
  }else if(game.turbo){
    const [first,second]=game.groups;
    for(const group of game.groups){
      if(group===second && first.spawned<Math.ceil(first.plan.roster.length*0.7))break;
      const {roster}=group.plan,i=group.spawned;
      if(i>=roster.length)continue;
      const swarm=roster[i].id==="bat"&&roster[i-1]?.id==="bat";
      const delay=group.interval*(swarm?.42:1);
      group.clock+=dt;
      if(group.clock>=delay){
        group.clock-=delay;
        spawnEnemy(game,group);
        game.spawned++;
      }
    }
  }else if(game.spawned<game.spawnTotal){
    game.spawnClock+=dt;
    const pack=game.wavePlans?.[0]?.roster;
    const swarm=pack?.[game.spawned]?.id==="bat"&&pack[game.spawned-1]?.id==="bat";
    const spawnInterval=game.spawnInterval*(swarm?.42:1);
    if(game.spawned<game.spawnTotal && game.spawnClock>=spawnInterval) {
      game.spawnClock-=spawnInterval;
      spawnEnemy(game);
    }
  }
  updateOrders(game);
  // Count active screen time before creating this tick's summons. Fast-forward
  // must not let a child reach the exit while its spawn animation is hidden.
  for(const e of game.enemies){
    if(e.emerging>0)e.emerging=Math.max(0,e.emerging-Math.max(0,elapsed));
  }
  tickAbilities(game,dt);
  const routes=game.race?new Map(game.activeWaves.map(w=>[w.wave,w.route])):null;
  for(const enemy of game.enemies) {
    const route=enemy.liveRoute??routes?.get(enemy.wave)??game.route;
    enemy.erosionTime=Math.max(0,(enemy.erosionTime??0)-dt);if(!enemy.erosionTime)enemy.erosion=0;enemy.linkTime=Math.max(0,(enemy.linkTime??0)-dt);const distance=advanceMobStatuses(enemy,dt,(source,hpBefore,amount)=>{enemy.quiet=0;recordRoundDamage(game,source,hpBefore,amount)});
    if(enemy.hp<=0)continue;
    if(enemy.summoned||enemy.variant==="shard"){
      enemy.emerging??=.8;
      if(enemy.emerging>0)continue;
    }
    const step=(enemy.possessed??0)>0||enemy.stopUntil>game.time?0:distance*(game.rushSpeed??1)*(enemy.speedScale??1)*(game.modes.clock==="Delay"&&!enemy.controlImmune?.94:1);
    if(enemy.reverseUntil>game.time&&step>0){shiftEnemy(enemy,-step);enemy.progress=Math.max(0,enemy.progress); }
    // Rewind effects must not walk back through a newly built wall.
    if(enemy.rewindFloor&&!enemy.crossing)enemy.progress=Math.max(enemy.progress,enemy.rewindFloor);
    const travel=enemy.reverseUntil>game.time?0:step;
    if(enemy.flying){
      advanceFlight(enemy,route,travel,checkpointIndices);
    }else if(enemy.variant==="scribe"?(enemy.phaseCharges>0||enemy.crossing||enemy.walk):movement(enemy.variant).reach){
      const wasCrossing=enemy.crossing;
      advanceCrossing(enemy,route,travel,enemy.stopUntil>game.time?0:dt,checkpointIndices,game.race?game.activeWaves.find(w=>w.wave===enemy.wave)?.blocks:game.crossingBlocks);
      if(enemy.variant==="scribe"&&!wasCrossing&&enemy.crossing)enemy.phaseCharges--;
    }else enemy.progress+=travel;
    // Remember the furthest live creature even if it dies or exits later this tick.
    if(enemy.hp>0)game.waveFrontier=Math.max(game.waveFrontier??-1,Math.min(enemy.progress,route.length-1));
    if(enemy.crossing||enemy.walk||(enemy.flying&&enemy.progress<route.length-1))continue;
    const index=Math.floor(enemy.progress), t=enemy.progress-index;
    if(index>=route.length-1) {const end=route.at(-1);enemy.x=end.x;enemy.z=end.z;enemy.progress=route.length-1;enemy.escaped=true;continue;}
    const a=route[index],b=route[index+1];
    enemy.x=a.x+(b.x-a.x)*t;enemy.z=a.z+(b.z-a.z)*t;
  }
  combatTowers(game,dt,rng);
  for(const shot of game.shots) shot.ttl-=dt;
  game.shots=game.shots.filter(s=>s.ttl>0);
  const survived=[];
  game.fallen=game.enemies.filter(e=>e.hp<=0&&!e.escaped);
  for(const e of game.enemies){
    if(e.escaped&&e.hp>0) {const before=game.lives;const damage=Math.min(before,escapeDamage(e));game.lives=before-damage;if(!game.lives&&game.rebirth==="armed"){game.lives=1;game.rebirth="spent";}if(damage>0)game.mobEscapes.push({...e,damage,loss:MAX_PURITY-game.lives});continue;}
    if(e.hp<=0) {
      if(e.variant==="revenant")splitRevenant(game,e,survived);
      game.kills++;game.mobDeaths.push({id:e.id,variant:e.variant,flying:e.flying,categoryColor:e.categoryColor,tier:e.tier,boss:e.boss,x:e.x,z:e.z,progress:e.progress,statuses:{...e.statuses},hp:e.hp,maxHp:e.maxHp});continue;}
    survived.push(e);
  }
  game.enemies=survived;
  if(!survived.length)for(const t of game.towers)t.haze=0;
  if(game.lives===0) {game.phase="gameover";game.message="The final parchment is completely stained. The Atlas is lost.";return;}
  if(game.race){
    const live=new Set(game.enemies.map(e=>e.wave));
    game.activeWaves=game.activeWaves.filter(w=>w.spawned<w.plan.roster.length||live.has(w.wave));
    return;
  }
  if(game.spawned===game.spawnTotal && game.enemies.length===0) {
    beginNextWave(game,rng);
    if(!game.turbo)game.message=isBossWave(game.wave)?"Boss chapter ahead! Prepare your five Atlas elements.":"Chapter defended! Build your next five Atlas elements.";
  }
}

/** Race keeps the existing combat rules but owns the global chapter clock. */
export function enableRace(game){
  game.race=true;
  game.activeWaves=[];
  return game;
}
export function raceCleared(game){
  return !!game.race&&game.lives>0&&game.activeWaves.length===0&&game.enemies.length===0;
}
// A global launch snapshots each board without consuming its current hand.
export function launchRaceWave(game,plan){
  const interval=waveStats(plan.wave).spawnInterval;
  game.activeWaves.push({wave:plan.wave,plan,blocks:occupiedCells(game),route:game.route.map(p=>({...p})),spawned:0,clock:interval,interval});
}
