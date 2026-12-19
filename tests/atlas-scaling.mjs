import assert from "node:assert/strict";
import {atlasCurve,availableBindings,bindingResultPreview,combineAt,createGame,elementInfo,towerForScrolls} from "../src/logic.js";
import {atlasSets} from "../src/atlases.js";
import {plans} from "../src/planner.js";

const costs=new Map(plans.map(p=>[p.r.id,p.pieces]));
const groups=new Map();
let checked=0;
for(const roots of atlasSets){
  const profile=atlasCurve(roots);
  assert.equal(atlasCurve([...roots].reverse()),profile);
  groups.set(profile.label,1+(groups.get(profile.label)??0));
  const recipes=availableBindings({scrollRoots:roots}).filter(r=>r.crafted);
  const game=createGame(()=>.5,roots);
  for(const r of recipes){
    const tower=towerForScrolls(r,roots);
    assert.equal(tower.basePieces,costs.get(r.id));
    const pieces=r.ingredients.map((type,i)=>({...towerForScrolls(elementInfo(type),roots),type,id:i+1,x:4+i,z:5}));
    const preview=bindingResultPreview(r,pieces,roots);
    for(const stat of ["budgetDps","damage","interval","utility"])assert.equal(preview[stat],tower[stat],r.name);
    if(r.stage===1){
      assert.equal(Math.round(100*tower.budgetDps/r.budgetDps),Math.round(100*profile.factors[1]));
    }else{
      for(const extra of [0,1.4]){
        const input=elementInfo(r.a);
        const parent=towerForScrolls(input,roots,input.basePieces*(1+extra));
        const result=towerForScrolls(r,roots,r.basePieces+input.basePieces*extra);
        assert(result.budgetDps>parent.budgetDps,r.name);
        if(parent.damage>0)assert(result.damage/result.interval>parent.damage/parent.interval,r.name);
        if(["boost","curse"].includes(r.power))assert(result.utility>parent.utility,r.name);
        if(r.power==="control")assert(result.interval<parent.interval,r.name);
      }
    }
    for(const other of recipes){
      if(other.stage!==r.stage||other.basePieces>=r.basePieces)continue;
      assert(tower.budgetDps>towerForScrolls(other,roots).budgetDps);
    }
    game.placements=pieces;game.nextId=3;game.walls.clear();
    assert.equal(combineAt(game,1,1,2,3),null);
    assert.equal(game.placements[0].budgetDps,tower.budgetDps);
    checked++;
  }
}
assert.equal(groups.size,3);
console.log(checked,"binds checked",Object.fromEntries(groups));
