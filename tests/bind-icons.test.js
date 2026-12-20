import test from 'node:test';
import assert from 'node:assert/strict';
import {bindingMarkerGroups,MATERIALS,RECIPES,bindingOptions,findRecipe} from '../src/logic.js';
import {groupBindingOptions} from '../src/binding-selector.js';
import {portraitTile} from '../src/tower-atlas.js';
const board=(...types)=>({phase:'choose',placements:types.map((type,id)=>({type,id})),towers:[],selectedTowers:[]});
import {existsSync} from 'node:fs';
import {evolutionPortrait} from '../src/evolution-art.js';
test('every grade, recipe and signature uses the painted tile of its family',()=>{
 const families=new Map();
 for(const info of [...Object.values(MATERIALS),...RECIPES]){
  const tile=portraitTile(info);
  assert.ok(tile,info.name);
  assert.ok(existsSync(new URL(tile.url)),tile.url);
  assert.ok(tile.x>=0&&tile.x<tile.columns&&tile.y>=0&&tile.y<tile.rows);
  const key=tile.url+"#"+tile.x+","+tile.y;
  if(families.has(info.design))assert.equal(key,families.get(info.design));
  families.set(info.design,key);
  const overlay=evolutionPortrait(info);
  if(overlay)assert.ok(!overlay.url.includes('undefined'),info.name);
 }
 assert.equal(families.size,83);
 assert.equal(new Set(families.values()).size,families.size);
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
 const g=board('copper','copper','gold','thread');
 const hints=bindingMarkerGroups(g);
 for(const t of g.placements){
   const cards=groupBindingOptions(bindingOptions(g,t.id),findRecipe);
   assert.equal(hints.get(t.id).result,cards[0].recipe.id);
   assert.equal(hints.get(t.id).second,cards[1]?.recipe.id??null);
   assert.equal(hints.get(t.id).more,cards.length>2);
 }
 g.placements.splice(3,1);
 g.selectedTowers=[0,2];
 assert.equal(bindingMarkerGroups(g).get(0).result,'divine-circuit');
 assert.equal(bindingMarkerGroups(g).get(0).second,null);
 g.selectedTowers=[0,2,1];
 assert.equal(bindingMarkerGroups(g).size,3);
 g.phase='combat';
 assert.equal(bindingMarkerGroups(g).size,0);
});


test('two results show two icons and only a third adds the plus',()=>{
 const g=board('copper','copper-2','gold','thread','copper');
 g.selectedTowers=[0,1];
 const pair=bindingMarkerGroups(g).get(0);
 assert.equal(pair.result,'arc-pylon');
 assert.equal(pair.second,'divine-circuit');
 assert.equal(pair.more,false);
 g.selectedTowers=[];
 assert.equal(bindingMarkerGroups(g).get(0).more,true);
});
