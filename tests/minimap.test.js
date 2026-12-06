import test from "node:test";
import assert from "node:assert/strict";
import { createGame, placeElement, calculateRoute } from "../src/logic.js";
import { minimapState, AtlasMinimap } from "../src/minimap.js";

test("minimap mirrors actual walls, towers, preview counts and moving creatures",()=>{
  const g=createGame(()=>0);
  g.walls.add("4,4");g.towers.push({id:100,x:5,z:4,type:"paper"});
  assert.equal(placeElement(g,6,4,0),null);
  g.enemies=[{id:101,x:7.5,z:8,hp:20,boss:false}];
  const preview=calculateRoute(g,"7,4");
  const state=minimapState(g,preview);
  assert.equal(state.route,preview);
  assert.equal([...state.counts.values()].reduce((a,n)=>a+n,0),preview.length);
  assert.deepEqual(state.walls,[{x:4,z:4}]);
  assert.equal(state.towers[0].temporary,false);
  assert.equal(state.placements[0].temporary,true);
  assert.equal(state.enemies[0].x,7.5);
});
test("minimap caches static board but redraws mobs and handles route updates",()=>{
  function fakeCanvas(){
    const calls=[];
    const ctx=new Proxy({},{
      get(o,k){if(k in o)return o[k];return (...args)=>calls.push([k,...args]);}
    });
    return {calls,getContext:()=>ctx};
  }
  const g=createGame(()=>0),screen=fakeCanvas(),base=fakeCanvas();
  const map=new AtlasMinimap(screen,()=>base);
  map.draw(g);const first=base.calls.length;
  assert.ok(first>0);assert.equal(screen.width,272);
  g.enemies=[{x:5.4,z:8,hp:20,boss:true}];map.draw(g);
  assert.equal(base.calls.length,first);
  assert.ok(screen.calls.some(c=>c[0]==="arc"&&c[1]===(5.4+.5)*16&&c[3]===5.5));
  g.walls.add("4,4");g.route=calculateRoute(g);map.draw(g);
  assert.ok(base.calls.length>first);
});
