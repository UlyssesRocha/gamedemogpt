import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("camera limits keep atlas in focus and retain normal close zoom",()=>{const scene=read("src/scene.js");assert.ok(scene.includes("this.controls.minZoom=.85;this.controls.maxZoom=3.8;"));assert.ok(scene.includes("this.camera.zoom=1;"));});
test("additional desk props remain in the decorative scene",()=>{const desk=read("src/desk-art.js");for(const name of ["books","compass","letter","stamp","vials"])assert.ok(desk.includes("const "+name+"=")||desk.includes(","+name+"="));});
