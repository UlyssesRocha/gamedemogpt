import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("tabletop is part of the rendered world",()=>{const s=read("src/scene.js"),c=read("style.css");assert.ok(s.includes("this.scene.add(this.desk.root)"));assert.ok(s.includes("alpha:false"));assert.ok(!c.includes("atlas-desk.avif"));});
test("tile highlights preserve placement validation and coordinates",()=>{const s=read("src/scene.js"),m=read("src/tile-highlights.js");assert.ok(s.includes("this.tileHighlights.preview(tile,valid)"));assert.ok(m.includes('set("valid",tile&&valid?tile:null)'));assert.ok(m.includes('set("invalid",tile&&!valid?tile:null)'));assert.ok(m.includes("tile.x-8"));assert.ok(m.includes("tile.z-8"));});
