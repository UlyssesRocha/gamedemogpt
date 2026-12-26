// Values are indexed by visual form, including the base form.
const levels=[
 {armor:12,slow:8,dash:35,shield:8,heal:1.5,resist:15},
 {armor:15,slow:11,dash:45,shield:10,heal:2,resist:20},
 {armor:22,slow:13,dash:55,shield:13,heal:2.5,resist:25},
 {armor:25,slow:15,dash:60,shield:15,heal:3,resist:30}
];
const level=e=>levels[(e.tier??1)-1]??levels[0];
export function abilityTraits(e){
 const l=level(e);
 const desc={
  scarab:['armor','Folded armour',l.armor+'% attack reduction. Erosion wears it down. Burn and corrosion bypass it.'+(e.tier===4?' Gains a shell at half health.':'')],
  serpent:['disrupt','Ink haze','Nearby towers fire '+l.slow+'% slower within 2 tiles. Haze never stacks.'],
  quill:['dash','Quill dash','Gains '+l.dash+'% speed for 0.8s every 5s. Freeze or stun interrupts.'],
  wax:['guard','Wax seals','Every 6s shields up to four nearby allies for '+l.shield+'% of their health for 3s.'],
  bloom:['heal','Rebloom','After 2s without damage heals '+l.heal+'% per second. Burn or corrosion interrupts.'],
  mirror:['adaptive','Reflection','Resists consecutive hits of one element up to '+l.resist+'%. Fades after 3s.'],
  boss:['fracture','Ink court','At 75%, 50% and 25% health calls a Blot, a Crawler and two Blots respectively.'],
  scribe:['phase','Crossed lines','At 75% and 25% health prepares a wall crossing. At half health slows nearby towers for 4s.'],
  unwritten:['adaptive','Revisions','At 75% and 50% health adapts to incoming elements. At 25% gains 20% speed and disrupts nearby towers.']
 }[e.variant];
 if(!desc)return [];
 const [icon,label,detail]=desc;
 return [{icon,label,detail}];
}
export function blockHit(e,t,amount){
 if(e.variant==='scarab')amount*=1-Math.max(0,level(e).armor/100-(e.erosion??0));
 if(e.variant==='mirror'||(e.variant==='unwritten'&&e.stage>0)){
   const root=t.root??t.damageRoots?.[0];
   if(root){
     const cap=e.variant==='mirror'?level(e).resist/100:Math.min(.3,.1*e.stage);
     e.resist=e.adaptRoot===root?Math.min(cap,(e.resist??0)+.05):0;
     e.adaptRoot=root;e.adaptTime=3;
     amount*=1-e.resist;
   }
 }
 return amount;
}
export function absorb(e,amount){
 if(amount>0)e.quiet=0;
 if(!(e.shield>0))return amount;
 const used=Math.min(e.shield,amount);
 e.shield-=used;
 return amount-used;
}
function callInk(g,e,kind){
 const hp=Math.max(1,Math.round(e.maxHp*.018));
 g.extraSpawned=(g.extraSpawned??0)+1;
 g.enemies.push({id:++g.nextId,variant:kind,name:kind==='blot'?'Ink Blot':'Blot Crawler',
   category:'Easy',categoryColor:0x80cba2,tier:e.tier,boss:false,summoned:true,
   age:0,progress:e.progress,x:e.x,z:e.z,hp,maxHp:hp,speed:e.speed*1.12,statuses:{},controlLock:0,liveRoute:e.liveRoute,rewindFloor:e.rewindFloor,wave:e.wave});
}
function transition(g,e){
 while(e.stage<3&&e.hp<=e.maxHp*(.75-.25*e.stage)){
   e.stage++;
   if(e.variant==='boss'){
     callInk(g,e,e.stage===2?'crawler':'blot');
     if(e.stage===3)callInk(g,e,'blot');
   }else if(e.variant==='scribe'){
     if(e.stage===2)e.haze=4;
     else e.phaseCharges=(e.phaseCharges??0)+1;
   }else if(e.variant==='unwritten'){
     e.adaptRoot=null;e.resist=0;
     if(e.stage===3)e.speedScale=1.2;
   }
 }
}
export function tickAbilities(g,dt){
 for(const t of g.towers)t.haze=0;
 for(const e of g.enemies){
   if(e.hp<=0||e.escaped)continue;
   const id=e.variant,l=level(e);
   if(e.shield>0&&(e.shieldTime-=dt)<=0)e.shield=0;
   if(e.adaptRoot&&(e.adaptTime-=dt)<=0){e.resist=0;e.adaptRoot=null;}
   if(e.possessed>0){e.speedScale=1;continue;}
   if(e.boss){e.stage??=0;transition(g,e);}
   if(id==='scarab'&&e.tier===4&&!e.shell&&e.hp<=e.maxHp*.5){
     e.shell=true;e.shield=Math.max(e.shield??0,e.maxHp*.1);e.shieldTime=3;
   }
   if(id==='quill'){
     e.dashClock=(e.dashClock??3)-dt;
     e.dash=Math.max(0,(e.dash??0)-dt);
     if(e.dashClock<=0){e.dash=.8;e.dashClock+=5;}
     if(e.statuses?.freeze>0||e.statuses?.stun>0)e.dash=0;
     e.speedScale=e.dash?1+l.dash/100:1;
   }
   if(id==='bloom'){
     e.quiet=(e.quiet??0)+dt;
     e.healing=e.quiet>=2&&e.hp<e.maxHp&&!(e.statuses?.burn>0||e.statuses?.corrosion>0);
     if(e.healing)e.hp=Math.min(e.maxHp,e.hp+dt*e.maxHp*l.heal/100);
   }
   if(id==='wax'){
     e.pulse=(e.pulse??1.5)-dt;
     if(e.pulse<=0){
       e.pulse+=6;
       let count=0;
       for(const other of g.enemies){
         if(other===e||other.hp<=0||other.escaped||other.possessed>0||other.shield>0||Math.hypot(other.x-e.x,other.z-e.z)>2)continue;
         other.shield=other.maxHp*l.shield/100;other.shieldTime=3;
         if(++count===4)break;
       }
     }
   }
   const haze=id==='serpent'?l.slow/100:e.haze>0||id==='unwritten'&&e.stage===3?.15:0;
   if(haze)for(const t of g.towers)if(Math.hypot(t.x-e.x,t.z-e.z)<=2)t.haze=Math.max(t.haze,haze);
   if(e.haze>0)e.haze-=dt;
 }
}
