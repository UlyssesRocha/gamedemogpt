const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const nearest=(t,all)=>all.reduce((a,b)=>!a||distance(t,b)<distance(t,a)?b:a,null);
const inWire=(a,b,p)=>{
 const x=b.x-a.x,z=b.z-a.z,u=((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1);
 return u>0&&u<1&&Math.hypot(p.x-a.x-u*x,p.z-a.z-u*z)<.23;
};
export function linkPartner(t,towers,route){
 const options=towers.filter(b=>b!==t&&distance(t,b)<=6);
 const score=b=>route.reduce((n,p)=>n+Number(inWire(t,b,p)),0);
 return options.sort((a,b)=>score(b)-score(a)||distance(t,a)-distance(t,b))[0];
}
export function localBoost(b,t,towers){
 const kind=b.artifact;
 if(kind==="relay"){
  const ally=nearest(b,towers.filter(a=>a!==b&&a.damage>0&&distance(b,a)<=4));
  return ally===t?["power",.32+.06*b.stage]:null;
 }
 if((kind==="forge"||kind==="well")&&distance(t,b)<=2.01)
  return [kind==="forge"?"speed":"power",.14+.035*b.stage];
 return null;
}
// All transient state lives on the placed piece. Summons are effects, never
// members of the enemy roster, so they cannot leak, score or be raised again.
export function tickArtifact(g,t,dt,foes,{strike,status,shift,charm}){
 const k=t.artifact,now=g.time;
 const state=t.relic??={next:0,spirits:[]};
 const first=foes[0];
 if(k==="fence"){
  if(state.partner===undefined)state.partner=linkPartner(t,g.towers,g.route)?.id??null;
  const other=g.towers.find(b=>b.id===state.partner);
  if(!other)return;
  const crossing=foes.filter(e=>inWire(t,other,e));
  for(const e of crossing)if(!state.inside?.includes(e.id)&&!(e.arcLock>now)){
   strike(e,.9);status(e,"stun");e.arcLock=now+1.5;
   state.flash=now+.2;
  }
  state.inside=crossing.map(e=>e.id);
  return;
 }
 if(k==="charge"){
  if(!first)state.energy=Math.min(3,(state.energy??0)+dt);
  else if(t.cooldown<=dt&&state.energy){strike(first,t.interval*state.energy/3);state.energy=0;}
  return;
 }
 if(k==="raise"){
  state.spirits=state.spirits.filter(u=>u.until>now);
  for(const u of state.spirits){
   const enemy=nearest(u,foes);if(!enemy)continue;
   const d=distance(u,enemy),step=Math.min(1,dt*3/(d||1));
   u.x+=(enemy.x-u.x)*step;u.z+=(enemy.z-u.z)*step;
   if(d<.55&&u.next<=now){strike(enemy,.26,u);u.next=now+.85;}
  }
 }
 if(k!=="guard"&&state.patch?.until>now){
  const p=state.patch;
  for(const e of foes)if(!e.flying&&distance(e,p)<.72&&p.hits.length<3&&!p.hits.includes(e.id)){
   status(e,"stun");p.hits.push(e.id);strike(e,k==="spikes"?.8:.25,p);
  }
 }
 if(k==="guard"&&state.follow?.due<=now){
  const victim=foes.find(e=>e.id===state.follow.id);
  if(victim)strike(victim,.45,state.patch);
  delete state.follow;
 }
 if(state.next>now)return;
 const dead=(g.fallen??[]).find(e=>e.hp<=0&&!e.escaped&&distance(t,e)<=t.range&&
  (k!=="plague"||e.statuses?.corrosion>0)&&(k!=="raise"||!e.boss&&!e.raised));
 if(k==="raise"&&dead&&state.spirits.length<2){
  dead.raised=true;state.spirits.push({x:dead.x,z:dead.z,until:now+6,next:now});state.next=now+2;return;
 }
 if(!first)return;
 switch(k){
 case "plague":case "pyre":
  if(!dead)return;
  for(const e of foes.filter(e=>distance(dead,e)<1.75).slice(0,k==="pyre"?4:2)){
   strike(e,.5,dead);status(e,k==="pyre"?"burn":"corrosion");
  }
  state.next=now+2;break;
 case "spikes":case "seal":case "guard":{
  const e=foes.find(e=>!e.flying&&!e.controlImmune&&!(e.controlLock>0));if(!e)return;
  state.patch={x:e.x,z:e.z,until:now+(k==="guard"?.95:1.8),hits:[e.id]};
  status(e,k==="spikes"?"stun":"freeze");strike(e,k==="spikes"?.8:.45);
  if(k==="guard")state.follow={id:e.id,due:now+.45};
  state.next=now+4;break;
 }
 case "charm":{
  const e=foes.find(e=>!e.boss&&!e.controlImmune&&!(e.controlLock>0));
  if(e&&foes.length>1){charm(e);state.next=now+7;}
  break;
 }
 case "storm":
  for(const e of foes.filter(e=>e.statuses?.slow>0).slice(0,3))strike(e,.48);
  state.next=now+4;break;
 case "pull":case "gust":case "clock":{
  if(k==="pull"&&foes.length<2)return;
  const front=Math.max(...foes.map(e=>e.progress));
  for(const e of foes.slice(0,k==="clock"?1:3)){
   if(k==="gust"&&e.progress<=1)continue;
   if(e.controlImmune||e.controlLock>0||e.flying&&k!=="gust")continue;
   const gate=k==="clock"&&t.stage>=4&&!e.boss&&!e.gated;
   const back=gate?Math.min(5,e.progress*.2):k==="pull"?Math.min(1.3,Math.max(0,e.progress-(front-1))):1;
   if(!back)continue;
   if(gate)e.gated=true;
   shift(e,-back);e.controlLock=2;
   if(k!=="gust"||e.flying)strike(e,k==="gust"?.85:.18);
  }
  state.next=now+4;break;
 }
 case "echo":{
  const source=g.towers.find(a=>a!==t&&distance(a,t)<=3&&a.lastHit?.time>now-.2&&foes.some(e=>e.id===a.lastHit.id));
  if(source){strike(foes.find(e=>e.id===source.lastHit.id),.65,source);state.next=now+1.8;}
  break;
 }
 }
}
