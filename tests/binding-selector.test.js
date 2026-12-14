import test from "node:test";
import assert from "node:assert/strict";
import {groupBindingOptions} from "../src/binding-selector.js";
const recipe=(id,stage,ingredients,refinement=false)=>({id,name:id,stage,ingredients,refinement});
const poison=recipe("Poison II",0,["p","p"],true);
const venom=recipe("Venom Tide",1,["p","w","s"]);
const pieces=(...items)=>items.map(([id,type])=>({id,type}));
const option=(recipe,pieces)=>({recipe,pieces});
const a=option(venom,pieces([1,"p"],[2,"w"],[3,"s"]));
const b=option(venom,pieces([1,"p"],[2,"w"],[4,"s"]));
const c=option(poison,pieces([1,"p"],[5,"p"]));
const find=(...types)=>types.length===2?poison:venom;
test("groups by output, retains alternate ingredient IDs, complex first",()=>{
 const groups=groupBindingOptions([c,a,b,a],find);
 assert.deepEqual(groups.map(g=>g.recipe.id),["Venom Tide","Poison II"]);
 assert.deepEqual(groups[0].variants,[a,b]);
 assert.deepEqual(groups[1].variants,[c]);
});
test("rejects non-resolving recipes and respects exact selection size",()=>{
 const invalid=option(recipe("Other",2,["p","w","s"]),a.pieces);
 assert.deepEqual(groupBindingOptions([invalid,a,c],find,2).map(g=>g.recipe.id),["Poison II"]);
 assert.equal(groupBindingOptions([invalid],find).length,0);
});
test("ignores ingredient order duplicates while preserving the original option",()=>{
 const reordered=option(venom,[a.pieces[0],a.pieces[2],a.pieces[1]]);
 assert.deepEqual(groupBindingOptions([a,reordered,b],find)[0].variants,[a,b]);
});
