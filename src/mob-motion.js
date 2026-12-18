// Pure timing and motion helpers. All lifecycle effects are renderer-only.
export const MOB_ANIMATION_PROFILES=Object.freeze({
  blot:{spawn:530,death:850,style:"liquid",motion:"liquid"},
  spider:{spawn:540,death:920,style:"shatter",motion:"walker"},
  crawler:{spawn:570,death:1050,style:"shatter",motion:"walker"},
  wisp:{spawn:470,death:900,style:"spectral",motion:"hover"},
  fox:{spawn:470,death:900,style:"spectral",motion:"hover"},
  mask:{spawn:470,death:900,style:"spectral",motion:"hover"},
  jelly:{spawn:470,death:900,style:"spectral",motion:"hover"},
  scarab:{spawn:650,death:1200,style:"shatter",motion:"walker"},
  serpent:{spawn:620,death:1050,style:"liquid",motion:"slither"},
  quill:{spawn:550,death:1050,style:"shatter",motion:"walker"},
  moth:{spawn:520,death:950,style:"spectral",motion:"hover"},
  dragonfly:{spawn:520,death:950,style:"spectral",motion:"hover"},
  ray:{spawn:520,death:950,style:"spectral",motion:"hover"},
  wax:{spawn:760,death:1400,style:"melt",motion:"heavy"},
  scribe:{spawn:850,death:2500,style:"bossSpectral",motion:"hover"},
  raven:{spawn:620,death:1000,style:"shatter",motion:"hover"},
  bat:{spawn:350,death:740,style:"liquid",motion:"hover"},
  mantis:{spawn:550,death:950,style:"shatter",motion:"walker"},
  worm:{spawn:650,death:1050,style:"liquid",motion:"slither"},
  hopper:{spawn:500,death:950,style:"liquid",motion:"bound"},
  hare:{spawn:500,death:950,style:"liquid",motion:"bound"},
  ram:{spawn:500,death:950,style:"liquid",motion:"bound"},
  cricket:{spawn:500,death:950,style:"liquid",motion:"bound"},
  shard:{spawn:200,death:710,style:"shatter",motion:"hover"},
  burrower:{spawn:630,death:1100,style:"liquid",motion:"slither"},
  mole:{spawn:630,death:1100,style:"liquid",motion:"slither"},
  pangolin:{spawn:630,death:1100,style:"liquid",motion:"slither"},
  squid:{spawn:630,death:1100,style:"liquid",motion:"slither"},
  revenant:{spawn:650,death:1300,style:"shatter",motion:"hover"},
  mirror:{spawn:520,death:1000,style:"spectral",motion:"hover"},
  bloom:{spawn:700,death:1350,style:"wilt",motion:"organic"},
  boss:{spawn:900,death:2500,style:"bossShatter",motion:"heavy"},
  unwritten:{spawn:1000,death:2500,style:"bossSpectral",motion:"hover"}
});
export const mobAnimationProfile=id=>MOB_ANIMATION_PROFILES[id]??MOB_ANIMATION_PROFILES.blot;
export const clamp01=x=>Math.min(1,Math.max(0,x));
export const smooth=x=>{const q=clamp01(x);return q*q*(3-2*q);};
export const easeOut=x=>1-(1-clamp01(x))**3;
export const angleDelta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
export function smoothHeading(from,to,dt){return from+angleDelta(from,to)*(1-Math.exp(-Math.max(0,dt)*17));}
export const spawnDuration=id=>mobAnimationProfile(id).spawn;
export const deathDuration=(id,style,reduced=false)=>{
  const profile=mobAnimationProfile(id),boss=profile.style.startsWith("boss");
  return 2*(reduced?240:boss?profile.death:style==="frozen"?620:style==="burning"?850:profile.death);
};
export const isSpectralDeath=style=>["spectral","burning","bossSpectral"].includes(style);
export const isShatterDeath=style=>["shatter","frozen","bossShatter"].includes(style);
export function deathStyle(enemy){
  if((enemy.statuses?.freeze??0)>0)return "frozen";
  if((enemy.statuses?.burn??0)>0)return "burning";
  return mobAnimationProfile(enemy.variant).style;
}
// The left/right alternating tripods are 180 degrees apart; progress is in tiles.
export function crawlerGait(progress,index,side){
  const phase=progress*Math.PI*2/.60+(index+(side>0?1:0))*Math.PI;
  return {sweep:Math.cos(phase)*.32,lift:Math.max(0,Math.sin(phase))*.048};
}

