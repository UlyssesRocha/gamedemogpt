import {loadPeer,openPeer,findLocalHost} from './rush-peer.js?v=peer3';
import {SCROLL_ROOTS,STOPS,elementInfo,protectedTile} from './logic.js';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const room=new URLSearchParams(location.search).get('room')||'';
$('code').value=room;
let session=JSON.parse(sessionStorage.getItem('rush:'+room)||'null'),state,b,choice=[],busy=false,revision=0,timer;
const notice=s=>$('notice').textContent=s;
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
      if(endpoint==='state'){sessionStorage.removeItem('rush:'+session.code);session=null;$('entry').hidden=false;$('match').hidden=canvas.hidden=true;}
      return notice(data.error);
    }
    if(data.token){
      session={token:data.token,code:data.code};
      if(!transport?.hosting)sessionStorage.setItem('rush:'+data.code,JSON.stringify(session));
      history.replaceState(null,'','?room='+data.code);
    }
    if(state?.phase!==data.state.phase||b?.wave!==data.state.players[data.state.seat].board?.wave)choice=[];
    state=data.state;
    if($('notice').textContent.startsWith('Connection interrupted.'))notice('');
    render();
  }catch(e){if(rev===revision)notice(session?'Connection interrupted. Refreshing room…':e.message);}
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
  $('options').append(el);
}
function confirm(label,fn,enabled){
  const el=$('confirm');el.hidden=false;el.textContent=label;el.onclick=fn;el.disabled=!enabled;
}
function render(){
  const {players,seat,phase,chapter,lastSeal}=state,me=players[seat];
  b=me.board;
  $('entry').hidden=true;$('match').hidden=false;
  $('room').textContent='ROOM '+session.code;
  $('copy').disabled=!!transport?.hosting&&!reachable;
  $('hosting').textContent=transport?.hosting?(reachable?'Hosting online · Keep this tab open':'Reconnecting · New players cannot join yet'):transport?(transport.local?'Local tab · ':'WebRTC · ')+players[0].name:'';
  $('players').textContent=players.map(p=>{
    const g=p.board;
    return nameOf(p)+(g?' · '+(g.lives>0?g.lives+' ♥ · '+g.count+' mobs · '+g.used+'/7':'Out'):(phase==='ban'?p.voted:p.drafted)?' ✓':'');
  }).join('\n');
  const title=$('title'),detail=$('detail');
  title.textContent='Waiting for players · '+players.length+'/4';
  detail.textContent='';$('confirm').hidden=true;
  // Keep controls mounted during polls so pointer-down and pointer-up hit the same button.
  const key=JSON.stringify([phase,me.voted,me.drafted,b?.wave,b?.used,b?.placements.map(t=>t.id),choice,chapter,b?.lives>0]);
  const changed=key!==render.key;render.key=key;
  if(changed)$('options').replaceChildren();
  if(phase==='error'){title.textContent='Match stopped';return;}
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
  if(!b)return;
  canvas.hidden=false;draw();
  if(phase==='finished'){title.textContent=state.draw?'Draw':players[state.winner].name+' wins';return;}
  if(b.lives<=0){title.textContent='Eliminated';return;}
  title.textContent=chapter?'Wave '+chapter+' · '+players[lastSeal].name:'Prepare Wave 1';
  const pieces=[...b.placements,...b.towers].filter(t=>choice.includes(t.id));
  detail.textContent='Build '+b.wave+' · '+b.used+'/7'+(b.pending?' · '+b.pending+' queued':'')+' — '+
    (b.next?'Tap a tile to place '+elementInfo(b.next).name:'Tap a gold-ringed tower to keep it.')+
    (pieces.length?' '+pieces.map(t=>t.name).join(' + '):'');
  if(changed){
    if(choice.length>=2)option('Bind',()=>send('bind',{ids:choice}));
    if(choice.length)option('Clear selection',()=>{choice=[];render();});
    option('Remove wall',()=>{choice=['wall'];render();},choice[0]==='wall');
  }
  if(b.phase==='choose')confirm(b.canSeal?'Select & Start Wave '+b.wave:'Select & Continue',()=>send('select',{id:choice[0]}),choice.length===1&&b.placements.some(t=>t.id===choice[0]));
}
canvas.onclick=e=>{
  if(busy||!b||b.lives<=0||state.phase!=='race')return;
  const x=Math.floor(e.offsetX*17/canvas.clientWidth),z=Math.floor(e.offsetY*17/canvas.clientHeight);
  const piece=[...b.placements,...b.towers].find(t=>t.x===x&&t.z===z);
  if(choice[0]==='wall'){
    choice=[];render();
    if(b.walls.includes(x+','+z))send('destroy',{x,z});else notice('Tap a wall to remove it.');
  }else if(piece)toggle(piece.id,3);
  else if(b.phase==='place')send('place',{x,z});
};
function draw(){
  const c=ctx,pos=x=>25+x*50;
  function dot(x,z,r,color){
    c.fillStyle=color;c.beginPath();c.arc(pos(x),pos(z),r,0,Math.PI*2);c.fill();
  }
  function line(points,color,width){
    c.beginPath();for(const p of points)c.lineTo(pos(p.x),pos(p.z));
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function label(x,z,text,color){
    c.font='bold 19px system-ui';c.textAlign='center';c.fillStyle=color;c.fillText(text,pos(x),pos(z)+7,40);
  }
  c.fillStyle='#ac956f';c.fillRect(0,0,850,850);
  for(let x=0;x<17;x++)for(let z=0;z<17;z++){
    c.fillStyle=protectedTile(x,z)?'#b8a17a':(x+z)%2?'#ebd9b5':'#e4cfa7';c.fillRect(x*50,z*50,49,49);
  }
  line(b.route,'#bb9766',9);
  for(const w of b.activeWaves)line(w.route,'#886040',5);
  for(const p of STOPS){dot(p.x,p.z,21,'#443450');label(p.x,p.z,p.name,'#ffda82');}
  for(const wall of b.walls){const [x,z]=wall.split(',');c.fillStyle='#72665e';c.fillRect(x*50+6,z*50+6,38,38);}
  for(const t of [...b.towers,...b.placements]){
    dot(t.x,t.z,24,choice.includes(t.id)?'#00f5ff':b.placements.includes(t)?'#ffbd16':'#233044');
    dot(t.x,t.z,19,'#'+(t.color>>>0).toString(16).padStart(6,'0').slice(-6));
    dot(t.x,t.z,15,'#162439');label(t.x,t.z,t.code||t.name[0],'white');
  }
  for(const s of b.shots)if(s.from&&s.to)line([s.from,s.to],'#fff',4);
  for(const e of b.enemies){
    dot(e.x,e.z,13,'#351a29');dot(e.x,e.z,10,e.flying?'#bf65fa':'#dc4442');
    c.fillStyle='#287651';c.fillRect(pos(e.x)-13,pos(e.z)-18,26*e.hp/e.maxHp,4);
  }
}
if(session){if(isPeer(room))connect(false,true);else request('state');}
