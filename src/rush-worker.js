import {createHost} from './rush-host.js';
const host=createHost();
setInterval(host.tick,50);
self.onmessage=({data:{channel,id,body}})=>{
  const result=host.handle(body,channel===0);
  self.postMessage({channel,id,result});
};
