import test from 'node:test';
import assert from 'node:assert/strict';
import {bindingMarkerGroups,RECIPES,bindingOptions,findRecipe} from '../src/logic.js';
import {groupBindingOptions} from '../src/binding-selector.js';
import {atlasKeys} from '../src/tower-atlas.js';
const board=(...types)=>({phase:'choose',placements:types.map((type,id)=>({type,id})),towers:[],selectedTowers:[]});
test('every crafted design has a painted tile',()=>{
 for(const r of RECIPES)assert.ok(atlasKeys.includes(r.design),r.id);
});
test('simple upgrades use chevrons, duplicate copies do not stack',()=>{
 const hints=bindingMarkerGroups(board('wax','wax','wax'));
 assert.deepEqual(hints.get(0),{result:'wax-2',upgrade:true,multi:false});
});
test('interchangeable partners yield one result',()=>{
 const hints=bindingMarkerGroups(board('coal','water','sand','sand'));
 assert.deepEqual(hints.get(0),{result:'glass-prism',upgrade:false,multi:false});
});
test('markers follow the sheet and narrow with selection',()=>{
 const g=board('coal','water','wax','sand','wax');
 const hints=bindingMarkerGroups(g);
 for(const t of g.placements){
   const cards=groupBindingOptions(bindingOptions(g,t.id),findRecipe);
   assert.equal(hints.get(t.id).result,cards[0].recipe.id);
   assert.equal(hints.get(t.id).multi,cards.length>1);
 }
 g.placements.splice(3,1);
 g.selectedTowers=[0,2];
 assert.equal(bindingMarkerGroups(g).get(0).result,'steam-geyser');
 assert.equal(bindingMarkerGroups(g).get(0).multi,false);
 g.selectedTowers=[0,2,1];
 assert.equal(bindingMarkerGroups(g).size,3);
 g.phase='combat';
 assert.equal(bindingMarkerGroups(g).size,0);
});
