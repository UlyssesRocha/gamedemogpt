// PeerServer introduces browsers. Game commands go only to the hosting browser.
export function loadPeer(){
  if(globalThis.Peer)return Promise.resolve(globalThis.Peer);
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
    script.onload=()=>resolve(globalThis.Peer);
    script.onerror=()=>reject(Error('Could not load PeerJS. Check your connection and retry.'));
    document.head.append(script);
  });
}

export function openPeer(Peer,code,hosting,notify){
  const peer=new Peer(hosting?'mazequill-'+code:undefined,{secure:true});
  let worker,link,serial=0,channelId=0,closed=false;
  const channels=new Map(),pending=new Map();
  function receive({id,result}){
    pending.get(id)?.(result);
  }
  function stop(message){
    if(closed)return;
    closed=true;
    worker?.terminate();
    peer.destroy();
    for(const done of pending.values())done({error:message});
    notify(message,true);
  }
  function call(body){
    if(closed)return Promise.resolve({error:'Disconnected. Open the invite again.'});
    return new Promise(resolve=>{
      const id=++serial;
      const timer=setTimeout(()=>{
        pending.delete(id);
        resolve({error:'Host did not respond. Reopen the invite to reconnect.'});
      },10000);
      pending.set(id,result=>{
        clearTimeout(timer);
        pending.delete(id);
        resolve({...result,code});
      });
      if(hosting)worker.postMessage({channel:0,id,body});
      else link.send({id,body});
    });
  }
  return new Promise((resolve,reject)=>{
    let ready=false;
    const timer=setTimeout(()=>fail('Connection timed out. Check the code or try a different network.'),20000);
    function fail(message){
      clearTimeout(timer);
      stop(message);
      reject(Error(message));
    }
    function connected(){
      clearTimeout(timer);
      ready=true;
      resolve({call,hosting,close:()=>stop('Room closed.')});
    }
    peer.on('error',err=>{
      if(closed)return;
      if(!ready)fail(err.type==='peer-unavailable'?'Room unavailable. Check the code and host.':'Could not connect · '+err.type);
      else if(hosting)notify('Connection issue · '+err.type);
      else stop('Connection lost. Refresh to reconnect.');
    });
    peer.on('disconnected',()=>{
      if(!closed&&ready&&hosting)notify('Signaling interrupted. Existing players can keep playing.');
    });
    peer.on('connection',conn=>{
      if(!hosting||!ready||channels.size>=10){conn.close();return;}
      const channel=++channelId;
      channels.set(channel,conn);
      let windowStart=performance.now(),count=0;
      conn.on('data',packet=>{
        if(performance.now()-windowStart>1000){windowStart=performance.now();count=0;}
        if(++count>45||!Number.isSafeInteger(packet?.id)||!packet.body||
          typeof packet.body!=='object'||JSON.stringify(packet.body).length>4096){
          conn.close();return;
        }
        worker.postMessage({channel,id:packet.id,body:packet.body});
      });
      const remove=()=>channels.delete(channel);
      conn.on('close',remove);
      conn.on('error',remove);
    });
    peer.on('open',()=>{
      if(ready||closed)return;
      if(hosting){
        try{worker=new Worker(new URL('./rush-worker.js',import.meta.url),{type:'module'});}
        catch{return fail('Cannot start the host worker. Use an up-to-date browser.');}
        worker.onmessage=({data})=>{
          if(data.channel===0)return receive(data);
          const conn=channels.get(data.channel);
          if(conn?.open)conn.send({id:data.id,result:data.result});
        };
        worker.onerror=()=>fail('Host simulation stopped. Create a new room.');
        connected();
      }else{
        link=peer.connect('mazequill-'+code,{reliable:true,serialization:'binary'});
        link.on('data',receive);
        link.on('open',connected);
        const lost=()=>fail('Host disconnected. Refresh to reconnect if the room is still open.');
        link.on('close',lost);
        link.on('error',lost);
      }
    });
  });
}
