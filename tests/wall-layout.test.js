import test from "node:test";
import assert from "node:assert/strict";
import {occupiedCells,createGame,calculateRoute,beginNextWave,demolishTile,placeElement} from "../src/logic.js";
import {bindingOutline,wallMask,wallOutline,wallStyle,WALL_DIRECTIONS,wallCornerMask,WALL_CORNERS} from "../src/wall-layout.js";
test("all 16 wall shapes match cardinal neighbours and stay within their tile",()=>{
  for(let mask=0;mask<16;mask++){
    const x=8,z=8,walls=new Set(["8,8","7,7","9,9"]);
    WALL_DIRECTIONS.forEach(([dx,dz],i)=>{if(mask&(1<<i))walls.add((x+dx)+","+(z+dz));});
    assert.equal(wallMask(walls,x,z),mask);
    const p=wallOutline(mask);
    assert.equal(Math.min(...p.map(v=>v[1])),mask&1?-.5:-.36);
    assert.equal(Math.max(...p.map(v=>v[0])),mask&2?.5:.36);
    assert.equal(Math.max(...p.map(v=>v[1])),mask&4?.5:.36);
    assert.equal(Math.min(...p.map(v=>v[0])),mask&8?-.5:-.36);
    assert.ok(p.every(([a,b])=>Math.abs(a)<=.5&&Math.abs(b)<=.5));
  }
});
test("wall connections are symmetric and demolition removes a join",()=>{
  const walls=new Set(["4,4","5,4"]);assert.equal(wallMask(walls,4,4),2);assert.equal(wallMask(walls,5,4),8);
  walls.delete("5,4");assert.equal(wallMask(walls,4,4),0);
});
test("paper style is stable across redraws and includes multiple variants",()=>{
  const variants=new Set();
  for(let x=0;x<17;x++)for(let z=0;z<17;z++){const s=wallStyle(x,z);assert.equal(s,wallStyle(x,z));assert.ok(s>=0&&s<12);variants.add(s);}
  assert.equal(variants.size,12);
});

test("isolated diagonal walls touch the exact grid vertex, with symmetric joins",()=>{
  WALL_CORNERS.forEach(([dx,dz],i)=>{
    const x=8,z=8,other=(x+dx)+","+(z+dz),walls=new Set(["8,8",other]);
    const mask=wallCornerMask(walls,x,z);
    assert.equal(mask,1<<i);assert.equal(wallCornerMask(walls,x+dx,z+dz),1<<((i+2)%4));
    const outline=wallOutline(wallMask(walls,x,z),.36,mask);
    assert.ok(outline.some(([a,b])=>a===dx*.5&&b===dz*.5));
    assert.ok(outline.every(([a,b])=>Math.abs(a)<=.5&&Math.abs(b)<=.5));
    walls.delete(other);assert.equal(wallCornerMask(walls,x,z),0);
  });
});
test("a cardinal wall makes a diagonal strap redundant",()=>{
  const walls=new Set(["8,8","9,9","9,8"]);
  assert.equal(wallCornerMask(walls,8,8),0);
  assert.equal(wallCornerMask(walls,9,9),0);
});
test("diagonal corners preserve four-way movement around their sides",()=>{
  const walls=new Set(["8,8","9,9"]);
  assert.ok(!walls.has("8,9"));assert.ok(!walls.has("9,8"));
  assert.equal(wallMask(walls,8,8),0);
});

test("walls and tower bases connect on all edges and diagonal corners",()=>{
  for(const [dx,dz] of WALL_DIRECTIONS){
    const g=createGame(()=>0);g.walls.add("7,7");g.towers=[{id:100,x:7+dx,z:7+dz}];
    const occupied=occupiedCells(g);
    assert.ok(wallMask(occupied,7,7));assert.ok(wallMask(occupied,7+dx,7+dz));
    assert.equal(wallCornerMask(occupied,7,7),0);
  }
  for(const [dx,dz] of WALL_CORNERS){
    const g=createGame(()=>0);g.walls.add("7,7");g.towers=[{id:100,x:7+dx,z:7+dz}];
    const occupied=occupiedCells(g);
    assert.ok(wallCornerMask(occupied,7,7));assert.ok(wallCornerMask(occupied,7+dx,7+dz));
    const outline=wallOutline(wallMask(occupied,7,7),.36,wallCornerMask(occupied,7,7));
    assert.ok(outline.some(([x,z])=>x===dx*.5&&z===dz*.5));
  }
});
test("newly placed pieces and adjacent towers join without adding occupied cells",()=>{
  const g=createGame(()=>0);
  g.towers=[{id:100,x:6,z:6},{id:101,x:7,z:6}];
  assert.equal(placeElement(g,8,6,0),null);
  const occupied=occupiedCells(g);
  assert.equal(occupied.size,3);
  assert.equal(wallMask(occupied,6,6),2);
  assert.equal(wallMask(occupied,7,6),10);
  assert.equal(wallMask(occupied,8,6),8);
  assert.ok(calculateRoute(g));
});
test("destroying a tower breaks the visual connection and frees its original tile",()=>{
  const g=createGame(()=>0);g.walls.add("6,6");g.towers=[{id:100,type:"paper",name:"Paper",x:7,z:7}];
  beginNextWave(g,()=>0);
  assert.ok(wallCornerMask(occupiedCells(g),6,6));
  assert.equal(demolishTile(g,7,7),null);
  assert.equal(wallCornerMask(occupiedCells(g),6,6),0);
  assert.ok(!occupiedCells(g).has("7,7"));
  assert.ok(calculateRoute(g));
});

test("every neighbourhood keeps the cover and recessed page edges aligned",()=>{
  for(let bits=0;bits<256;bits++){
    const walls=new Set(["8,8"]);
    [...WALL_DIRECTIONS,...WALL_CORNERS].forEach(([x,z],i)=>{
      if(bits&(1<<i))walls.add((8+x)+","+(8+z));
    });
    const mask=wallMask(walls,8,8),corners=wallCornerMask(walls,8,8);
    const outer=bindingOutline(mask,.362,corners);
    for(const radius of [.32,.341,.362]){
      const outline=bindingOutline(mask,radius,corners);
      assert.equal(outline.length,outer.length);
      assert.equal(new Set(outline.map(p=>p.join(","))).size,outline.length);
      assert.ok(outline.every(p=>p.every(v=>Math.abs(v)<=.5)));
      WALL_DIRECTIONS.forEach(([dx,dz],i)=>{
        const edge=outline.filter(([x,z])=>dx*x+dz*z===.5);
        if(mask&(1<<i))assert.deepEqual(edge.map(([x,z])=>Math.abs(x*dz-z*dx)),[radius,radius]);
        else assert.ok(edge.every(([x,z])=>Math.abs(x*dz-z*dx)>=.43));
      });
      WALL_CORNERS.forEach(([dx,dz],i)=>{
        assert.equal(outline.some(([x,z])=>x===dx*.5&&z===dz*.5),!!(corners&(1<<i)));
      });
    }
  }
});
