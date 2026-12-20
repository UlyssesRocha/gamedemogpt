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
export function buildMetal(core,root,k,art,stage,kit){
 const {node,gem,cube,orb,cyl,ring,beam,blade,dark,ivory,shine,gold}=kit;
 const copper=root==="copper",metal=copper?0xde763b:gold,c=art.color;
 const radius=k==="fence"?.32:k==="charm"?.28:.24,pi=Math.PI;
 cyl(core,.15,.26,.18,dark,0,.28,0,8);
 cyl(core,.19,.22,.07,metal,0,.36,0,10);
 for(let i=0;i<(copper?4:2);i++)ring(core,.14-i*.009,.024,metal,0,.42+i*.065,0);
 cyl(core,.065,.11,.38,dark,0,.53,0,8);
 const rotor=node(core,0,.79,0);
 rotor.userData.motion=true;
 const source=gem(rotor,.145,c,0,0,0,shine(c,.48));
 source.scale.y=1.46;source.userData.motion=true;
 const pivots=[];
 const radial=(n,build)=>{
  for(let i=0;i<n;i++){
   const anchor=node(rotor);anchor.rotation.y=2*pi*i/n;
   const p=node(anchor,0,0,radius);pivots.push(p);p.userData.motion=true;build(p,i);
  }
 };
 if(k==="fence"){
  for(const s of [-1,1]){
   const x=s*.24;beam(core,[s*.1,.31,0],[x,1.05,0],.043,metal);
   for(let i=0;i<3;i++)ring(core,.071,.017,c,x,.84+i*.06,0);
  }
 }
 if(k==="guard"){
  for(const s of [-1,1]){
   const page=cube(core,.36,.062,.4,ivory,.16*s,.61,0);
   page.rotation.z=s*.43;
   for(let i=0;i<3;i++)cube(core,.21,.017,.02,gold,.16*s,.655,(i-1)*.084).rotation.z=s*.43;
  }
 }
 if(k==="raise"){
  ring(core,.33,.024,gold,0,.75,0,true);
  gem(core,.11,ivory,0,1.12,0).scale.y=1.45;
 }
 if(k==="relay"){
  ring(core,.36,.03,gold,0,.75,0,true).rotation.y=.7;
  ring(core,.36,.03,metal,0,.75,0,true).rotation.y=-.7;
 }
 if(k==="forge"){
  cyl(core,.28,.2,.28,dark,0,.51,0,6);
  for(let i=0;i<3;i++)ring(core,.26,.021,c,0,.5+i*.064,0);
 }
 if(copper)ring(rotor,.19,.017,0x4bdbed,0,-.13,0);
 else ring(rotor,.275,.02,metal,0,.13,0);
 switch(k){
 case "fence":
  for(const s of [-1,1])beam(rotor,[0,0,0],[s*.24,.22,0],.019,c);
  break;
 case "copper":case "relay":
  radial(art.count,p=>{
   beam(p,[0,-.38,-.15],[0,.1,0],.032,metal);
   orb(p,.057,c,0,.115,0,shine(c));
   if(k==="fence")beam(p,[0,.1,0],[0,.25,-.08],.021,ivory);
  });break;
 case "gold":case "pyre":case "plague":case "raise":
  radial(art.count,(p,i)=>{
   gem(p,.09,i%2?metal:c,0,0,0).scale.set(.67,k==="pyre"?2.6:1.7,1);
   if(k==="raise"||k==="plague")orb(p,.046,c,0,.19,0,shine(c));
  });break;
 case "guard":case "echo":case "gust":
  for(const s of [-1,1])for(let i=0;i<(k==="guard"?2:4);i++){
   const wing=node(rotor,.09*s,-.1,i*.052-.08);
   wing.rotation.z=-s*(.56+i*.24);
   blade(wing,.39-i*.033,k==="guard"?.18:.075,i%2?metal:ivory,.03);
  }break;
 case "clock":case "pull":
  for(const s of [-1,1]){
   ring(rotor,.29,.024,metal,0,0,0,true).rotation.y=s*.68;
   if(k==="clock")cyl(rotor,s>0?.11:.015,s>0?.015:.11,.17,c,0,s*.12,0,8);
   else cube(rotor,.12,.16,.13,metal,s*.29,0,0);
  }break;
 case "spikes":case "seal":case "charge":
  radial(art.count,p=>{
   cube(p,.1,k==="charge"?.45:.24,.09,metal,0,-.09,0);
   gem(p,.082,c,0,.08,0).scale.y=k==="spikes"?2.8:1;
  });break;
 case "charm":
  for(const s of [-1,1])beam(rotor,[0,-.32,0],[s*.32,.19,0],.04,metal);
  beam(rotor,[-.32,.19,0],[.32,.19,0],.024,ivory);
  for(let i=-2;i<=2;i++)beam(rotor,[i*.09,.19,0],[i*.09,-.29+Math.abs(i)*.14,0],.012,c);
  break;
 case "well":case "storm":case "forge":
  for(let i=0;i<3;i++)ring(rotor,.19+i*.055,.026,i===1?c:metal,0,-.14+i*.105,0).rotation.z=k==="storm"?.38:0;
  radial(art.count,p=>gem(p,.055,c,0,.18,0).scale.y=k==="forge"?2.7:1);
 }
 for(let i=1;i<stage;i++)ring(core,.21+i*.018,.012,metal,0,.22+i*.052,0);
 core.userData.metal={rotor,pivots,source,k};
 return source;
}
export function animateMetal({rotor,pivots,source,k},phase,kick){
 rotor.rotation.y=k==="fence"?0:k==="guard"||k==="gust"||k==="echo"||k==="charm"?.24*Math.sin(phase):phase;
 rotor.position.y=.79+.035*Math.sin(phase*2)+.065*kick;
 source.rotation.y=-phase*2;
 source.scale.y=1.46+.16*Math.sin(phase*4)+kick*.65;
 pivots.forEach((p,i)=>{
  p.rotation.x=.26*Math.sin(phase*2+i)+kick*.4;
  p.position.y=.046*Math.cos(phase*3+i);
 });
}
