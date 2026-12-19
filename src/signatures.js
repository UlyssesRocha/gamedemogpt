// Atlas key, title, three ingredients, resonance condition, motif, planner tier.
// The first ingredient supplies the targeting rules and attack choreography.
export const signatures=[
  ["PVXTC","Ember Sovereign",["cinder-stamp","paper-2","poison-2"],"burn","burn","mid"],
  ["PVXTW","Master of Strings",["puppet-master","paper-2","water-2"],"wounded","link","mid"],
  ["PVXCW","Philosopher’s Crucible",["toxic-furnace","paper","water"],"corrosion","burn","early"],
  ["PVTCW","Red Quarantine",["patient-zero","paper-2","coal-2"],"packed","burn","mid"],
  ["PXTCW","Winter Tribunal",["stasis-sanctuary","thread-2","coal-2"],"air","slow","mid"],
  ["VXTCW","Serpent Kiln",["miasma-crucible","wax","thread"],"packed","link","early"],
  ["PVXTS","Testament of Dust",["binding-testament","poison-2","wax-2"],"packed","corrosion","mid"],
  ["PVXCS","Scalding Decree",["venom-script","wax-2","sand-2"],"burn","corrosion","mid"],
  ["PVTCS","Eclipse Cannon",["solar-bombard-ascendant","poison-2","thread-2"],"air","corrosion","late"],
  ["PXTCS","Brass Constellation",["seal-press","thread-2","coal-2"],"air","burn","mid"],
  ["VXTCS","Plagueheart",["toxic-furnace","thread","sand"],"burn","link","early"],
  ["PVXWS","Sunken Conservatory",["blot-garden","wax","sand"],"packed","slow","early"],
  ["PVTWS","Pendulum of Ages",["chronos-engine","paper-2","poison-2"],"packed","corrosion","mid"],
  ["PXTWS","Abbot’s Escapement",["tension-clock","paper-2","water-2"],"range","slow","mid"],
  ["VXTWS","Delta of Thorns",["blight-loom","wax","water"],"corrosion","slow","early"],
  ["PVCWS","Mirage Still",["miasma-crucible","paper","sand"],"wounded","corrosion","early"],
  ["PXCWS","Porcelain Nova",["solar-bombard","wax-2","water-2"],"air","slow","mid"],
  ["VXCWS","Saltwater Oracle",["mark-of-ruin","coal-2","water-2"],"wounded","slow","mid"],
  ["PTCWS","Cathedral of Light",["glass-prism","paper","thread"],"air","burn","early"],
  ["VTCWS","Fever Dynamo",["patient-zero","coal-2","sand-2"],"corrosion","burn","mid"],
  ["XTCWS","Obsidian Shuttle",["incandescent-loom","wax","water"],"slow","slow","early"],
  ["PVXTF","Raven’s Verdict",["venom-stamp","paper","thread"],"air","stun","early"],
  ["PVXCF","Midnight Scribe",["venom-quill","wax","coal"],"packed","burn","early"],
  ["PVTCF","Cinder Murmuration",["phoenix-fold","poison","thread"],"packed","corrosion","early"],
  ["PXTCF","Immortal Folio",["phoenix-fold","wax","thread"],"air","link","early"],
  ["VXTCF","Widow’s Diadem",["viper-web","wax-2","coal-2"],"packed","burn","mid"],
  ["PVXWF","Inkwell of Echoes",["venom-font","paper","feather"],"slow","corrosion","early"],
  ["PVTWF","Riverine Parliament",["whisper-crane","poison-2","water-2"],"packed","corrosion","late"],
  ["PXTWF","Solstice Bell",["stasis-sanctuary","thread-2","feather-2"],"slow","link","mid"],
  ["VXTWF","Oath of Rime",["frost-seal","poison-2","thread-2"],"packed","corrosion","mid"],
  ["PVCWF","Thunderbird",["tempest-engine","paper-2","poison-2"],"packed","corrosion","mid"],
  ["PXCWF","Dawn Reborn",["phoenix-fold","wax","water"],"air","slow","early"],
  ["VXCWF","Sulphur Cyclone",["tempest-engine","poison-2","wax-2"],"burn","corrosion","mid"],
  ["PTCWF","Skyfire Meridian",["overcharge-spindle-ascendant","paper-2","water-2"],"speed","burn","late"],
  ["VTCWF","Thunderheart",["steam-coil","poison","feather"],"packed","corrosion","early"],
  ["XTCWF","Aurum Governor",["overcharge-spindle-ascendant","wax-2","water-2"],"range","slow","late"],
  ["PVXSF","Viper’s Dividend",["venom-quill","wax","sand"],"air","slow","early"],
  ["PVTSF","Dustbound Covenant",["binding-testament","poison-2","feather-2"],"wounded","corrosion","mid"],
  ["PXTSF","Falcon Regent",["dune-harrier","paper","thread"],"air","link","early"],
  ["VXTSF","Scorpion Empress",["venom-stamp","thread","sand"],"wounded","stun","early"],
  ["PVCSF","Helios Quill",["solar-bombard-ascendant","poison-2","feather-2"],"air","link","late"],
  ["PXCSF","Dynasty Mortar",["ash-kite","paper","wax"],"packed","burn","early"],
  ["VXCSF","Cinder Talon",["ash-kite","poison","wax"],"burn","corrosion","early"],
  ["PTCSF","Sunweft",["incandescent-loom","paper","feather"],"air","link","early"],
  ["VTCSF","Blight Maelstrom",["blight-loom","coal","feather"],"packed","burn","early"],
  ["XTCSF","Grand Finale",["signal-rocket","thread","sand"],"air","burn","early"],
  ["PVWSF","Ripple Canticle",["skipping-droplet","paper","sand"],"corrosion","link","early"],
  ["PXWSF","Glacial Sentinel",["frost-quill","paper","wax"],"packed","slow","mid"],
  ["VXWSF","Brine Chalice",["venom-font","sand","feather"],"wounded","slow","early"],
  ["PTWSF","Voice of the Atlas",["far-reaching-quill","thread-2","sand-2"],"critical","link","mid"],
  ["VTWSF","Ouroboros Clock",["chronos-engine","poison-2","feather-2"],"wounded","corrosion","mid"],
  ["XTWSF","Hourglass Undertow",["tide-stamp","thread","feather"],"slow","link","early"],
  ["PCWSF","Broken Aurora",["glass-prism","paper","feather"],"air","slow","early"],
  ["VCWSF","Plague Hurricane",["tempest-engine","poison-2","sand-2"],"corrosion","corrosion","mid"],
  ["XCWSF","Leviathan’s Throne",["tempest-engine","wax-2","sand-2"],"slow","erosion","mid"],
  ["TCWSF","Eye of the Tempest",["tempest-engine","thread-2","sand-2"],"slow","link","mid"],
];
const targets={air:"fliers",burn:"burning enemies",slow:"slowed enemies",corrosion:"poisoned enemies",wounded:"enemies below half health",packed:"enemies within 1.5 tiles of another foe"};
const verbs={slow:"Slows",link:"Links",corrosion:"Poisons",burn:"Ignites",stun:"Stuns",erosion:"Erodes armour on"};
export function resonanceText(power,trigger,extra){
 if(power==="boost")return "All attackers also gain 8% "+({speed:"attack speed",critical:"critical chance",range:"range"})[trigger]+".";
 const bonus=["control","curse"].includes(power)?"Marks "+targets[trigger]+" for 12% more incoming hit damage for 2s.":"+25% hit damage to "+targets[trigger]+".";
 return verbs[extra]+" targets. "+bonus;
}
export function resonates(trigger,e,foes){
 switch(trigger){
  case "packed":return foes.some(n=>n!==e&&n.hp>0&&!n.escaped&&!(n.possessed>0)&&Math.hypot(e.x-n.x,e.z-n.z)<=1.5);
  case "air":return e.flying;
  case "wounded":return e.hp<e.maxHp/2;
  default:return e.statuses?.[trigger]>0;
 }
}
