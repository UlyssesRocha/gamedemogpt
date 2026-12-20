export const MODE_COOLDOWN=30;
// One command per school, shared by duplicates. The first mode preserves automatic play.
export const schools={
 puppet:["Targeting",["First","Strongest","Weakest","Boss","Air","Cluster"],"All towers prioritise progress, current HP, bosses, flyers or dense groups within reach.",
 "Focus fire","enemy","All towers prioritise this enemy and fire 20% faster at it for 6s.",
 "Grand performance","tile","Possess up to eight nearby non-boss enemies for 8s."],
 clock:["Clock",["Normal","Haste","Delay"],"Haste speeds allied attacks by 5%. Delay slows susceptible enemies by 6%.",
 "Rewind","tile","Send nearby enemies back three tiles. Bosses resist.",
 "Time stop","","Stop enemy movement for 4s. Bosses resist."],
 phoenix:["Plumage",["Normal","Pierce","Burst"],"Pierce concentrates fire on the lead target. Burst spreads fire around it.",
 "Fire flight","tile","Burn enemies along a line from the phoenix through this tile.",
 "Rebirth","","Survive one fatal leak with 1 purity. Once per match."],
 venom:["Venom",["Normal","Acid","Numbing"],"Add armour erosion or a slow to venom hits.",
 "Detonate","","Consume corrosion on up to 12 foes for burst damage.",
 "Epidemic","","Infect the wave. Infected enemies spread corrosion for 8s."],
 storm:["Current",["Normal","Arc","Surge"],"Arc hits one extra neighbour. Surge concentrates damage on one enemy.",
 "Lightning","enemy","Strike one enemy and stun nearby foes.",
 "Storm network","","For 7s, every attacking tower arcs damage to a neighbour once per second."],
 book:["Script",["Normal","Reach","Tempo"],"Give all towers 7% more range or 5% more attack speed.",
 "Echo","tower","Repeat a damage tower’s attacks for 6s at half strength.",
 "Living copy","tower","Duplicate a damage tower’s hits for 12s."],
 wind:["Gale",["Normal","Repel","Gather"],"Push enemies back or pull the front runners toward the group.",
 "Tornado","tile","Pull enemies toward the chosen point along their path.",
 "Headwind","","Drive susceptible enemies backwards for 4s."],
 gun:["Shells",["Normal","Heavy","Wide"],"Trade blast radius for damage or damage for a wider blast.",
 "Bombard","tile","Strike up to eight enemies within two tiles.",
 "Barrage","","Bombard up to 24 enemies across the map."],
 thread:["Threads",["Normal","First","Strongest"],"Link the front runners or the toughest enemies for shared damage.",
 "Draw tight","","Pull linked enemies back to the rearmost link.",
 "Fate weave","","Share damage between up to 16 enemies across the map for 6s."],
 ward:["Formation",["Normal","Reach","Tempo"],"Choose extra range or faster fire for the defence.",
 "Expose","tile","Reveal enemies in the area and increase damage taken by 25% for 5s.",
 "Sanctuary","","Reveal all enemies and freeze susceptible foes for 3s."]
};
export function school(t){
 const d=t.design;
 if(d==="puppet-master")return "puppet";
 if(/chronos|stasis|tension-clock/.test(d))return "clock";
 if(d==="phoenix-fold")return "phoenix";
 if(/venom|blight|patient-zero|miasma|toxic|spore/.test(d))return "venom";
 if(/coil|incandescent|prism/.test(d))return "storm";
 if(/script|folio|codex|manuscript/.test(d))return "book";
 if(/tempest|sandstorm|harrier/.test(d))return "wind";
 if(/loom|silk|suture|binding/.test(d))return "thread";
 if(/artillery|nuker|splash/.test(t.power))return "gun";
 return "ward";
}
export function commands(t){
 if(!(t.stage>=3))return [];
 const k=school(t),s=schools[k];
 return [{key:k,label:s[0],modes:s[1],hint:s[2],cd:0},
 ...[3,6].slice(0,t.stage-3).map(i=>({key:k+(i===3?4:5),label:s[i],aim:s[i+1],hint:s[i+2],cd:i===3?30:90}))];
}
export function roster(g){
 const out=new Map();
 for(const t of g.towers)for(const c of t.commands??[]){
  if(!out.has(c.key)||out.get(c.key).t.stage<t.stage)out.set(c.key,{...c,t});
 }
 return out;
}
export function priorities(g,modes){
 const focus=g.focusUntil>g.time&&modes.puppet?g.focusId:null;
 const mode=modes.puppet;
 const density=new Map();
 const score=e=>{
  if(e.id===focus)return Infinity;
  if(mode==="Strongest")return e.hp;
  if(mode==="Weakest")return -e.hp;
  if(mode==="Air")return +!!e.flying;
  if(mode==="Boss")return +!!e.boss;
  if(mode==="Cluster"){
   if(!density.has(e))density.set(e,g.enemies.filter(n=>n.hp>0&&!n.escaped&&!n.possessed&&(!n.invisible||n.revealed)&&Math.hypot(n.x-e.x,n.z-e.z)<=1.5).length);
   return density.get(e);
  }
  return 0;
 };
 return (a,b)=>score(b)-score(a)||b.progress-a.progress;
}
