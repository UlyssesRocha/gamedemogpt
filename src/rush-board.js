import {createGame,enableRace} from './logic.js?v=shared1';

// Keep the display's inspection, camera and selection state between snapshots.
export function syncBoard(previous,player,remote){
  const b=player.board;
  const g=previous??enableRace(createGame(Math.random,player.roots,'race'));
  g.remote=remote;
  for(const key of ['wave','time','lives','kills','phase','towers','placements','route','shots','enemies','activeWaves','pending'])g[key]=b[key];
  g.walls=new Set(b.walls);
  g.olderTiles=new Set(b.olderTiles);
  g.used=Array.from({length:b.used},(_,i)=>i);
  g.selectedHand=b.used===7?-1:b.used;
  g.bindingHistory=new Map(b.undoable.map(id=>[id,{temporary:false}]));
  g.activeRoutes=new Map(b.activeWaves.map(w=>[w.wave,w.route]));
  for(const event of b.events){
    if(event.seq>(g.eventSeq??0))g[event.kind==='death'?'mobDeaths':'mobEscapes'].push(event.mob);
  }
  g.eventSeq=b.eventSeq;
  return g;
}
export function seatsFrom(players,seat){
  return players.map((_,index)=>players[(index+seat)%players.length]);
}
