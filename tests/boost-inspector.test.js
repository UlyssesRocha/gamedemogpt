import test from "node:test";
import assert from "node:assert/strict";
import { elementInfo,boostsFor,boostedCombatStats } from "../src/logic.js";
import { towerBoostView } from "../src/tower-inspector.js";
const tower=(type,id,x=0,z=0)=>({...elementInfo(type),type,id,x,z});
function read(t,bs,time){const sources=[],boost=boostsFor(t,bs,time,sources);return towerBoostView(t,boost,sources,boostedCombatStats(t,boost));}
test("received boosts use effective damage, range and interval, not additive stacking",()=>{
 const t=tower("paper",1),a=tower("solar-codex",2,16,16),b=tower("solar-codex-ascendant",3),c=tower("steam-geyser",4),d=tower("far-reaching-quill",5);
 const view=read(t,[t,a,b,c,d],5);
 assert.equal(view.count,3);
 assert.equal(view.values.find(v=>v.label==="Damage").value,String(Number((t.damage*(1+b.utility)).toFixed(2))));
 assert.equal(view.values.find(v=>v.label==="Range").value,String(Number((t.range*(1+d.utility)).toFixed(2))));
 assert.equal(view.values.find(v=>v.label==="Interval").value,Number((t.interval/(1+c.utility)).toFixed(2))+"s");
 assert.match(view.text,/overridden/);assert.match(view.text,/Solar Codex/);
});
test("timed overcharge appears and expires, including critical chance",()=>{
 const t=tower("coal",1),a=tower("overcharge-spindle",2),b=tower("fortune-seal",3);
 const on=read(t,[a,b],1),off=read(t,[a,b],4);
 assert.equal(on.count,2);assert.equal(off.count,1);
 assert.match(on.text,/Critical hit/);assert.match(off.text,/inactive/);
 assert.notEqual(on.values[0].value,off.values[0].value);
});
test("support towers do not receive bonuses; area radius reflects real combat reach",()=>{
 const a=tower("solar-codex",1),b=tower("far-reaching-quill",2);
 assert.equal(read(a,[a,b],5).count,0);
 const t=tower("sand",3),view=read(t,[b],5);
 assert.equal(view.values.find(v=>v.label==="Radius").value,String(Number((Math.min(t.range,t.effectRadius)*(1+b.utility)).toFixed(2))));
 assert.equal(read(t,[],5).count,0);
});
