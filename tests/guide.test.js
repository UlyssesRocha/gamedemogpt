import test from "node:test";
import assert from "node:assert/strict";
import {starter,suggestTile,suggestKeeper} from "../src/guide.js";
import {createGame,placeElement,confirmKeeper,stepCombat,normalWaveStats} from "../src/logic.js";

test("guided suggestions let a beginner finish three waves without binding",()=>{
  for(let seed=1;seed<=12;seed++){
    let state=seed;
    const rng=()=> (state=state*16807%2147483647)/2147483647;
    const game=createGame(rng,starter);
    for(let wave=1;wave<=3;wave++){
      for(let i=0;i<5;i++){
        const {x,z}=suggestTile(game);
        assert.equal(game.used.length,i);
        assert.equal(placeElement(game,x,z,game.selectedHand),null);
      }
      const keeper=suggestKeeper(game);
      assert.ok(keeper.damage>0);
      assert.equal(confirmKeeper(game,keeper.id),null);
      for(let frame=0;frame<3600&&game.phase==="combat";frame++)stepCombat(game,1/30,rng);
      assert.equal(game.wave,wave+1);
      assert.equal(game.phase,"place");
      if(wave===1)assert.equal(game.lives,100);
    }
  }
});
test("opening relief ends at wave 15",()=>{
  assert.equal(normalWaveStats(1).hp,6);
  assert.equal(normalWaveStats(15).hp,242);
  assert.equal(normalWaveStats(15).speed,6.4);
});
