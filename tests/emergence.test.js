import test from "node:test";
import assert from "node:assert/strict";
import {createGame,startCombat,stepCombat} from "../src/logic.js";

for(const pace of [1,2,3])for(const variant of ["revenant","boss"]){
  test(variant+" children emerge before exit at "+pace+"x",()=>{
    const rng=()=>.4;
    const game=createGame(rng,undefined,"turbo");
    Object.assign(game,{wave:19,phase:"ready"});
    startCombat(game,rng);
    for(const group of game.groups)group.spawned=group.plan.roster.length;
    const end=game.route.length-1;
    game.enemies.push({...game.route[end],id:++game.nextId,variant,boss:variant==="boss",
      hp:variant==="boss"?74:0,maxHp:100,tier:2,progress:end-.001,speed:6,age:3,statuses:{},wave:19});
    const tick=()=>stepCombat(game,pace/60,rng,1/60);
    tick();
    const lives=game.lives;
    assert.equal(game.enemies.length,variant==="boss"?1:2);
    for(let i=1;i<48;i++){
      tick();
      assert.equal(game.lives,lives);
      for(const e of game.enemies)assert.equal(e.progress,end-.001);
    }
    for(let i=0;i<4&&game.enemies.length;i++)tick();
    assert.equal(game.lives,lives-(variant==="boss"?1:6));
  });
}
