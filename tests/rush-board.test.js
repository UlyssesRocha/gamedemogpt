import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceRoom} from '../server/race-room.js';
import {SCROLL_ROOTS} from '../src/logic.js';
import {syncBoard,seatsFrom} from '../src/rush-board.js';

test('every seat sees its own foreground and three complete live neighbours',()=>{
 const room=new RaceRoom({seed:75});
 for(let i=0;i<4;i++)room.join('P'+i);
 for(let i=0;i<4;i++)room.vote(i,'coal');
 for(let i=0;i<4;i++)room.draft(i,SCROLL_ROOTS.filter(id=>id!=='coal').slice(0,5));
 for(let i=0;i<4;i++)room.command(i,{chapter:1,type:'place',x:4+i,z:5});
 const preview=room.snapshot(0,true).preview;
 for(const x of [5,6,7,9,10,11])room.command(0,{chapter:1,type:'place',x,z:5});
 room.command(0,{chapter:1,type:'select',id:room.players[0].game.placements[0].id});
 room.tick(.05);
 for(let i=0;i<4;i++){
   const data=JSON.parse(JSON.stringify(room.snapshot(i,true)));
   const ordered=seatsFrom(data.players,i);
   assert.equal(ordered[0].seat,i);
   assert.equal(new Set(ordered.map(p=>p.seat)).size,4);
   ordered.forEach((p,index)=>{
     const g=syncBoard(null,p,index!==0);
     assert.equal(g.enemies[0].variant,preview.roster[0].id);
     assert.ok(g.activeRoutes.get(1).length);
     assert.equal(g.towers.length,p.seat===0?1:0);
     if(p.seat)assert.equal(g.placements[0].x,4+p.seat);
     if(index)assert.equal(p.board.next,undefined);
     g.selectedTowers=[1];
     syncBoard(g,p,index!==0);
     assert.deepEqual(g.selectedTowers,[1]);
   });
 }
});

import {seatColor} from '../src/seat-colors.js';
test('seat colors follow the player on every rotated table',()=>{
  const players=[0,1,2,3].map(seat=>({seat,name:'Guest'}));
  const colors=players.map(p=>seatColor(p.seat));
  assert.equal(new Set(colors).size,4);
  for(const viewer of players){
    const table=seatsFrom(players,viewer.seat);
    table.forEach((p,i)=>assert.equal(seatColor(p.seat),colors[(viewer.seat+i)%4]));
  }
});
