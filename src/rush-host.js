import {RaceRoom} from '../server/race-room.js?v=route1';

// Only the host transport can mark a request local. Clients never supply seats.
export function createHost(){
  const match=new RaceRoom(),tokens=new Map();
  let last=performance.now();
  return {
    tick(){
      const now=performance.now();
      if(match.phase!=='error'&&match.phase!=='finished'){
        try{match.tick(Math.min(.1,(now-last)/1000));}
        catch(e){console.error(e);match.phase='error';}
      }
      last=now;
    },
    handle({endpoint,name,token,action},local){
      try{
        let seat=tokens.get(token),issued;
        if(endpoint==='create'||endpoint==='join'){
          if((endpoint==='create')!==local||(!local&&!match.players.length))throw Error('Invalid join.');
          seat=match.join(typeof name==='string'?name:'');
          issued=crypto.randomUUID();
          tokens.set(issued,seat);
        }else{
          if(seat===undefined||(seat===0)!==local)throw Error('Invalid room session.');
          if(endpoint==='action')match.command(seat,action);
          else if(endpoint!=='state')throw Error('Unknown request.');
        }
        return {token:issued,state:match.snapshot(seat,true)};
      }catch(e){return {error:e.message};}
    }
  };
}
