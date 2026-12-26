import {SCROLL_ROOTS,validScrolls,createGame,enableRace,beginNextWave,launchRaceWave,planWave,stepCombat,placeElement,keepElement,combineAt,canUndoBinding,undoBinding,moveBindingResult,demolishTile,setTowerTarget} from "../src/logic.js?v=route1";

export function weightedBan(votes,rng=Math.random){
  if(votes.length!==4||votes.some(v=>!SCROLL_ROOTS.includes(v)))throw Error("Four valid ban votes required.");
  return votes[Math.min(3,Math.max(0,Math.floor(rng()*4)))];
}
export function seededRandom(seed){
  let state=seed>>>0;
  return ()=>{state=(state+0x6D2B79F5)|0;let t=Math.imul(state^(state>>>15),1|state);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
}
export class RaceRoom{
  constructor({rng=Math.random,seed=Math.floor(rng()*4294967296)}={}){
    this.rng=rng;this.seed=seed;this.phase="lobby";this.players=[];this.chapter=0;this.banned=null;this.winner=null;this.draw=false;this.lastSeal=null;this.deadline=null;this.banMs=20000;this.draftMs=45000;
  }
  join(name){
    if(this.phase!=="lobby"||this.players.length>=4)throw Error("Room is full or already started.");
    const seat=this.players.length;
    this.players.push({seat,name:String(name||"Player "+(seat+1)).trim().slice(0,24)||"Player "+(seat+1),vote:null,roots:null,game:null,eliminatedAt:null,eventSeq:0,events:[]});
    if(this.players.length===4){this.phase="ban";this.deadline=Date.now()+this.banMs;}
    return seat;
  }
  randomFor(chapter){return seededRandom(this.seed^Math.imul(chapter,0x9E3779B1));}
  vote(seat,root){
    const p=this.players[seat];
    if(this.phase!=="ban"||!p||p.vote!==null||!SCROLL_ROOTS.includes(root))throw Error("Invalid or already locked vote.");
    p.vote=root;
    if(this.players.every(x=>x.vote!==null)){this.banned=weightedBan(this.players.map(x=>x.vote),this.rng);this.phase="draft";this.deadline=Date.now()+this.draftMs;}
  }
  draft(seat,roots){
    const p=this.players[seat];
    if(this.phase!=="draft"||!p||p.roots||!validScrolls(roots)||roots.includes(this.banned))throw Error("Choose five distinct permitted scrolls.");
    p.roots=[...roots];
    if(this.players.every(x=>x.roots)){
      for(const player of this.players)player.game=enableRace(createGame(this.randomFor(1),player.roots,"race"));
      this.phase="race";this.deadline=null;
    }
  }
  command(seat,action){
    const p=this.players[seat];
    if(!p||!action||typeof action!=="object")throw Error("Invalid command.");
    if(action.type==="vote")return this.vote(seat,action.root);
    if(action.type==="draft")return this.draft(seat,action.roots);
    const g=p.game;
    if(this.phase!=="race"||!g||g.lives<=0)throw Error("Atlas is not active.");
    // Chapter guards prevent delayed inputs from mutating the next hand.
    if(action.chapter!==g.wave)throw Error("Chapter changed. Refresh and retry.");
    let error;
    switch(action.type){
      case "place":error=placeElement(g,action.x,action.z,g.selectedHand);break;
      case "select":
        error=keepElement(g,action.id);
        if(!error)return this.seal(seat);
        break;
      case "bind":
        if(!Array.isArray(action.ids)||action.ids.length<2||action.ids.length>3||action.ids.some(id=>!Number.isSafeInteger(id)))throw Error("Select two or three ingredients.");
        error=combineAt(g,action.destinationId??action.ids[0],...action.ids);break;
      case "undoBinding":error=undoBinding(g,action.id);break;
      case "moveBinding":error=moveBindingResult(g,action.id,action.x,action.z);break;
      case "destroy":error=demolishTile(g,action.x,action.z);break;
      case "aim":if(!setTowerTarget(g,action.id,action.x,action.z))error="Target must be inside the selected tower range.";break;
      
      default:throw Error("Unknown action.");
    }
    if(error)throw Error(error);
  }
  seal(seat){
    const p=this.players[seat],g=p?.game;
    if(this.phase!=="race"||!g||g.lives<=0||g.phase!=="ready"||g.wave>this.chapter+1)
      throw Error("Finish your build first.");
    // Only the first selection for this hand releases enemies. Others catch up.
    if(g.wave===this.chapter+1){
      const plan=planWave(g.wave,this.randomFor(g.wave+1000000));
      for(const player of this.players)if(player.game.lives>0)launchRaceWave(player.game,plan);
      this.chapter=g.wave;
      this.lastSeal=seat;
    }
    beginNextWave(g,this.randomFor(g.wave+1));
  }
  tick(dt){
    if(this.phase==="ban"&&Date.now()>=this.deadline){for(const p of this.players)if(p.vote===null)this.vote(p.seat,SCROLL_ROOTS[Math.floor(this.rng()*SCROLL_ROOTS.length)]);}
    if(this.phase==="draft"&&Date.now()>=this.deadline){for(const p of this.players)if(!p.roots){const pool=SCROLL_ROOTS.filter(r=>r!==this.banned),roots=[];while(roots.length<5)roots.push(pool.splice(Math.floor(this.rng()*pool.length),1)[0]);this.draft(p.seat,roots);}}
    if(this.phase!=="race")return;
    for(const p of this.players){
      if(p.game.lives<=0)continue;
      stepCombat(p.game,dt);
      for(const [kind,list] of [["death",p.game.mobDeaths],["escape",p.game.mobEscapes]])for(const mob of list)p.events.push({seq:++p.eventSeq,kind,mob});
      if(p.events.length>128)p.events.splice(0,p.events.length-128);
      if(p.game.lives<=0)p.eliminatedAt=this.chapter;
    }
    const alive=this.players.filter(p=>p.game.lives>0);
    if(alive.length<=1){this.phase="finished";this.winner=alive[0]?.seat??null;this.draw=alive.length===0;}
  }
  snapshot(seat,compact=false){
    const nextWave=this.chapter+1;
    this.preview??=null;
    if(this.phase==="race"&&this.preview?.wave!==nextWave)this.preview=planWave(nextWave,this.randomFor(nextWave+1000000));
    return {preview:this.preview,phase:this.phase,seat,chapter:this.chapter,deadline:this.deadline,banned:this.banned,lastSeal:this.lastSeal,winner:this.winner,draw:this.draw,
      players:this.players.map(p=>{
        const g=p.game;
        return {seat:p.seat,name:p.name,voted:p.vote!==null,vote:this.phase==="ban"?null:p.vote,drafted:!!p.roots,
          roots:this.phase==="draft"&&p.seat!==seat?null:p.roots,eliminatedAt:p.eliminatedAt,
          board:g?{count:g.enemies.length,wave:g.wave,lives:g.lives,kills:g.kills,phase:g.phase,used:g.used.length,canSeal:g.wave===this.chapter+1&&g.phase==="choose",next:p.seat===seat?g.hand[g.selectedHand]:undefined,time:g.time,pending:this.chapter+1-g.wave,
            activeWaves:g.activeWaves.map(w=>({wave:w.wave,route:w.route,remaining:w.plan.roster.length-w.spawned+g.enemies.filter(e=>e.wave===w.wave).length})),
            undoable:p.seat===seat?[...g.towers,...g.placements].filter(t=>canUndoBinding(g,t.id)).map(t=>t.id):[],
            towers:g.towers,placements:g.placements,walls:[...g.walls],olderTiles:p.seat===seat?[...g.olderTiles]:[],route:g.route,
            enemies:g.enemies.map(({liveRoute,...enemy})=>{
              if(liveRoute){
                const i=Math.floor(enemy.progress);
                enemy.segment=liveRoute.slice(i,i+2);
              }
              return enemy;
            }),
            shots:g.shots,events:compact?p.events.slice(-12):p.events,eventSeq:p.eventSeq,message:g.message}:null};
      })};
  }
}
