import { movement } from "./movement.js?v=inkskills1";
// Keep progress in ground-route units so targeting, rewind and seals agree.
export function advanceCrossing(e,route,distance,dt,checkpoints,blocked) {
  const {style,reach,rest}=movement(e.variant);
  const climb=style==='Climber';
  const phase=style==='Phasewalker';
  e.rest=Math.max(0,(e.rest??0)-dt);
  if(e.walk){
    const w=e.walk;
    w.done+=distance;
    if(w.done>=w.length){
      e.progress=w.j+w.done-w.length;
      delete e.walk;
      return;
    }
    e.progress=w.start+(w.j-w.start)*w.done/w.length;
    e.x=w.x+w.dx*w.done;
    e.z=w.z+w.dz*w.done;
    return;
  }
  if(!e.crossing && !e.rest && distance>0){
    const i=Math.ceil(e.progress), a=route[i];
    if(a && i<=e.progress+distance){
      if(!flightPaths.has(route))flightPaths.set(route,checkpoints(route));
      const end=flightPaths.get(route).find(k=>k>i)??i;
      // A shortest path can stay in the adjacent lane long after the wall.
      // Accept a clear straight run from the landing tile to this seal.
      const goal=route[end],x=goal.x-a.x,z=goal.z-a.z;
      const run=Math.abs(x)+Math.abs(z),sx=Math.sign(x),sz=Math.sign(z);
      if(blocked && !(x&&z) && run>2 && end-i>run && end-i-run<=6){
        let last=0;
        for(let n=1;n<run;n++){
          if(blocked.has((a.x+n*sx)+','+(a.z+n*sz)))last=n;
        }
        if((!climb||last<3||blocked.has((a.x+2*sx)+","+(a.z+2*sz))) && last>0 && last<reach && blocked.has((a.x+sx)+","+ (a.z+sz))){
          const len=last+1;
          e.crossing={i,j:i+len+(end-i-run),len,dx:sx*len,dz:sz*len,f:0};
          distance-=i-e.progress;
          e.progress=i;
          e.crossing.walk={x:a.x+len*sx,z:a.z+len*sz,dx:sx,dz:sz,length:run-len,j:end};
        }
      }
      if(!e.crossing)for(let j=Math.min(end,i+8);j>=i+4;j--){
        const b=route[j],dx=b.x-a.x,dz=b.z-a.z,len=phase?Math.hypot(dx,dz):Math.abs(dx)+Math.abs(dz);
        if((!phase&&dx&&dz)||len<2||len>reach||j-i<=len)continue;
        if(climb){
          let connected=true;
          for(let n=1;n<len;n++)if(!blocked?.has((a.x+n*Math.sign(dx))+","+(a.z+n*Math.sign(dz))))connected=false;
          if(!connected)continue;
        }
        if(phase && dx && dz){
          let wall=false;
          for(let n=1;n<10;n++)if(blocked?.has(Math.round(a.x+dx*n/10)+","+Math.round(a.z+dz*n/10)))wall=true;
          if(!wall)continue;
        }
        // A straight open corridor would already be the shortest route.
        if(route[i+1].x===a.x+Math.sign(dx)&&route[i+1].z===a.z+Math.sign(dz))continue;
        e.crossing={i,j,len,dx,dz,f:0};
        distance-=i-e.progress;
        e.progress=i;
        break;
      }
    }
  }
  const c=e.crossing;
  if(!c){e.progress+=distance;return false;}
  c.f+=distance/c.len;
  if(c.f>=1){
    e.progress=c.j+(c.f-1)*c.len;
    e.rest=rest;
    delete e.crossing;
    if(c.walk?.length){
      e.walk={...c.walk,start:c.j,done:0};
      return advanceCrossing(e,route,(c.f-1)*c.len,0,checkpoints,blocked);
    }
    return false;
  }
  e.progress=c.i+(c.j-c.i)*c.f;
  e.x=route[c.i].x+c.dx*c.f;
  e.z=route[c.i].z+c.dz*c.f;
  return true;
}

// Map physical flight distance to the corresponding fraction of each ground leg.
const flightPaths=new WeakMap();
export function advanceFlight(e,route,distance,checkpoints){
  if(!flightPaths.has(route))flightPaths.set(route,checkpoints(route));
  const stops=flightPaths.get(route);
  for(let k=1;k<stops.length;k++){
    const j=stops[k];
    if(j<=e.progress)continue;
    const i=stops[k-1];
    const a=route[i],b=route[j],dx=b.x-a.x,dz=b.z-a.z;
    const length=Math.hypot(dx,dz);
    const left=length*(j-e.progress)/(j-i);
    if(distance>=left){
      distance-=left;
      e.progress=j;
      e.x=b.x;e.z=b.z;
      continue;
    }
    e.progress+=distance*(j-i)/length;
    const f=(e.progress-i)/(j-i);
    e.x=a.x+dx*f;e.z=a.z+dz*f;
    e.heading=Math.atan2(-dx,-dz);
    break;
  }
}
export function splitRevenant(game,e,out){
  const hp=Math.floor(e.maxHp*.175);
  if(!hp)return;
  for(const side of [-1,1]){
    game.extraSpawned=(game.extraSpawned??0)+1;
    out.push({id:++game.nextId,variant:'shard',name:'Obsidian Shard',
      category:'Easy',categoryColor:0xca86ff,tier:e.tier,boss:false,
      age:3,progress:e.progress,x:e.x,z:e.z,hp,maxHp:hp,
      speed:e.speed*(1.24+side*.09),statuses:{},controlLock:0,liveRoute:e.liveRoute,rewindFloor:e.rewindFloor,wave:e.wave});
  }
}
