import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Worker} from 'node:worker_threads';
import {openPeer,findLocalHost} from '../src/rush-peer.js';
import {SCROLL_ROOTS} from '../src/logic.js';

// Exercise the real worker, replacing only browser glue and the public network.
class ModuleWorker extends Worker{
  constructor(url){
    const entry=`
      import {parentPort} from 'node:worker_threads';
      globalThis.self={postMessage:data=>parentPort.postMessage(data)};
      await import(${JSON.stringify(url.href)});
      parentPort.on('message',data=>self.onmessage({data}));
    `;
    super(new URL('data:text/javascript,'+encodeURIComponent(entry)));
    this.on('message',data=>this.onmessage({data}));
    this.on('error',error=>this.onerror(error));
  }
}
class Peer extends EventEmitter{
  static hosts=new Map();
  constructor(id){
    super();
    if(id)Peer.hosts.set(id,this);
    queueMicrotask(()=>this.emit('open'));
  }
  connect(id){
    const guest=new EventEmitter(),host=new EventEmitter();
    guest.send=data=>host.emit('data',structuredClone(data));
    host.send=data=>guest.emit('data',structuredClone(data));
    host.open=true;
    Peer.hosts.get(id).emit('connection',host);
    queueMicrotask(()=>guest.emit('open'));
    return guest;
  }
  destroy(){}
}

test('browser host owns four seats, handles concurrent selections and guest resumption',async t=>{
  const oldWorker=globalThis.Worker;
  globalThis.Worker=ModuleWorker;
  t.after(()=>{globalThis.Worker=oldWorker;});
  const clients=[],tokens=[];
  const connect=async hosting=>{
    const client=await openPeer(Peer,'P123456789ABC',hosting,()=>{});
    t.after(()=>client.close());
    return client;
  };
  for(let i=0;i<4;i++){
    const c=await connect(!i);
    clients.push(c);
    const r=await c.call({endpoint:i?'join':'create',name:'Player '+i});
    assert.equal(r.state.seat,i);
    tokens.push(r.token);
  }
  assert.match((await clients[1].call({endpoint:'state',token:tokens[0]})).error,/Invalid/);
  assert.match((await clients[1].call({endpoint:'create'})).error,/Invalid/);
  const action=async(i,type,fields={})=>{
    const r=await clients[i].call({endpoint:'action',token:tokens[i],action:{type,...fields}});
    assert.ok(!r.error,r.error);
    return r.state;
  };
  for(let i=0;i<4;i++)await action(i,'vote',{root:'coal'});
  const roots=SCROLL_ROOTS.filter(x=>x!=='coal').slice(0,5);
  for(let i=0;i<4;i++)await action(i,'draft',{roots});
  async function build(i,chapter,z){
    let s;
    for(const x of [4,5,6,7,9,10,11])s=await action(i,'place',{chapter,x,z});
    return {chapter,id:s.players[i].board.placements[0].id};
  }
  await action(3,'place',{chapter:1,x:6,z:6});
  const picks=await Promise.all([build(0,1,4),build(1,1,4)]);
  const waves=await Promise.all(picks.map((p,i)=>action(i,'select',p)));
  assert.deepEqual(waves.map(s=>s.chapter),[1,1]);
  await action(1,'select',await build(1,2,5));
  await new Promise(resolve=>setTimeout(resolve,180));
  const resumed=await findLocalHost("P123456789ABC");
  assert.ok(resumed?.local);
  t.after(()=>resumed.close());
  const {state}=await resumed.call({endpoint:'state',token:tokens[3]});
  assert.equal(state.seat,3);
  assert.equal(state.chapter,2);
  const b=state.players[3].board;
  assert.equal(b.used,1);
  assert.equal(b.pending,2);
  assert.ok(b.enemies.length>=2);
  assert.ok(Array.isArray(state.players[1].board.placements));
  assert.equal(state.players[1].board.next,undefined);
});

test('host recovers its directory listing without replacing the running room',async t=>{
  const previous=globalThis.Worker;
  globalThis.Worker=ModuleWorker;
  t.after(()=>{globalThis.Worker=previous;});
  class Reconnecting extends Peer{
    reconnect(){this.disconnected=false;this.emit('open');}
  }
  const status=[];
  const host=await openPeer(Reconnecting,'P000000000001',true,()=>{},v=>status.push(v));
  t.after(()=>host.close());
  const {token}=await host.call({endpoint:'create',name:'Original'});
  const peer=Peer.hosts.get('mazequill-P000000000001');
  peer.disconnected=true;
  peer.emit('disconnected');
  await new Promise(resolve=>setTimeout(resolve,650));
  assert.deepEqual(status,[true,false,true]);
  const {state}=await host.call({endpoint:'state',token});
  assert.equal(state.players[0].name,'Original');
  let attempts=0;
  class RetryGuest extends Peer{
    connect(id){
      if(++attempts===1){
        queueMicrotask(()=>this.emit('error',{type:'peer-unavailable'}));
        return new EventEmitter();
      }
      return super.connect(id);
    }
  }
  const guest=await openPeer(RetryGuest,'P000000000001',false,()=>{});
  t.after(()=>guest.close());
  const joined=await guest.call({endpoint:'join',name:'Guest'});
  assert.equal(attempts,2);
  assert.equal(joined.state.players.length,2);
});
