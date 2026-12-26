import {seatColor} from "./seat-colors.js";
import {loadPeer,openPeer,findLocalHost} from './rush-peer.js?v=route1';
import {SCROLL_ROOTS} from './logic.js';
export function startRush({play,planner,icon,toast}){
const $=id=>document.getElementById(id);
const room=new URLSearchParams(location.search).get('room')||'';
$('code').value=room;
let session=JSON.parse(sessionStorage.getItem('rush:'+room)||'null'),state,b,choice=[],busy=false,revision=0,timer;
const notice=s=>{if(s&&($('modeStart').hidden||b))toast(s);$('notice').textContent=s;};
const nameOf=p=>p.name+(p.seat===state.seat?' (you)':'');
let reachable=false,transport,connecting=false,disconnected=false;
const isPeer=code=>/^P[A-F0-9]{12}$/.test(code);
async function connect(hosting,resume=false){
  if(connecting||busy)return;
  const code=hosting?'P'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase():$('code').value.trim().toUpperCase();
  if(!isPeer(code))return notice('Enter a valid player-hosted room code.');
  if(!resume)session=null;
  transport=null;
  connecting=true;
  disconnected=false;
  notice(hosting?'Opening room…':'Connecting to host…');
  try{
    transport=hosting||$('remote').checked?null:await findLocalHost(code);
    transport??=await openPeer(await loadPeer(),code,hosting,(message,ended)=>{
      notice(message);
      if(ended){
        disconnected=true;
        clearTimeout(timer);
      }
    },online=>{reachable=online;});
    notice('');
    await request(resume?'state':hosting?'create':'join');
    if(!session||disconnected){const msg=$('notice').textContent;transport.close();transport=null;notice(msg);}
  }catch(e){session=null;notice(e.message);}
  finally{connecting=false;}
}
async function serverRequest(endpoint,body){
  const res=await fetch('./api/race/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),signal:AbortSignal.timeout(6000)});
  if(res.status===404)throw Error('Server rooms require the Node game server.');
  return res.json();
}
async function request(endpoint,action){
  if(busy)return;
  const rev=++revision;
  busy=endpoint!=='state';
  clearTimeout(timer);
  if(busy)notice('');
  try{
    const body=endpoint==='join'||endpoint==='create'?{name:$('name').value,code:$('code').value.trim()}:{...session,action};
    const data=transport?await transport.call({...body,endpoint}):await serverRequest(endpoint,body);
    if(disconnected)return;
    if(rev!==revision)return;
    if(data.error){
      if(endpoint==='state'&&transport&&data.error.startsWith('Host did'))return notice(data.error);
      if(endpoint==='state'){sessionStorage.removeItem('rush:'+session.code);session=null;$('entry').hidden=false;$('match').hidden=true;$('modeStart').hidden=false;}
      return notice(data.error);
    }
    if(data.token){
      session={token:data.token,code:data.code};
      if(!transport?.hosting)sessionStorage.setItem('rush:'+data.code,JSON.stringify(session));
      history.replaceState(null,'','?rush=1&room='+data.code);
    }
    if(state?.phase!==data.state.phase||b?.wave!==data.state.players[data.state.seat].board?.wave)choice=[];
    state=data.state;
    if($('notice').textContent.startsWith('Connection interrupted.'))notice('');
    render(action);
  }catch(e){console.error(e);if(rev===revision)notice(session?'Connection interrupted. Refreshing room…':e.message);}
  finally{
    if(rev===revision){
      busy=false;
      if(!disconnected&&session&&state?.phase!=='finished')timer=setTimeout(()=>request('state'),state?.phase==='race'?125:700);
    }
  }
}
$('host').onclick=()=>connect(true);
$('create').onclick=()=>{if(!connecting)return request('create');};
$('join').onclick=()=>{
  if(connecting)return;
  const code=$('code').value.trim().toUpperCase();
  if(isPeer(code))return connect(false);
  if(!/^[A-F0-9]{8}$/.test(code))return notice('Check the invitation code.');
  request('join');
};
if(!location.hostname?.endsWith('.github.io')){
  fetch('./api/race/status').then(r=>r.json()).then(data=>{$('create').hidden=!data.race;}).catch(()=>{});
}
globalThis.addEventListener?.('beforeunload',e=>{
  if(transport?.hosting&&session&&state?.phase!=='finished'){
    e.preventDefault();e.returnValue=true;
  }
});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);notice('Invite copied.');}catch{notice(location.href);}};
function send(type,fields={}){request('action',{type,chapter:b?.wave,...fields});}
function toggle(id,max){
  if(choice.includes(id))choice=choice.filter(x=>x!==id);
  else if(choice.length<max)choice.push(id);
  else choice=[id];
  render();
}
function option(label,fn,selected=false){
  const el=document.createElement('button');el.textContent=label;el.onclick=fn;
  if(selected)el.className='picked';
  el.prepend(icon(label));
  $('options').append(el);
}
function confirm(label,fn,enabled){
  const el=$('confirm');el.hidden=false;el.textContent=label;el.onclick=fn;el.disabled=!enabled;
}
function render(action){
  const {players,seat,phase,chapter,lastSeal}=state,me=players[seat];
  b=me.board;
  if(b){
    play(state,action);
    return;
  }
  $('entry').hidden=true;$('match').hidden=false;
  $('room').textContent='ROOM '+session.code;
  $('copy').disabled=!!transport?.hosting&&!reachable;
  $('hosting').textContent=transport?.hosting?(reachable?'Hosting online · Keep this tab open':'Reconnecting · New players cannot join yet'):transport?(transport.local?'Local tab · ':'WebRTC · ')+players[0].name:'';
  $('players').replaceChildren(...players.map(p=>{
    const row=document.createElement('div');
    row.style.color=seatColor(p.seat);
    row.textContent='◆ '+nameOf(p)+((phase==='ban'?p.voted:p.drafted)?' ✓':'');
    return row;
  }));
  const title=$('title'),detail=$('detail');
  title.textContent='Waiting for players · '+players.length+'/4';
  detail.textContent='';$('confirm').hidden=true;
  // Keep controls mounted during polls so pointer-down and pointer-up hit the same button.
  const key=JSON.stringify([phase,me.voted,me.drafted,b?.wave,b?.used,b?.placements.map(t=>t.id),choice,chapter,b?.lives>0]);
  const changed=key!==render.key;render.key=key;
  if(changed)$('options').replaceChildren();
  if(phase==='error'){title.textContent='Match stopped';return;}
  if(phase==='draft'&&!me.drafted){
    planner(state.banned,state.deadline,roots=>send('draft',{roots}));
    return;
  }
  if(phase==='draft'){$('modeStart').hidden=false;$('scrollSelection').hidden=true;}
  if(phase==='ban'||phase==='draft'){
    const ban=phase==='ban',locked=ban?me.voted:me.drafted;
    title.textContent=locked?'Waiting for opponents':ban?'Vote to ban one scroll':'Choose five scrolls';
    detail.textContent=(ban?'One vote will be drawn.':'Banned · '+state.banned)+' · '+Math.max(0,Math.ceil((state.deadline-Date.now())/1000))+'s';
    if(!locked){
      if(changed)for(const root of SCROLL_ROOTS)if(root!==state.banned)option(root,()=>toggle(root,ban?1:5),choice.includes(root));
      confirm(ban?'Vote':'Lock scrolls',()=>ban?send('vote',{root:choice[0]}):send('draft',{roots:choice}),choice.length===(ban?1:5));
    }
    return;
  }
 }
$('raceLobby').hidden=false;
document.querySelector('.mode-panel').hidden=true;
document.querySelector('.mode-subtitle').textContent='Wave Rush';
if(session){if(isPeer(room))connect(false,true);else request('state');}
return (type,fields)=>{if(busy)return toast('Waiting for the host…');send(type,fields);};
}
