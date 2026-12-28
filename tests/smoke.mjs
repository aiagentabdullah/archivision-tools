import fs from "node:fs";
import assert from "node:assert/strict";
const app=fs.readFileSync("app.js","utf8"),html=fs.readFileSync("index.html","utf8");
const ids=[...app.matchAll(/\$\(["']([^"']+)["']\)/g)].map(m=>m[1]);
const missing=[...new Set(ids)].filter(id=>!html.includes('id="'+id+'"')&&!html.includes("id='"+id+"'"));
assert.deepEqual(missing,[],"All statically referenced DOM ids must exist");
for(const marker of ["function parseBrief(text)","function generate(alternate=false)","function analyzeBrief(text)","function applyNaturalCommand(text)","const itemPresets=","async function render3d()","GLTFLoader","ensurePbrLibrary","function exportOBJ()","document.addEventListener(\"keydown\"","renderToken","function layerFor(i)","function setLayer(name)","pinchState","visibleLayers.has(layerFor(i))","ctx.fillStyle=\"#05080d\"","projectFile","drainLine","waterLine","ceilingLight","toilet","bathtub"]){assert.ok(app.includes(marker),"Missing feature or safety fix: "+marker)}
for(const id of ["brief","generate","generateAlt","designStyle","loadPbr","gltfFile","clearGlb","importProject","projectFile","save","undo","redo","svg","json","obj","propHeight","propRotation","rotateItem","suggestions","voiceLanguage"])assert.ok(html.includes('id="'+id+'"'),"Missing UI control: "+id);
assert.ok(html.includes("data-brief="),"Quick command chips are missing");
assert.ok(app.includes('spaceType:/شقة|منزل|فيلا|apartment|house/i'),"Room type inference should be available");
for(const type of ["wardrobe","bookcase","desk","tv","fridge","stove","toilet","basin","sink","shower","bathtub","floorDrain","washer","waterHeater","ceilingLight","downlight","pendantLight","wallLight","hiddenStrip","drainLine","waterLine"])assert.ok(html.includes('data-tool="'+type+'"'),"Missing catalogue tool: "+type);
assert.ok(app.includes('(["wall","drainLine","waterLine"].includes(item.type)?(values[2]===0&&values[3]===0)'),"JSON import must accept axis-aligned walls and pipe routes with one zero dimension");
assert.ok(app.includes('rotation:((Number(item.rotation)||0)%360+360)%360'),"Imported object rotation must be normalized");
assert.ok(app.includes('height:Math.max(.02,Math.min(3,Number(item.height)||itemPresets[item.type].height))'),"Imported object height must be validated");
assert.ok(app.includes("canvas.addEventListener(\"wheel\""),"Wheel zoom must be supported");
assert.ok(app.includes("function fitPlan()")&&app.includes("canvas.width/2-(ORIGIN+a.w*UNIT/2)*zoom"),"Fit view must center the plan");
assert.ok(app.includes("visibleLayers.delete(name)"),"Layer buttons must toggle visibility off");
assert.ok(app.includes("else if(e.pointerType===\"touch\"||e.button===0)"),"Single-finger blank-canvas panning must be supported");
console.log("ArchiVision Tools smoke checks passed. DOM references: "+new Set(ids).size);
