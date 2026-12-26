import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {handleRace} from '../server/race-api.mjs';
import {SCROLL_ROOTS} from '../src/logic.js';

test('four HTTP sessions can race, resume and catch up without duplicate launches',async t=>{
  const server=createServer((req,res)=>handleRace(req,res,new URL(req.url,'http://localhost')));
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port+'/api/race/';
  const sessions=[];
  async function post(path,data){
    const res=await fetch(base+path,{method:'POST',body:JSON.stringify(data)});
    const result=await res.json();
    assert.ok(res.ok,result.error);
    return result;
  }
  for(let i=0;i<4;i++){
    const {code,token}=await post(i?'join':'create',{name:'P'+i,code:sessions[0]?.code});
    sessions.push({code,token});
  }
  const action=async(i,type,fields={})=>(await post('action',{...sessions[i],action:{type,...fields}})).state;
  for(let i=0;i<4;i++)await action(i,'vote',{root:'coal'});
  const roots=SCROLL_ROOTS.filter(x=>x!=='coal').slice(0,5);
  for(let i=0;i<4;i++)await action(i,'draft',{roots});
  async function build(i,chapter,z){
    let s;
    for(const x of [4,5,6,7,9,10,11])s=await action(i,'place',{x,z,chapter});
    return {chapter,id:s.players[i].board.placements[0].id};
  }
  await action(2,'place',{x:6,z:6,chapter:1});
  const hands=await Promise.all([build(0,1,4),build(1,1,4)]);
  const results=await Promise.all(hands.map((h,i)=>action(i,'select',h)));
  assert.ok(results.every(s=>s.chapter===1));
  await action(0,'select',await build(0,2,5));
  await new Promise(resolve=>setTimeout(resolve,200));
  const {state}=await post('state',sessions[2]);
  const board=state.players[2].board;
  assert.equal(board.used,1);
  assert.equal(board.pending,2);
  assert.deepEqual(board.activeWaves.map(w=>w.wave),[1,2]);
  assert.ok(board.enemies.length>=2);
  assert.equal(state.players[0].board.next,undefined);
  const caught=await action(3,'select',await build(3,1,4));
  assert.equal(caught.chapter,2);
  assert.equal(caught.players[3].board.wave,2);
});
