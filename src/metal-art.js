// Moving silhouette, projectile and enamel for each invention.
export const ornaments={
 copper:["spire","spark",0x58efff,1.9,4],gold:["sun","crystal",0xffdf6b,.82,8],
 charge:["lantern","spark",0x6cdfff,1.3,4],plague:["bloom","poison",0xa8ed51,1.2,5],
 spikes:["seal","seal",0xff5571,1.5,6],fence:["lyre","spark",0x44fff1,2.4,3],
 forge:["sun","fire",0xff7938,1.7,6],storm:["tide","water",0x5dbfff,2.1,5],
 pull:["dial","sand",0xf7a758,.85,4],gust:["plume","feather",0xbc94ff,2.2,4],
 guard:["folio","paper",0xfff0b1,.85,3],raise:["bloom","crystal",0xc3ff90,1.1,6],
 seal:["bastion","seal",0xff5272,.67,4],charm:["lyre","thread",0x65f3c4,1.45,5],
 pyre:["sun","fire",0xff9844,1.33,8],well:["tide","water",0x67dfff,.92,6],
 clock:["dial","sand",0xffce64,.76,7],echo:["plume","feather",0xe2baff,1.7,3],
 relay:["spire","spark",0x8effef,1.25,6]
};
// Local y=0 sits on the tile. Keep animated folds out of static batches.
export function buildMetal(core,root,k,art,stage,kit){
 const {node,gem,cube,orb,cyl,ring,beam,blade,dark,ivory,shine,gold}=kit;
 const trim=root==="copper"?0xde763b:gold,c=art.color;
 const sides=[-1,1], folds=[], advanced=stage>=3;
 const body=node(core,0,.2,0);
 body.userData.motion=true;
 function fan(parent,x,y,z,angle,h,w,color,flex=0){
   const p=node(parent,x,y,z);
   p.rotation.z=angle;
   blade(p,h,w,color,0);
   if(flex){
     p.userData.motion=true;
     folds.push({p,angle,flex});
   }
   return p;
 }
 function face(y,z,size,color){
   const head=node(body,0,y,z);
   orb(head,size,color,0,0,0);
   for(const s of sides){
     const x=s*size*.42;
     gem(head,size*.27,dark,x,.02,size*.72);
     gem(head,size*.13,0xffeb7a,x,.025,size*.88,shine(0xffdc54,.75));
   }
   return head;
 }
 let tip=.65;
 switch(k){
 case "gold":case "pyre":case "gust":case "echo":case "guard":{
   for(const s of sides){
     const page=node(core,s*.18,.33,0);
     page.rotation.z=s*.32;
     cube(page,.38,.06,.55,0x7c2436,0,-.06,0);
     cube(page,.35,.09,.5,ivory,0,.01,0);
     for(const z of [-.22,.22])cube(page,.35,.012,.022,gold,0,.06,z);
   }
   const fire=k==="pyre", bird=advanced||k==="gust"||k==="echo";
   const color=fire?0xe63918:k==="gust"?0x6740a3:k==="echo"?0x9562cc:k==="guard"?0x33629a:0xe49916;
   if(k==="echo"&&!advanced){
     const quill=fan(body,-.18,.12,0,-.49,.91,.155,color,.32);
     beam(quill,[0,0,.04],[0,.81,.04],.018,gold);
     for(let i=0;i<3;i++)fan(quill,0,.24+i*.12,0,.67,.23,.065,ivory);
   }else if(k==="guard"&&!advanced){
     const shield=node(body,0,.51,0);
     cyl(shield,.31,.31,.086,trim,0,0,0,6).rotation.x=Math.PI/2;
     cyl(shield,.26,.26,.1,color,0,0,.015,6).rotation.x=Math.PI/2;
     for(const s of sides)fan(body,s*.17,.41,0,-s*.53,.41,.087,ivory,s*.5);
     tip=.52;
   }else if(bird){
     gem(body,.19,color,0,.46,0).scale.y=1.48;
     const head=face(.68,.08,.15,fire?c:ivory);
     gem(head,.069,gold,0,-.03,.16).scale.z=1.6;
     for(const s of sides){
       const wing=fan(body,s*.075,.44,0,-s*.68,.39,.113,color,s);
       fan(wing,0,.055,-.04,-s*.36,.28,.085,c);
       fan(wing,0,.07,-.08,-s*.72,.25,.07,trim);
       if(advanced)fan(head,s*.06,.075,-.05,-s*.47,.19,.044,trim,s);
     }
     tip=.5;
   }else{
     fan(body,0,.14,0,-.12,.76,.18,color,.28);
     for(const s of sides)fan(body,0,.16,.045,-s*.74,.49,.105,fire?0xff6712:trim,s*.5);
     fan(body,0,.15,.13,.17,.4,.09,c);
     tip=.56;
   }
   break;
 }
 case "plague":case "raise":{
   const poison=k==="plague";
   const bark=poison?0x603080:0x713f27;
   cyl(core,.32,.26,.075,poison?0x72bf20:0x578742,0,.245,0,7);
   if(advanced&&poison){
     orb(body,.28,bark,0,.34,0).scale.set(1.13,.91,1);
     face(.45,.105,.24,c);
     for(const s of sides){
       orb(body,.14,bark,s*.24,.22,0);
       orb(body,.085,c,s*.14,.55,-.08);
       fan(body,s*.13,.52,0,-s*.51,.22,.07,trim,s);
     }
     tip=.33;
   }else if(poison){
     const pot=node(body,.105,.53,0);
     pot.rotation.z=-1.07;
     cyl(pot,.19,.23,.34,bark,0,0,0,7);
     for(const y of [-.15,.15])ring(pot,.207,.023,trim,0,y,0);
     cyl(pot,.16,.16,.09,dark,0,-.18,0,7);
     beam(body,[-.12,.42,0],[-.12,.065,0],.064,c);
     for(const s of sides){
       const h=s>0?.26:.19;
       cyl(core,.028,.05,h,ivory,s*.22,.27+h/2,.15);
       cyl(core,.018,.139,.119,c,s*.22,.31+h,.15,6);
     }
     tip=.52;
   }else{
     beam(body,[0,.06,0],[-.1,.4,0],.103,bark);
     beam(body,[-.1,.4,0],[.08,.73,0],.083,bark);
     for(const s of sides){
       beam(body,[-.08,.36,0],[s*.28,.61,0],.049,bark);
       orb(body,.18,0x659525,s*.23,.64,0).scale.y=.64;
       orb(body,.066,gold,s*.25,.51,.08);
       if(advanced)fan(body,s*.17,.64,0,-s*.41,.34,.067,trim,s);
     }
     orb(body,.22,0x93bc2f,.055,.78,0).scale.y=.67;
     if(advanced)face(.42,.07,.158,bark);
     tip=.75;
   }
   break;
 }
 case "seal":{
   for(const s of sides){
     cube(body,.15,.61,.26,ivory,s*.24,.34,0);
     cyl(body,.012,.16,.27,0xb22b43,s*.24,.77,0,4);
   }
   beam(body,[-.24,.57,0],[.24,.57,0],.074,gold);
   cyl(body,.175,.175,.095,0xbf243d,0,.46,.09,8).rotation.x=Math.PI/2;
   if(advanced)face(.72,0,.15,trim);
   tip=.46;
   break;
 }
 case "forge":case "charge":case "spikes":{
   const hot=k==="forge", paint=hot?0x472e35:k==="charge"?0x235479:0xa4233d;
   cube(core,.58,.42,.48,paint,0,.44,0);
   cube(core,.62,.06,.52,trim,0,.63,0);
   cube(core,.38,.25,.03,c,0,.43,.248,shine(c,.52));
   for(const x of [-.13,0,.13])cube(core,.036,.28,.04,dark,x,.43,.27);
   if(hot){
     const chimney=node(core,-.14,.62,-.06);
     chimney.rotation.z=.19;
     cyl(chimney,.11,.128,.38,dark,0,.19,0,6);
     cyl(chimney,.135,.135,.06,trim,0,.38,0,6);
     fan(body,-.21,.82,-.06,-.3,.24,.065,c,.8);
     tip=.54;
   }else if(k==="charge"){
     cyl(body,.21,.21,.53,trim,0,.46,0,8).rotation.z=Math.PI/2;
     fan(body,0,.55,0,-.22,.4,.115,c,.55);
   }else{
     for(const i of [-1,0,1])fan(body,i*.21,.46,0,-i*.18,.48,.095,i?trim:c,i*.45);
   }
   if(advanced)face(.59,.17,.157,trim);
   break;
 }
 case "well":case "storm":{
   cyl(core,.36,.18,.26,trim,0,.37,0,8);
   cyl(core,.33,.33,.045,0x148bcc,0,.5,0,8);
   if(k==="well"){
     cyl(body,.075,.105,.3,ivory,0,.47,0);
     cyl(body,.23,.085,.12,trim,0,.62,0);
     for(const s of sides)beam(body,[s*.18,.64,0],[s*.25,.31,0],.028,c);
   }else for(let i=0;i<5;i++){
     const wave=node(body,0,.3,0);
     wave.rotation.y=i*Math.PI*.4;
     fan(wave,0,0,.21,.52,k==="storm"?.5:.32,.105,i%2?ivory:c,.38);
   }
   if(advanced)face(.77,0,.17,0x2475ac);
   tip=k==="storm"?.83:.68;
   break;
 }
 case "clock":case "pull":{
   if(k==="clock"){
     for(const s of sides){
       cyl(body,s>0?.24:.032,s>0?.032:.24,.34,c,0,.44+s*.17,0,6);
       cyl(body,.29,.29,.058,trim,0,.44+s*.37,0,8);
       beam(body,[s*.235,.08,0],[s*.235,.8,0],.026,dark);
     }
   }else{
     ring(body,.265,.085,dark,0,.41,0,true);
     for(const s of sides)cube(body,.165,.23,.19,s>0?0xc53736:0x315795,s*.26,.64,0);
   }
   tip=.44;
   break;
 }
 case "charm":{
   for(const s of sides){
     beam(body,[0,.06,0],[s*.33,.81,0],.053,trim);
     fan(body,s*.27,.7,0,-s*.3,.25,.065,c,s*.65);
   }
   beam(body,[-.33,.8,0],[.33,.8,0],.034,trim);
   for(let i=-2;i<=2;i++)beam(body,[i*.093,.8,0],[i*.093,.1+Math.abs(i)*.104,0],.013,ivory);
   tip=.27;
   break;
 }
 default:{ // Copper, Arc Pylon and Divine Circuit
   for(const s of sides){
     const x=s*.235,h=k==="copper"?.66+s*.14:.8;
     beam(body,[s*.11,.04,0],[x,h,0],.06,trim);
     for(let i=0;i<3;i++)ring(body,.094,.023,dark,x,h-.075*i,0);
     orb(body,.082,c,x,h+.06,0,shine(c));
     if(k==="relay")fan(body,.15*s,.28,0,-s*.31,.38,.093,gold,s);
   }
   if(k==="relay")ring(body,.31,.041,gold,0,.62,.06,true);
   if(k==="fence")beam(body,[-.24,.83,0],[.24,.83,0],.024,c);
   else fan(body,0,.16,0,-.18,.55,.095,c,.33);
   tip=.72;
 }
 }
 if(advanced&&["clock","pull","charm","relay","fence"].includes(k))
   face(.49,.095,.156,trim);
 const source=gem(body,.084,c,0,tip,.21,shine(c,.55));
 source.userData.motion=true;
 core.userData.metal={body,folds,source,k};
 return source;
}
export function animateMetal({body,folds,source,k},phase,kick){
 const breath=Math.sin(phase*2);
 body.position.y=.2+.018*breath+.047*kick;
 body.rotation.z=k==="clock"?.062*breath+kick*.076:0;
 body.rotation.y=k==="storm"||k==="well"?phase:0;
 source.rotation.y=phase*2;
 source.scale.y=1.28+.19*Math.sin(phase*4)+kick*.8;
 for(const {p,angle,flex} of folds)
   p.rotation.z=angle+flex*(.13*breath-.18*kick);
}
