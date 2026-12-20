import test from 'node:test';
import assert from 'node:assert/strict';
import {bindingMarkerGroups,RECIPES,bindingOptions,findRecipe} from '../src/logic.js';
import {groupBindingOptions} from '../src/binding-selector.js';
import {atlasKeys} from '../src/tower-atlas.js';
const board=(...types)=>({phase:'choose',placements:types.map((type,id)=>({type,id})),towers:[],selectedTowers:[]});
import {towerIdentity} from '../src/tower-identity.js';
test('every crafted design has a painted tile or a distinct metal emblem',()=>{
 const icons=new Set();
 for(const r of RECIPES){
  if(!["copper","gold"].includes(r.root))assert.ok(atlasKeys.includes(r.design),r.id);
  else{
   const {svg}=towerIdentity(r.id,r);
   assert.match(svg,/<svg/);
   if(r.stage===1)icons.add(svg);
  }
 }
 assert.equal(icons.size,17);
});
test('simple upgrades use chevrons, duplicate copies do not stack',()=>{
 const hints=bindingMarkerGroups(board('wax','wax','wax'));
 assert.deepEqual(hints.get(0),{result:'wax-2',upgrade:true,second:null,more:false});
});
test('interchangeable partners yield one result',()=>{
 const hints=bindingMarkerGroups(board('coal','water','sand','sand'));
 assert.deepEqual(hints.get(0),{result:'glass-prism',upgrade:false,second:null,more:false});
});
test('markers follow the sheet and narrow with selection',()=>{
 const g=board('coal','water','wax','sand','wax');
 const hints=bindingMarkerGroups(g);
 for(const t of g.placements){
   const cards=groupBindingOptions(bindingOptions(g,t.id),findRecipe);
   assert.equal(hints.get(t.id).result,cards[0].recipe.id);
   assert.equal(hints.get(t.id).second,cards[1]?.recipe.id??null);
   assert.equal(hints.get(t.id).more,cards.length>2);
 }
 g.placements.splice(3,1);
 g.selectedTowers=[0,2];
 assert.equal(bindingMarkerGroups(g).get(0).result,'steam-geyser');
 assert.equal(bindingMarkerGroups(g).get(0).second,null);
 g.selectedTowers=[0,2,1];
 assert.equal(bindingMarkerGroups(g).size,3);
 g.phase='combat';
 assert.equal(bindingMarkerGroups(g).size,0);
});


test('two results show two icons and only a third adds the plus',()=>{
 const g=board('coal','water','wax','sand');
 g.selectedTowers=[0,1];
 const pair=bindingMarkerGroups(g).get(0);
 assert.equal(pair.result,'glass-prism');
 assert.equal(pair.second,'steam-geyser');
 assert.equal(pair.more,false);
 g.selectedTowers=[];
 assert.equal(bindingMarkerGroups(g).get(0).more,true);
});
