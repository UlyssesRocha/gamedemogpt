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

// Retry only the handshake. A join or a game command must never be replayed.
export async function openPeer(Peer,code,hosting,notify,onAvailability=()=>{}){
  for(let attempt=1;attempt<=3;attempt++){
    try{return await handshake(Peer,code,hosting,notify,onAvailability);}
    catch(e){
      if(hosting||!e.retry||attempt===3)throw e;
      notify('Looking for the host again · '+(attempt+1)+'/3');
      await new Promise(resolve=>setTimeout(resolve,attempt*1200));
    }
  }
}

function handshake(Peer,code,hosting,notify,onAvailability){
  const peer=new Peer(hosting?'mazequill-'+code:'guest-'+crypto.randomUUID(),{secure:true});
  let discovery,retryTimer,retries=0;
  function reconnect(){
    if(!hosting||closed||!peer.disconnected||peer.destroyed)return;
    try{peer.reconnect();}catch{schedule();}
  }
  function schedule(){
    if(closed||!hosting)return;
    onAvailability(false);
    clearTimeout(retryTimer);
    if(peer.destroyed)return;
    retryTimer=setTimeout(reconnect,Math.min(10000,500*2**Math.min(retries++,5)));
  }
  const resume=()=>{if(peer.disconnected&&!closed){clearTimeout(retryTimer);reconnect();}};
  let established=false;
  let worker,link,serial=0,channelId=0,closed=false;
  const channels=new Map(),pending=new Map();
  function receive({id,result}){
    pending.get(id)?.(result);
  }
  function stop(message){
    if(closed)return;
    closed=true;
    clearTimeout(retryTimer);
    globalThis.removeEventListener?.('online',resume);
    globalThis.document?.removeEventListener?.('visibilitychange',resume);
    discovery?.close();
    for(const conn of channels.values())conn.close?.();
    worker?.terminate();
    peer.destroy();
    for(const done of pending.values())done({error:message});
    if(established)notify(message,true);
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
    let signaling=false;
    const timer=setTimeout(()=>fail(signaling?'Host connection timed out. Try another network or switch hosts.':'Could not reach the room directory. Check your connection.',!signaling),15000);
    function fail(message,retry=false){
      if(closed)return;
      clearTimeout(timer);
      stop(message);
      reject(Object.assign(Error(message),{retry}));
    }
    function connected(){
      clearTimeout(timer);
      ready=established=true;
      resolve({call,hosting,close:()=>stop('Room closed.')});
    }
    peer.on('error',err=>{
      if(closed)return;
      if(!ready){
        if(err.type==='peer-unavailable')return fail('Host offline. Have the host reopen the game tab and check the current invite.',true);
        return fail('Could not connect · '+err.type,['network','socket-error','socket-closed'].includes(err.type));
      }
      if(hosting){
        if(peer.disconnected||peer.destroyed)schedule();
        else notify('Connection issue · '+err.type);
      }else if(!link?.open)stop('Connection lost. Refresh to reconnect.');
    });
    peer.on('disconnected',()=>{
      if(ready&&hosting)schedule();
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
      if(closed)return;
      signaling=true;
      if(hosting){
        clearTimeout(retryTimer);
        retries=0;
        onAvailability(true);
      }
      if(ready)return;
      if(hosting){
        globalThis.addEventListener?.('online',resume);
        globalThis.document?.addEventListener?.('visibilitychange',resume);
        try{worker=new Worker(new URL('./rush-worker.js?v=route1',import.meta.url),{type:'module'});}
        catch{return fail('Cannot start the host worker. Use an up-to-date browser.');}
        worker.onmessage=({data})=>{
          if(data.channel===0)return receive(data);
          const conn=channels.get(data.channel);
          if(conn?.open)conn.send({id:data.id,result:data.result});
        };
        worker.onerror=()=>fail('Host simulation stopped. Create a new room.');
        // Tabs in the same browser can reach the worker even if WebRTC is blocked.
        if(typeof BroadcastChannel!=='undefined'){
          discovery=new BroadcastChannel('rush-discover-'+code);
          discovery.onmessage=({data:key})=>{
            if(typeof key!=='string'||key.length!==36||channels.size>=10)return;
            const port=new BroadcastChannel('rush-tab-'+key);
            const channel=++channelId;
            let expiry;
            const close=()=>{clearTimeout(expiry);port.close();channels.delete(channel);};
            const refresh=()=>{clearTimeout(expiry);expiry=setTimeout(close,60000);};
            channels.set(channel,{open:true,send:packet=>port.postMessage(packet),close});
            port.onmessage=({data})=>{
              if(data?.bye)return close();
              if(!Number.isSafeInteger(data?.id)||!data.body)return;
              refresh();
              worker.postMessage({channel,id:data.id,body:data.body});
            };
            refresh();
            port.postMessage({ready:true});
          };
        }
        connected();
      }else{
        link=peer.connect('mazequill-'+code,{reliable:true,serialization:'binary'});
        link.on('data',receive);
        link.on('open',connected);
        const lost=()=>fail(ready?'Host disconnected. Refresh to reconnect if the room is still open.':'Connection to the host closed during setup.',!ready);
        link.on('close',lost);
        link.on('error',lost);
      }
    });
  });
}

// Use a separate reply channel per tab. Discovery never carries a seat token.
export function findLocalHost(code){
  if(typeof BroadcastChannel==='undefined')return Promise.resolve(null);
  return new Promise(resolve=>{
    const key=crypto.randomUUID(),port=new BroadcastChannel('rush-tab-'+key);
    const discovery=new BroadcastChannel('rush-discover-'+code);
    const timer=setTimeout(()=>{port.close();resolve(null);},450);
    const pending=new Map();
    let serial=0;
    function close(){globalThis.removeEventListener?.('pagehide',close);port.postMessage({bye:true});port.close();}
    port.onmessage=({data})=>{
      if(!data.ready)return pending.get(data.id)?.(data.result);
      clearTimeout(timer);
      globalThis.addEventListener?.('pagehide',close,{once:true});
      resolve({local:true,hosting:false,close,call(body){
        return new Promise(done=>{
          const id=++serial;
          const timeout=setTimeout(()=>{
            pending.delete(id);
            done({error:'Host did not respond. Check that the hosting tab is open.'});
          },5000);
          pending.set(id,result=>{
            clearTimeout(timeout);pending.delete(id);done({...result,code});
          });
          port.postMessage({id,body});
        });
      }});
    };
    discovery.postMessage(key);
    discovery.close();
  });
}
