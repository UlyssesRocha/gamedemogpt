import test from "node:test";
import assert from "node:assert/strict";
import {beginDamageRound,recordRoundDamage,rankedRoundDamage} from "../src/logic.js";
import {applyTowerStatuses,advanceMobStatuses} from "../src/mob-status.js";
const tower=(id,grade=1)=>({id,type:"coal"+grade,name:"Coal",x:id,z:0,grade,abilities:["burn"]});
test("round ledger caps overkill, preserves individual towers and resets only on new combat",()=>{
 const game={wave:1,towers:[tower(1),tower(2)]};beginDamageRound(game);
 recordRoundDamage(game,1,4,100);recordRoundDamage(game,2,10,7);recordRoundDamage(game,1,-3,10);
 assert.deepEqual(rankedRoundDamage(game).map(t=>[t.id,t.damage]),[[2,7],[1,4]]);
 assert.equal(game.roundDamage.total,11);game.wave++;
 assert.equal(game.roundDamage.wave,1);beginDamageRound(game);
 assert.equal(game.roundDamage.total,0);assert.equal(game.roundDamage.wave,2);
});
test("strongest burning tower receives actual damage including fractional final tick",()=>{
 const game={wave:1,towers:[tower(1,2),tower(2)]};beginDamageRound(game);
 const enemy={hp:2,speed:1,statuses:{}};
 applyTowerStatuses(enemy,game.towers[0]);applyTowerStatuses(enemy,game.towers[1]);
 advanceMobStatuses(enemy,1,(id,hp,amount)=>recordRoundDamage(game,id,hp,amount));
 assert.equal(game.roundDamage.rows[1].damage,2);assert.equal(game.roundDamage.rows[2].damage,0);
 assert.equal(game.roundDamage.total,2);
});
test("damage over time ownership clears at expiry",()=>{
 const enemy={hp:100,speed:1,statuses:{}};
 applyTowerStatuses(enemy,tower(1));advanceMobStatuses(enemy,2);
 assert.equal(enemy.dotSource.burn,undefined);
 applyTowerStatuses(enemy,tower(2));assert.equal(enemy.dotSource.burn,2);
});
