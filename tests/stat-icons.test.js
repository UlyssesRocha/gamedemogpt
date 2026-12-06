import { test } from "node:test";
import assert from "node:assert/strict";
import { STAT_ICONS, statIconSvg, towerStatValues } from "../src/stat-icons.js";
import { mobTraits } from "../src/mob-inspection.js";
import { MOB_STATUS } from "../src/mob-status.js";
test("every stat has an original distinct scalable glyph",()=>{
  const keys=["attack","defense","armor","hp","speed","attackSpeed","range","dps","resistance","purity","corruption","route"];
  for(const id of [...keys,...Object.keys(MOB_STATUS)]){
    assert.ok(STAT_ICONS[id]);assert.match(statIconSvg(id),/viewBox="0 0 24 24"/);
  }
  assert.equal(new Set(Object.values(STAT_ICONS).map(x=>x.art)).size,Object.keys(STAT_ICONS).length);
  assert.equal(statIconSvg("unknown"),"");
});
test("tower metrics show actual stats and nominal direct DPS only",()=>{
  const stats=towerStatValues({damage:12,range:3.1,interval:.72});
  assert.deepEqual(stats.map(s=>s.slice(0,2)),[["attack",12],["range",3.1],["attackSpeed","0.72"],["dps",16.7]]);
  assert.ok(!stats.some(s=>["armor","defense","hp"].includes(s[0])));
});
test("mob traits use registered shared glyphs",()=>{
  for(const category of ["Easy","Standard","Swift","Heavy","Elite","Boss"])
    for(const trait of mobTraits({category,boss:category==="Boss"}))assert.ok(STAT_ICONS[trait.icon]);
});
