// Deterministic solo games. Use legal placement, binding and combat for each hand.
import * as m from '../src/logic.js';
const roots=m.SCROLL_ROOTS;
function play(deck,seed){
 const rng=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 const g=m.createGame(rng,deck);
 const cells=[];
 for(let x=0;x<17;x++)for(let z=0;z<17;z++)if(!m.protectedTile(x,z))cells.push({x,z});
 const score=t=>(t.damage/(t.interval||1)||0)*(t.air?1.6:1)*(1+['area','chain','multi','piercing','splash'].includes(t.power))*(1+(t.stage||0)*.35);
 while(g.lives>0&&g.wave<=50){
   for(let i=0;i<5;i++){
     const candidates=cells.filter(c=>!g.towers.some(t=>t.x===c.x&&t.z===c.z)&&!g.placements.some(t=>t.x===c.x&&t.z===c.z));
     for(const c of candidates)c.score=rng()*7+g.route.reduce((sum,p)=>sum+(Math.hypot(c.x-p.x,c.z-p.z)<3?1:0),0);
     if(!candidates.sort((a,b)=>b.score-a.score).some(c=>!m.placeElement(g,c.x,c.z,i)))throw Error('no placement');
   }
   const options=g.placements.flatMap(t=>m.bindingOptions(g,t.id)).filter(o=>o.pieces.every(t=>g.placements.includes(t)));
   const best=options.sort((a,b)=>score(b.recipe)-score(a.recipe))[0];
   if(best&&best.recipe.damage)m.combine(g,...best.pieces.map(t=>t.id));
   const keep=g.placements.sort((a,b)=>score(b)-score(a))[0];
   if(m.keepElement(g,keep.id)||m.startCombat(g,rng))throw Error('start');
   for(let i=0;g.phase==='combat';i++){if(i>3000)throw Error('timeout');m.stepCombat(g,.1,rng)}
 }
 return g.wave;
}
for(let mask=0;mask<256;mask++){
 const deck=roots.filter((_,i)=>mask&(1<<i));
 if(deck.length===5)console.log(deck.join(','),play(deck,Number(process.argv[2]??739)));
}
