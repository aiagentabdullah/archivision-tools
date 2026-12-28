import fs from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";
const app=fs.readFileSync("app.js","utf8"),html=fs.readFileSync("index.html","utf8");
const ids=[...app.matchAll(/\$\(["']([^"']+)["']\)/g)].map(m=>m[1]);
const missing=[...new Set(ids)].filter(id=>!html.includes('id="'+id+'"')&&!html.includes("id='"+id+"'"));
assert.deepEqual(missing,[],"All statically referenced DOM ids must exist");
for(const marker of ["function parseBrief(text)","function generate(alternate=false)","function analyzeBrief(text)","function applyNaturalCommand(text)","const itemPresets=","async function render3d()","GLTFLoader","ensurePbrLibrary","function exportOBJ()","document.addEventListener(\"keydown\"","renderToken","function layerFor(i)","function setLayer(name)","pinchState","visibleLayers.has(layerFor(i))","ctx.fillStyle=\"#05080d\"","projectFile","drainLine","waterLine","ceilingLight","toilet","bathtub"]){assert.ok(app.includes(marker),"Missing feature or safety fix: "+marker)}
for(const id of ["brief","generate","generateAlt","designStyle","loadPbr","gltfFile","clearGlb","importProject","projectFile","save","undo","redo","svg","json","obj","propHeight","propRotation","rotateItem","suggestions","voiceLanguage"])assert.ok(html.includes('id="'+id+'"'),"Missing UI control: "+id);
assert.ok(html.includes("data-brief="),"Quick command chips are missing");
assert.ok(app.includes('spaceType:/شقة|منزل|فيلا|apartment|house/i'),"Room type inference should be available");
for(const type of ["wardrobe","bookcase","desk","tv","fridge","stove","toilet","basin","sink","shower","bathtub","floorDrain","washer","waterHeater","ceilingLight","downlight","pendantLight","wallLight","hiddenStrip","switch","socket","drainLine","waterLine"])assert.ok(html.includes('data-tool="'+type+'"'),"Missing catalogue tool: "+type);
assert.ok(app.includes('(["wall","drainLine","waterLine"].includes(item.type)?(values[2]===0&&values[3]===0)'),"JSON import must accept axis-aligned walls and pipe routes with one zero dimension");
assert.ok(app.includes('rotation:((Number(item.rotation)||0)%360+360)%360'),"Imported object rotation must be normalized");
assert.ok(app.includes('height:Math.max(.02,Math.min(3,Number(item.height)||itemPresets[item.type].height))'),"Imported object height must be validated");
assert.ok(app.includes("canvas.addEventListener(\"wheel\""),"Wheel zoom must be supported");
assert.ok(app.includes("function fitPlan()")&&app.includes("canvas.width/2-(ORIGIN+a.w*UNIT/2)*zoom"),"Fit view must center the plan");
assert.ok(app.includes('if($("fitViewport"))$("fitViewport").onclick=fitPlan;'),"Viewport fit control must be wired");
assert.ok(app.includes('if(visibleLayers.has("dimensions")){')&&app.includes("addDimLabel(a.w.toFixed(2)+\" m\""),"Dimension layer must render in 3D too");
assert.ok(app.includes("visibleLayers.delete(name)"),"Layer buttons must toggle visibility off");
assert.ok(app.includes("else if(e.pointerType===\"touch\"||e.button===0)"),"Single-finger blank-canvas panning must be supported");
for(const id of ["schedules","roomSchedule","openingSchedule","serviceSchedule","materialSchedule","refreshSchedules"])assert.ok(html.includes('id="'+id+'"'),"Missing architectural schedule UI: "+id);
assert.ok(app.includes("function renderSchedules()")&&app.includes("wallArea=perimeter*a.h"),"Material quantities must derive from actual project dimensions");
assert.ok(app.includes("function parseRoomRows(text)")&&app.includes("parsedSpaceRows.map"),"Room-by-room dimensions from the brief must populate the room schedule");
assert.ok(app.includes('Math.abs(w-12)<.05&&Math.abs(d-10)<.05&&parsedSpaceRows.length===8'),"The supplied 12x10 eight-space reference plan must use its dedicated architectural layout");
assert.ok(app.includes('type:"roomLabel"')&&app.includes('visibleLayers.has("dimensions")&&i.dimensions'),"Room names belong to the architecture layer and room dimensions to the dimensions layer");
assert.ok(app.includes('if(i.type==="roomLabel")return;')&&app.includes('roomLabel:{size'),"Room labels must survive project import without becoming 3D geometry");
assert.ok(app.includes('switch:"electrical",socket:"electrical"')&&app.includes('i.type==="switch"||i.type==="socket"'),"Electrical switches and outlets must be represented in both views");
const parserMatch=app.match(/function parseRoomRows\\(text\\)\\{[\\s\\S]*?\\n\\}/);
assert.ok(parserMatch,"Room dimension parser must be extractable for a behavior test");
const parseRoomRows=vm.runInNewContext("("+parserMatch[0]+")");
const samplePlan=`غرفة نوم 1
3.67×4.08 (15.0 m²)
غرفة نوم 2
3.85×4.08 (15.7 m²)
غرفة نوم 3
3.67×4.08 (15.0 m²)
ممر
11.50×1.15 (13.2 m²)
صالة ومدخل
4.67×3.97 (18.6 m²)
مطبخ
2.85×3.97 (11.3 m²)
حمام 1
1.85×3.97 (7.4 m²)
حمام 2
1.68×3.97 (6.7 m²)`;
const parsedRooms=parseRoomRows(samplePlan);
assert.equal(parsedRooms.length,8,"The supplied eight-room example must parse all room rows");
assert.equal(parsedRooms[0].name,"غرفة نوم 1");
assert.equal(parsedRooms[0].area,15);
assert.equal(parsedRooms[7].area,6.7);

assert.ok(app.includes("const floorArea=listedArea>0?listedArea:area"),"Floor quantity must use listed room areas when supplied");
assert.ok(app.includes("renderSchedules();"),"Schedules must refresh after plan changes");
console.log("ArchiVision Tools smoke checks passed. DOM references: "+new Set(ids).size);
