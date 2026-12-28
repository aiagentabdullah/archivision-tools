import fs from "node:fs";
import assert from "node:assert/strict";
const app=fs.readFileSync("app.js","utf8"),html=fs.readFileSync("index.html","utf8");
const ids=[...app.matchAll(/\$\(["']([^"']+)["']\)/g)].map(m=>m[1]);
const missing=[...new Set(ids)].filter(id=>!html.includes('id="'+id+'"')&&!html.includes("id='"+id+"'"));
assert.deepEqual(missing,[],"All statically referenced DOM ids must exist");
for(const marker of ["function parseBrief(text)","function generate(alternate=false)","async function render3d()","GLTFLoader","ensurePbrLibrary","function exportOBJ()","document.addEventListener(\"keydown\"","renderToken","projectFile"]){assert.ok(app.includes(marker),"Missing feature or safety fix: "+marker)}
for(const id of ["brief","generate","generateAlt","designStyle","loadPbr","gltfFile","clearGlb","importProject","projectFile","save","undo","redo","svg","json","obj"])assert.ok(html.includes('id="'+id+'"'),"Missing UI control: "+id);
assert.ok(html.includes("data-brief="),"Quick command chips are missing");
assert.ok(app.includes('item.type==="wall"?(values[2]===0&&values[3]===0)'),"JSON import must accept axis-aligned walls with one zero dimension");
console.log("ArchiVision Tools smoke checks passed. DOM references: "+new Set(ids).size);
