import {SIZE,occupiedCells,keyOf,protectedTile,calculateRoute} from "./logic.js?v=illumination1";

export const starter=["paper","coal","feather","water","poison"];

// Count repeat passes through range, especially around crossings.
function coverage(route,x,z,range){
  return route.reduce((n,p)=>n+Number(Math.hypot(x-p.x,z-p.z)<=range),0);
}
export function suggestTile(game){
  const taken=occupiedCells(game), tiles=[];
  for(let x=0;x<SIZE;x++)for(let z=0;z<SIZE;z++){
    if(protectedTile(x,z)||taken.has(keyOf(x,z)))continue;
    tiles.push({x,z,score:coverage(game.route,x,z,2.8)});
  }
  return tiles.sort((a,b)=>b.score-a.score).find(({x,z})=>calculateRoute(game,keyOf(x,z)));
}
export function suggestKeeper(game){
  const score=t=>coverage(game.route,t.x,t.z,t.range)*t.damage/t.interval;
  return game.placements.filter(t=>score(t)>0).sort((a,b)=>score(b)-score(a))[0];
}
