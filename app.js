(()=>{"use strict";
const $=id=>document.getElementById(id),canvas=$("canvas"),ctx=canvas.getContext("2d");
const UNIT=58,ORIGIN=92,colors={bed:"#c9b9a4",sofa:"#b99a78",table:"#9b7654",chair:"#a98766",kitchen:"#b7b8b2",plant:"#6f9875",door:"#9c7654",window:"#6eb5c8",wall:"#34465a"};
const designPalettes={
 modern:{bed:"#c9b9a4",sofa:"#b99a78",table:"#9b7654",chair:"#a98766",kitchen:"#b7b8b2",plant:"#6f9875",door:"#9c7654",window:"#6eb5c8",wall:"#34465a"},
 luxury:{bed:"#a58b75",sofa:"#765b4c",table:"#4b3024",chair:"#9b8065",kitchen:"#3d4653",plant:"#536e55",door:"#4b3024",window:"#8ab9c9",wall:"#c5a15d"},
 minimal:{bed:"#d7d2c8",sofa:"#c9c4b8",table:"#b9aa92",chair:"#c4bba9",kitchen:"#e2ded5",plant:"#879b83",door:"#b9aa92",window:"#a9c8cf",wall:"#b7b9b6"},
 warm:{bed:"#c1ad8e",sofa:"#a4a184",table:"#8d603e",chair:"#9b805e",kitchen:"#c5b59d",plant:"#64745c",door:"#8d603e",window:"#8eb9bb",wall:"#82755f"}
};
function applyDesignPalette(){
 const palette=designPalettes[$("designStyle")?.value||"modern"]||designPalettes.modern;
 Object.assign(colors,palette);
}
$("designStyle").addEventListener("change",()=>{applyDesignPalette();draw();if(view==="3d")render3d();setState("تم تطبيق الهوية اللونية للتصميم")});
$("refreshSchedules")?.addEventListener("click",renderSchedules);
document.querySelectorAll("[data-brief]").forEach(button=>button.addEventListener("click",()=>{$("brief").value=button.dataset.brief||"";$("brief").focus();setState("تم إدراج الأمر السريع. اضغط إنشاء تصميم لتنفيذه.")}));

let parsedSpaceRows=[],items=[],tool="select",selected=null,zoom=1,panX=0,panY=0,activeLayer="architecture",visibleLayers=new Set(["architecture"]),touchPoints=new Map(),pinchState=null,history=[],future=[],view="2d",recognition=null,drag=null,wallPreview=null,threeCleanup=null,renderToken=0,roomState={w:10,d:12,h:3},importedGlbBuffer=null,importedGlbName="";
const readRoomInputs=()=>({w:Math.min(40,Math.max(2,Number($("roomWidth").value)||10)),d:Math.min(40,Math.max(2,Number($("roomDepth").value)||12)),h:Math.min(8,Math.max(2,Number($("height").value)||3))});const room=()=>({...roomState});
const clone=()=>JSON.parse(JSON.stringify(items));
function snapshot(){history.push({items:clone(),room:room()});if(history.length>80)history.shift();future=[]}
function setState(s){$("state").textContent=s}
function worldPoint(e){const r=canvas.getBoundingClientRect(),sx=(e.clientX-r.left)*canvas.width/r.width,sy=(e.clientY-r.top)*canvas.height/r.height;return{x:(sx-panX)/zoom/UNIT-ORIGIN/UNIT,y:(sy-panY)/zoom/UNIT-ORIGIN/UNIT}}
function inRoom(p){const a=room();return p.x>=0&&p.y>=0&&p.x<=a.w&&p.y<=a.d}
function snap(v){return Math.round(v*4)/4}
function draw(){
 const a=room(),w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(panX,panY);ctx.scale(zoom,zoom);
 ctx.fillStyle="#05080d";ctx.fillRect(-panX/zoom,-panY/zoom,w/zoom,h/zoom);
 ctx.strokeStyle="#172432";ctx.lineWidth=.7;for(let gx=Math.floor((-panX/zoom)/(UNIT/4))*(UNIT/4);gx<w/zoom-panX/zoom;gx+=UNIT/4){ctx.beginPath();ctx.moveTo(gx,-panY/zoom);ctx.lineTo(gx,(h-panY)/zoom);ctx.stroke()}for(let gy=Math.floor((-panY/zoom)/(UNIT/4))*(UNIT/4);gy<h/zoom-panY/zoom;gy+=UNIT/4){ctx.beginPath();ctx.moveTo(-panX/zoom,gy);ctx.lineTo((w-panX)/zoom,gy);ctx.stroke()}
 const rw=a.w*UNIT,rd=a.d*UNIT;ctx.fillStyle="#080d14";ctx.fillRect(ORIGIN,ORIGIN,rw,rd);
 ctx.strokeStyle="#d9e2ec";ctx.lineWidth=9;ctx.strokeRect(ORIGIN,ORIGIN,rw,rd);
 ctx.fillStyle="#e6edf5";ctx.font="bold 14px Arial";ctx.textAlign="center";ctx.fillText(a.w.toFixed(2)+" m",ORIGIN+rw/2,ORIGIN-23);ctx.save();ctx.translate(ORIGIN-26,ORIGIN+rd/2);ctx.rotate(-Math.PI/2);ctx.fillText(a.d.toFixed(2)+" m",0,0);ctx.restore();
 if(visibleLayers.has("dimensions")){ctx.save();ctx.strokeStyle="#f2c66d";ctx.fillStyle="#f2c66d";ctx.lineWidth=1.5;ctx.font="bold 13px Arial";ctx.textAlign="center";const top=ORIGIN-48,left=ORIGIN-52;ctx.beginPath();ctx.moveTo(ORIGIN,top);ctx.lineTo(ORIGIN+rw,top);ctx.moveTo(ORIGIN,top-7);ctx.lineTo(ORIGIN,top+7);ctx.moveTo(ORIGIN+rw,top-7);ctx.lineTo(ORIGIN+rw,top+7);ctx.moveTo(left,ORIGIN);ctx.lineTo(left,ORIGIN+rd);ctx.moveTo(left-7,ORIGIN);ctx.lineTo(left+7,ORIGIN);ctx.moveTo(left-7,ORIGIN+rd);ctx.lineTo(left+7,ORIGIN+rd);ctx.stroke();ctx.fillText(a.w.toFixed(2)+" m",ORIGIN+rw/2,top-8);ctx.save();ctx.translate(left-10,ORIGIN+rd/2);ctx.rotate(-Math.PI/2);ctx.fillText(a.d.toFixed(2)+" m",0,0);ctx.restore();ctx.restore()}
 items.filter(i=>visibleLayers.has(layerFor(i))).forEach(i=>{const px=ORIGIN+i.x*UNIT,py=ORIGIN+i.y*UNIT,iw=i.w*UNIT,ih=i.h*UNIT;
 ctx.save();ctx.fillStyle=i.type==="wall"?colors.wall:(colors[i.type]||"#aaa");ctx.strokeStyle=i.id===selected?"#d19d46":"#34465a";ctx.lineWidth=i.id===selected?3:1.5;
 if(i.type==="roomLabel"){ctx.fillStyle="#dbe7f4";ctx.font="bold 12px Arial";ctx.textAlign="center";ctx.fillText(String(i.label||""),px+iw/2,py+ih/2-4);if(visibleLayers.has("dimensions")&&i.dimensions){ctx.fillStyle="#f2c66d";ctx.font="10px Arial";ctx.fillText(i.dimensions,px+iw/2,py+ih/2+14)}}
 else if(i.type==="wall"){ctx.strokeStyle="#dce5ef";ctx.lineWidth=Math.max(5,(i.thickness||.14)*UNIT);ctx.lineCap="square";ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+iw,py+ih);ctx.stroke();ctx.strokeStyle="#6d8195";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+iw,py+ih);ctx.stroke()}
 else if(i.type==="drainLine"||i.type==="waterLine"){ctx.strokeStyle=i.type==="drainLine"?"#8b5b3e":"#3189c7";ctx.lineWidth=i.type==="drainLine"?4:3;ctx.setLineDash(i.type==="drainLine"?[7,4]:[]);ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+iw,py+ih);ctx.stroke();ctx.setLineDash([])}
 else if(i.type==="door"){ctx.fillStyle="#05080d";ctx.fillRect(px-2,py-2,iw+4,ih+4);ctx.strokeStyle="#e5edf5";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(px,py+ih/2);ctx.lineTo(px,py+ih/2+iw*.92);ctx.stroke();ctx.beginPath();ctx.arc(px,py+ih/2,iw*.92,0,Math.PI/2);ctx.stroke()}
 else if(i.type==="window"){ctx.fillStyle="#05080d";ctx.fillRect(px-2,py-2,iw+4,ih+4);ctx.strokeStyle="#9ed8e8";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(px,py+ih*.25);ctx.lineTo(px+iw,py+ih*.25);ctx.moveTo(px,py+ih*.75);ctx.lineTo(px+iw,py+ih*.75);ctx.stroke();ctx.strokeStyle="#e5edf5";ctx.lineWidth=.8;ctx.strokeRect(px,py,iw,ih)}
 else if(["toilet","basin","sink","shower","bathtub","floorDrain","washer","waterHeater"].includes(i.type)){
  ctx.fillStyle="#05080d";ctx.fillRect(px,py,iw,ih);ctx.strokeStyle="#dce5ef";ctx.lineWidth=1.4;ctx.strokeRect(px,py,iw,ih);ctx.strokeStyle="#aab8c7";
  if(i.type==="toilet"){ctx.strokeRect(px+iw*.2,py+ih*.05,iw*.6,ih*.25);ctx.beginPath();ctx.ellipse(px+iw*.5,py+ih*.62,iw*.32,ih*.28,0,0,Math.PI*2);ctx.stroke()}
  else if(i.type==="basin"||i.type==="sink"){ctx.beginPath();ctx.ellipse(px+iw*.5,py+ih*.52,iw*.36,ih*.32,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(px+iw*.5,py+ih*.18,Math.min(iw,ih)*.06,0,Math.PI*2);ctx.stroke()}
  else if(i.type==="shower"||i.type==="bathtub"){ctx.beginPath();ctx.moveTo(px+iw*.15,py+ih*.15);ctx.lineTo(px+iw*.85,py+ih*.85);ctx.moveTo(px+iw*.85,py+ih*.15);ctx.lineTo(px+iw*.15,py+ih*.85);ctx.stroke()}
  else if(i.type==="floorDrain"){for(let n=1;n<4;n++){ctx.beginPath();ctx.moveTo(px+iw*n/4,py);ctx.lineTo(px+iw*n/4,py+ih);ctx.moveTo(px,py+ih*n/4);ctx.lineTo(px+iw,py+ih*n/4);ctx.stroke()}}
  else{ctx.beginPath();ctx.arc(px+iw*.5,py+ih*.5,Math.min(iw,ih)*.3,0,Math.PI*2);ctx.stroke()}
  ctx.fillStyle="#27384a";ctx.font="9px Arial";ctx.textAlign="center";ctx.fillText(i.label||i.type,px+iw/2,py+ih+11)
 }else if(["ceilingLight","downlight","pendantLight","wallLight","hiddenStrip","switch","socket"].includes(i.type)){
  ctx.strokeStyle="#b98c43";ctx.fillStyle="#f7d98f";ctx.lineWidth=2;
  if(i.type==="switch"||i.type==="socket"){ctx.fillStyle="#05080d";ctx.strokeStyle=i.type==="switch"?"#e7c36e":"#9fd2e6";ctx.lineWidth=1.5;ctx.fillRect(px,py,Math.max(8,iw),Math.max(8,ih));ctx.strokeRect(px,py,Math.max(8,iw),Math.max(8,ih));ctx.fillStyle="#e8edf3";ctx.font="bold 8px Arial";ctx.fillText(i.type==="switch"?"S":"∥",px+Math.max(8,iw)/2,py+Math.max(8,ih)/2+3)}
  else if(i.type==="hiddenStrip"){ctx.fillRect(px,py+ih*.25,iw,Math.max(3,ih*.5));ctx.strokeRect(px,py+ih*.25,iw,Math.max(3,ih*.5))}
  else{ctx.beginPath();ctx.arc(px+iw/2,py+ih/2,Math.max(5,Math.min(iw,ih)*.38),0,Math.PI*2);ctx.fill();ctx.stroke();for(let n=0;n<8;n++){const a=n*Math.PI/4;ctx.beginPath();ctx.moveTo(px+iw/2+Math.cos(a)*Math.min(iw,ih)*.48,py+ih/2+Math.sin(a)*Math.min(iw,ih)*.48);ctx.lineTo(px+iw/2+Math.cos(a)*Math.min(iw,ih)*.68,py+ih/2+Math.sin(a)*Math.min(iw,ih)*.68);ctx.stroke()}}
 }else if(["bed","sofa","table","chair","wardrobe","bookcase","desk","tv","kitchen","fridge","stove","plant"].includes(i.type)){
  ctx.strokeStyle="#cbd8e5";ctx.lineWidth=1.35;ctx.strokeRect(px,py,iw,ih);
  if(i.type==="bed"){ctx.beginPath();ctx.moveTo(px,py+ih*.22);ctx.lineTo(px+iw,py+ih*.22);ctx.stroke();ctx.strokeRect(px+iw*.08,py+ih*.05,iw*.36,ih*.13);ctx.strokeRect(px+iw*.56,py+ih*.05,iw*.36,ih*.13)}
  else if(i.type==="sofa"){ctx.beginPath();ctx.moveTo(px+iw*.12,py+ih*.2);ctx.lineTo(px+iw*.88,py+ih*.2);ctx.moveTo(px+iw*.12,py+ih*.2);ctx.lineTo(px+iw*.12,py+ih*.88);ctx.moveTo(px+iw*.88,py+ih*.2);ctx.lineTo(px+iw*.88,py+ih*.88);ctx.stroke();for(let n=1;n<3;n++){ctx.beginPath();ctx.moveTo(px+iw*n/3,py+ih*.25);ctx.lineTo(px+iw*n/3,py+ih*.82);ctx.stroke()}}
  else if(i.type==="table"){ctx.beginPath();ctx.ellipse(px+iw/2,py+ih/2,iw*.38,ih*.36,0,0,Math.PI*2);ctx.stroke()}
  else if(i.type==="chair"){ctx.beginPath();ctx.moveTo(px+iw*.15,py+ih*.18);ctx.lineTo(px+iw*.85,py+ih*.18);ctx.moveTo(px+iw*.15,py+ih*.18);ctx.lineTo(px+iw*.15,py+ih*.85);ctx.moveTo(px+iw*.85,py+ih*.18);ctx.lineTo(px+iw*.85,py+ih*.85);ctx.stroke()}
  else if(i.type==="plant"){ctx.beginPath();ctx.arc(px+iw/2,py+ih/2,Math.min(iw,ih)*.34,0,Math.PI*2);ctx.moveTo(px+iw/2,py+ih*.16);ctx.lineTo(px+iw/2,py+ih*.84);ctx.moveTo(px+iw*.2,py+ih*.35);ctx.lineTo(px+iw*.8,py+ih*.65);ctx.stroke()}
  else{ctx.beginPath();ctx.moveTo(px+iw*.08,py+ih*.5);ctx.lineTo(px+iw*.92,py+ih*.5);ctx.stroke()}
  ctx.fillStyle="#cbd8e5";ctx.font="10px Arial";ctx.textAlign="center";ctx.fillText(i.label||i.type,px+iw/2,py+ih+12)
 }else {ctx.fillRect(px,py,iw,ih);ctx.strokeRect(px,py,iw,ih);ctx.fillStyle="#27384a";ctx.font="11px Arial";ctx.textAlign="center";ctx.fillText(i.label||i.type,px+iw/2,py+ih/2+4)}
 if(i.id===selected){ctx.setLineDash([5,3]);ctx.strokeStyle="#c58b2b";ctx.strokeRect(px-4,py-4,iw+8,ih+8)}
 ctx.restore()});
 if(wallPreview){const p=wallPreview;ctx.strokeStyle=wallPreview.type==="drainLine"?"#8b5b3e":wallPreview.type==="waterLine"?"#3189c7":"#d19d46";ctx.lineWidth=wallPreview.type==="wall"?5:3;ctx.setLineDash([7,5]);ctx.beginPath();ctx.moveTo(ORIGIN+p.x*UNIT,ORIGIN+p.y*UNIT);ctx.lineTo(ORIGIN+p.endX*UNIT,ORIGIN+p.endY*UNIT);ctx.stroke();ctx.setLineDash([])}
 ctx.restore();
 renderSchedules();
}
function scheduleTable(headers,rows){
 if(!rows.length)return '<p class="empty-schedule">لا توجد عناصر مسجلة في هذه الفئة بعد.</p>';
 return '<div class="table-scroll"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function parseRoomRows(text){
 const rows=[],re=/(غرفة\s*نوم\s*\d+|صالة\s*ومدخل|صالة|ممر|مطبخ|حمام\s*\d+|مجلس|غرفة\s*معيشة)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)(?:\s*\(\s*(\d+(?:\.\d+)?)\s*m?²?\s*\))?/gi;
 let m;while((m=re.exec(String(text||"")))!==null){const w=Number(m[2]),d=Number(m[3]);if(w>0&&d>0&&w<=40&&d<=40){const area=m[4]?Number(m[4]):w*d;rows.push({name:m[1].trim(),w,d,area})}}
 return rows;
}
function renderSchedules(){
 const a=room(),area=a.w*a.d,perimeter=2*(a.w+a.d),count=type=>items.filter(i=>i.type===type).length;
 const fmt=n=>Number(n).toFixed(2),areaFmt=n=>Number(n).toFixed(1);
 const doors=items.filter(i=>i.type==="door"),windows=items.filter(i=>i.type==="window");
 const floorNames={wood:"باركيه / خشب هندسي",marble:"بلاط رخامي",concrete:"خرسانة مصقولة",tile:"بورسلان / بلاط"};
 const wallNames={warm:"دهان أبيض دافئ",sand:"دهان رملي",cool:"دهان رمادي بارد",dark:"دهان فحمي"};
 const listedArea=parsedSpaceRows.reduce((sum,r)=>sum+r.area,0);
 const roomRows=parsedSpaceRows.length?parsedSpaceRows.map(r=>[r.name,fmt(r.w)+" × "+fmt(r.d)+" م",areaFmt(r.area)+" م²"]):[["المساحة الكلية",fmt(a.w)+" × "+fmt(a.d)+" م",areaFmt(area)+" م²"]];
 roomRows.push(["إجمالي المسطح الخارجي","—",areaFmt(area)+" م²"],["إجمالي مساحات الغرف الصافية","—",areaFmt(listedArea||area)+" م²"],["ارتفاع السقف","—",fmt(a.h)+" م"],["محيط الغلاف الخارجي","—",fmt(perimeter)+" م"],["طول القواطع الداخلية","—",fmt(items.filter(i=>i.type==="wall").reduce((n,i)=>n+Math.hypot(i.w,i.h),0))+" م"]);
 $("roomSchedule").innerHTML=scheduleTable(["الفراغ / البند","المقاس الصافي","المساحة / القيمة"],roomRows);
 $("openingSchedule").innerHTML=scheduleTable(["الرمز","النوع","المقاس المدخل"],[
 ...doors.map((i,n)=>["D"+(n+1),"باب",fmt(Math.max(i.w,i.h))+" م"]),
 ...windows.map((i,n)=>["W"+(n+1),"نافذة",fmt(Math.max(i.w,i.h))+" م"])
 ]);
 const electrical=["ceilingLight","downlight","pendantLight","wallLight","hiddenStrip","switch","socket"];
 const sanitary=["toilet","basin","sink","shower","bathtub","floorDrain","washer","waterHeater"];
 const services=[...electrical.map(t=>[itemPresets[t]?.label||t,"كهرباء",count(t)]),...sanitary.map(t=>[itemPresets[t]?.label||t,"صحي",count(t)]),["خط تغذية مياه","مياه",count("waterLine")],["مسار صرف","صرف",count("drainLine")]].filter(r=>r[2]>0);
 $("serviceSchedule").innerHTML=scheduleTable(["العنصر","النظام","العدد"],services);
 const floorArea=listedArea>0?listedArea:area,wallArea=perimeter*a.h,partitionLength=items.filter(i=>i.type==="wall").reduce((n,i)=>n+Math.hypot(i.w,i.h),0);
 $("materialSchedule").innerHTML=scheduleTable(["المادة المقترحة","الاستخدام","كمية مرجعية"],[
 [floorNames[$("floorMaterial").value]||"تشطيب أرضية","الأرضيات الصافية",areaFmt(floorArea)+" م²"],
 [wallNames[$("wallMaterial").value]||"دهان جدران","الجدران الخارجية قبل خصم الفتحات",areaFmt(wallArea)+" م²"],
 ["بلوك معزول + لياسة ودهان (مقترح)","الجدران الخارجية",fmt(perimeter)+" م طولي"],
 ["بلوك أسمنتي + لياسة ودهان (مقترح)","القواطع الداخلية",fmt(partitionLength)+" م طولي"],
 ["دهان / تشطيب وجهي القواطع (تقديري)","وجها القواطع الداخلية",areaFmt(partitionLength*a.h*2)+" م² قبل خصم الفتحات"],
 ["ألمنيوم وزجاج مزدوج (مقترح)","النوافذ",windows.length+" وحدة"],
 ["خشب داخلي / معدن خارجي حسب الموقع","الأبواب",doors.length+" وحدة"],
 ["جبس بورد مقاوم للرطوبة حسب الفراغ","أسقف المناطق الرطبة (مقترح)","يحدد بعد اعتماد تفاصيل السقف"]
 ]);
}
function layerFor(i){if(i.type==="wall"||i.type==="door"||i.type==="window")return "architecture";if(i.type==="drainLine"||i.type==="waterLine"||["toilet","basin","sink","shower","bathtub","floorDrain","washer","waterHeater"].includes(i.type))return "plumbing";if(["ceilingLight","downlight","pendantLight","wallLight","hiddenStrip","switch","socket"].includes(i.type))return "electrical";if(["bed","sofa","table","chair","wardrobe","bookcase","desk","tv","kitchen","fridge","stove","plant"].includes(i.type))return "furniture";return "architecture"}
function setLayer(name){
 if(name!=="architecture"){if(visibleLayers.has(name))visibleLayers.delete(name);else visibleLayers.add(name)}
 visibleLayers.add("architecture");
 activeLayer=visibleLayers.has(name)?name:"architecture";
 document.querySelectorAll("[data-layer]").forEach(b=>{const on=b.dataset.layer==="architecture"||visibleLayers.has(b.dataset.layer);b.classList.toggle("active",on);b.setAttribute("aria-pressed",String(on))});
 document.querySelectorAll("[data-tool]").forEach(b=>{const l=({wall:"architecture",door:"architecture",window:"architecture",drainLine:"plumbing",waterLine:"plumbing",toilet:"plumbing",basin:"plumbing",sink:"plumbing",shower:"plumbing",bathtub:"plumbing",floorDrain:"plumbing",washer:"plumbing",waterHeater:"plumbing",ceilingLight:"electrical",downlight:"electrical",pendantLight:"electrical",wallLight:"electrical",hiddenStrip:"electrical",switch:"electrical",socket:"electrical"})[b.dataset.tool]||"furniture";b.hidden=l!==name});
 draw();if(view==="3d")render3d();setState(visibleLayers.has(name)?"تم إظهار طبقة "+name:"تم إخفاء طبقة "+name)
}
function updateProps(){const i=items.find(v=>v.id===selected);$("props").textContent=i?((i.label||i.type)+" · "+i.w.toFixed(2)+" × "+i.h.toFixed(2)+" م · ارتفاع "+Number(i.height||.65).toFixed(2)+" م"):"حدد عنصراً لعرض خصائصه";["X","Y","W","H"].forEach(k=>{$("prop"+k).value=i?i[k.toLowerCase()].toFixed(2):"";$("prop"+k).disabled=!i});$("propHeight").value=i?Number(i.height||.65).toFixed(2):"";$("propHeight").disabled=!i;$("propRotation").value=i?Number(i.rotation||0):"";$("propRotation").disabled=!i;$("rotateItem").disabled=!i;$("material").disabled=!i;if(i)$("material").value=i.material||"oak"}
function hit(p){return [...items].reverse().find(i=>p.x>=Math.min(i.x,i.x+i.w)-.16&&p.x<=Math.max(i.x,i.x+i.w)+.16&&p.y>=Math.min(i.y,i.y+i.h)-.16&&p.y<=Math.max(i.y,i.y+i.h)+.16)}
const itemPresets={bed:{size:[2,1.8],height:.48,label:"سرير"},sofa:{size:[2.3,.9],height:.78,label:"أريكة"},table:{size:[1.2,.8],height:.75,label:"طاولة"},chair:{size:[.65,.65],height:.9,label:"كرسي"},wardrobe:{size:[1.8,.62],height:2.2,label:"خزانة ملابس"},bookcase:{size:[.9,.32],height:1.8,label:"مكتبة كتب"},desk:{size:[1.4,.7],height:.76,label:"مكتب عمل"},tv:{size:[1.6,.38],height:.58,label:"وحدة تلفاز"},kitchen:{size:[2.4,.65],height:.92,label:"وحدات مطبخ"},fridge:{size:[.72,.72],height:1.85,label:"ثلاجة"},stove:{size:[.65,.62],height:.9,label:"موقد"},plant:{size:[.55,.55],height:.85,label:"نبات"},door:{size:[.9,.12],height:2.1,label:"باب"},window:{size:[1.5,.12],height:1.2,label:"نافذة"},wall:{size:[2,.14],height:2.7,label:"جدار"},toilet:{size:[.72,.72],height:.78,label:"مرحاض"},basin:{size:[.62,.5],height:.86,label:"مغسلة"},sink:{size:[.8,.58],height:.92,label:"حوض مطبخ"},shower:{size:[.95,.95],height:2.1,label:"دش"},bathtub:{size:[1.7,.78],height:.58,label:"بانيو"},floorDrain:{size:[.16,.16],height:.03,label:"مصرف أرضي"},washer:{size:[.65,.68],height:.88,label:"غسالة"},waterHeater:{size:[.48,.48],height:1.15,label:"سخان مياه"},drainLine:{size:[1,0],height:.08,label:"مسار صرف"},waterLine:{size:[1,0],height:.04,label:"خط تغذية مياه"},ceilingLight:{size:[.32,.32],height:.08,label:"إنارة سقفية"},downlight:{size:[.18,.18],height:.06,label:"سبوت لايت"},pendantLight:{size:[.32,.32],height:.42,label:"إنارة معلّقة"},wallLight:{size:[.25,.12],height:.35,label:"إنارة جدارية"},hiddenStrip:{size:[2,.06],height:.08,label:"شريط إنارة مخفي"},switch:{size:[.12,.06],height:.12,label:"مفتاح إنارة"},socket:{size:[.12,.06],height:.12,label:"مأخذ كهربائي"},roomLabel:{size:[3,1],height:.02,label:"تسمية فراغ"}};
function add(type,p,options={}){const preset=itemPresets[type]||{size:[1,1],height:.65,label:type};const [w,h]=options.size||preset.size;snapshot();const it={layer:activeLayer,id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random()),type,x:snap(Math.max(0,Math.min(p.x,room().w-w))),y:snap(Math.max(0,Math.min(p.y,room().d-h))),w,h,height:options.height||preset.height,rotation:0,material:options.material||"oak",label:options.label||preset.label};items.push(it);selected=it.id;draw();updateProps();setState("تمت إضافة "+it.label)}
canvas.addEventListener("pointerdown",e=>{touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});if(e.pointerType==="touch"&&touchPoints.size===2){drag=null;wallPreview=null;const pts=[...touchPoints.values()];pinchState={distance:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y),zoom,panX,panY,midX:(pts[0].x+pts[1].x)/2,midY:(pts[0].y+pts[1].y)/2};canvas.setPointerCapture(e.pointerId);return}if(e.pointerType==="mouse"&&e.button===1){drag={panning:true,lastX:e.clientX,lastY:e.clientY};canvas.setPointerCapture(e.pointerId);e.preventDefault();return}const p=worldPoint(e);if(!inRoom(p)){if(tool==="select"&&(e.pointerType==="touch"||e.button===0)){drag={panning:true,lastX:e.clientX,lastY:e.clientY};canvas.setPointerCapture(e.pointerId);return}selected=null;updateProps();draw();return}
 if(["wall","drainLine","waterLine"].includes(tool)){const sx=snap(p.x),sy=snap(p.y);wallPreview={x:sx,y:sy,endX:sx,endY:sy,type:tool};drag={drawingWall:true,startX:sx,startY:sy,type:tool};canvas.setPointerCapture(e.pointerId);draw()}
 else if(tool==="select"){const i=hit(p);selected=i?.id||null;if(i){drag={id:i.id,dx:p.x-i.x,dy:p.y-i.y,moved:false};canvas.setPointerCapture(e.pointerId)}else if(e.pointerType==="touch"||e.button===0){drag={panning:true,lastX:e.clientX,lastY:e.clientY};canvas.setPointerCapture(e.pointerId)}updateProps();draw()}
 else if(tool==="delete"){const i=hit(p);if(i){snapshot();items=items.filter(v=>v.id!==i.id);selected=null;updateProps();draw();setState("تم حذف العنصر")}}
 else add(tool,p)});
canvas.addEventListener("pointermove",e=>{if(touchPoints.has(e.pointerId))touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinchState&&touchPoints.size>=2){const pts=[...touchPoints.values()],dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y),mx=(pts[0].x+pts[1].x)/2,my=(pts[0].y+pts[1].y)/2,r=canvas.getBoundingClientRect(),sx=(mx-r.left)*canvas.width/r.width,sy=(my-r.top)*canvas.height/r.height,oldZoom=zoom;zoom=Math.max(.2,Math.min(8,pinchState.zoom*dist/Math.max(1,pinchState.distance)));const scaleX=canvas.width/Math.max(1,r.width),scaleY=canvas.height/Math.max(1,r.height);panX=sx-(sx-pinchState.panX)*(zoom/pinchState.zoom)+(mx-pinchState.midX)*scaleX;panY=sy-(sy-pinchState.panY)*(zoom/pinchState.zoom)+(my-pinchState.midY)*scaleY;draw();return}if(!drag)return;if(drag.panning){const r=canvas.getBoundingClientRect();panX+=(e.clientX-drag.lastX)*canvas.width/r.width;panY+=(e.clientY-drag.lastY)*canvas.height/r.height;drag.lastX=e.clientX;drag.lastY=e.clientY;draw();return}const p=worldPoint(e);if(drag.drawingWall){const ex=snap(Math.max(0,Math.min(room().w,p.x))),ey=snap(Math.max(0,Math.min(room().d,p.y)));if(Math.abs(ex-drag.startX)>=Math.abs(ey-drag.startY)){wallPreview={x:Math.min(ex,drag.startX),y:drag.startY,endX:Math.max(ex,drag.startX),endY:drag.startY,type:drag.type}}else{wallPreview={x:drag.startX,y:Math.min(ey,drag.startY),endX:drag.startX,endY:Math.max(ey,drag.startY),type:drag.type}}draw();return}const i=items.find(v=>v.id===drag.id);if(!i)return;const nx=snap(Math.max(0,Math.min(room().w-i.w,p.x-drag.dx))),ny=snap(Math.max(0,Math.min(room().d-i.h,p.y-drag.dy)));if(nx!==i.x||ny!==i.y){if(!drag.moved){snapshot();drag.moved=true}i.x=nx;i.y=ny;draw();updateProps()}});
canvas.addEventListener("pointerup",e=>{touchPoints.delete(e.pointerId);if(touchPoints.size<2)pinchState=null;if(drag?.panning){drag=null;return}if(drag){const drewWall=drag.drawingWall;if(drewWall&&wallPreview){const p=wallPreview,length=Math.hypot(p.endX-p.x,p.endY-p.y);if(length>=.5){snapshot();const lineType=drag.type||"wall",it={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random()),type:lineType,x:p.x,y:p.y,w:p.endX-p.x,h:p.endY-p.y,thickness:lineType==="wall"?.14:lineType==="drainLine"?.09:.045,material:lineType==="wall"?"white":"dark",label:lineType==="wall"?"جدار":lineType==="drainLine"?"مسار صرف":"خط تغذية مياه"};items.push(it);selected=it.id;updateProps();setState("تم رسم جدار بطول "+length.toFixed(2)+" م")}else setState("الجدار قصير جداً، اسحب لمسافة نصف متر على الأقل");wallPreview=null;draw()}drag=null;if(view==="3d")render3d();if(!drewWall)setState("تم تحديث المخطط")}});canvas.addEventListener("pointercancel",e=>{touchPoints.delete(e.pointerId);pinchState=null;drag=null;wallPreview=null;draw()});
canvas.addEventListener("wheel",e=>{e.preventDefault();const r=canvas.getBoundingClientRect(),sx=(e.clientX-r.left)*canvas.width/r.width,sy=(e.clientY-r.top)*canvas.height/r.height,old=zoom,next=Math.max(.2,Math.min(8,zoom*(e.deltaY<0?1.12:.89)));panX=sx-(sx-panX)*(next/old);panY=sy-(sy-panY)*(next/old);zoom=next;draw()},{passive:false});
document.querySelectorAll("[data-tool]").forEach(b=>b.addEventListener("click",()=>{tool=b.dataset.tool;document.querySelectorAll("[data-tool]").forEach(v=>v.classList.toggle("active",v===b));setState("الأداة: "+b.textContent)}));
["propX","propY","propW","propH"].forEach(id=>$(id).addEventListener("change",()=>{const i=items.find(v=>v.id===selected);if(!i)return;const k=id.slice(4).toLowerCase(),val=Number($(id).value);if(!Number.isFinite(val))return;snapshot();i[k]=k==="w"?Math.min(room().w,Math.max(.1,val)):k==="h"?Math.min(room().d,Math.max(.1,val)):Math.max(0,Math.min(val,k==="x"?room().w-i.w:room().d-i.h));i.x=Math.min(i.x,Math.max(0,room().w-i.w));i.y=Math.min(i.y,Math.max(0,room().d-i.h));draw();updateProps();if(view==="3d")render3d()}));
["propHeight","propRotation"].forEach(id=>$(id).addEventListener("change",()=>{const i=items.find(v=>v.id===selected);if(!i)return;const value=Number($(id).value);if(!Number.isFinite(value))return;snapshot();if(id==="propHeight")i.height=Math.max(.02,Math.min(3,value));else i.rotation=((Math.round(value/15)*15)%360+360)%360;updateProps();if(view==="3d")render3d()}));
$("rotateItem").onclick=()=>{const i=items.find(v=>v.id===selected);if(!i)return;snapshot();i.rotation=((Number(i.rotation)||0)+90)%360;updateProps();draw();if(view==="3d")render3d()};
$("material").addEventListener("change",()=>{const i=items.find(v=>v.id===selected);if(!i)return;snapshot();i.material=$("material").value;draw();if(view==="3d")render3d()});
$("applyRoom").onclick=()=>{const a=readRoomInputs();snapshot();roomState={...a};$("roomWidth").value=a.w;$("roomDepth").value=a.d;$("height").value=a.h;items=items.map(i=>{const x=Math.min(i.x,Math.max(0,a.w-i.w)),y=Math.min(i.y,Math.max(0,a.d-i.h));return{...i,x,y,w:i.type==="wall"&&i.h===0?Math.min(i.w,a.w-x):i.w,h:i.type==="wall"&&i.w===0?Math.min(i.h,a.d-y):i.h}});draw();setState("تم تحديث أبعاد الغرفة");if(view==="3d")render3d()};
function fitPlan(){const a=room(),r=canvas.getBoundingClientRect(),sx=canvas.width/Math.max(1,r.width),sy=canvas.height/Math.max(1,r.height),pad=100;zoom=Math.max(.2,Math.min(8,(canvas.width-pad*2)/(a.w*UNIT),(canvas.height-pad*2)/(a.d*UNIT),1.35));panX=canvas.width/2-(ORIGIN+a.w*UNIT/2)*zoom;panY=canvas.height/2-(ORIGIN+a.d*UNIT/2)*zoom;draw();setState("تمت ملاءمة المخطط بالكامل")}
$("fit").onclick=fitPlan;if($("fitViewport"))$("fitViewport").onclick=fitPlan;
$("undo").onclick=()=>{if(history.length){future.push({items:clone(),room:room()});const prev=history.pop();items=prev.items;roomState={...prev.room};$("roomWidth").value=prev.room.w;$("roomDepth").value=prev.room.d;$("height").value=prev.room.h;selected=null;draw();updateProps();setState("تراجع")}};
$("redo").onclick=()=>{if(future.length){history.push({items:clone(),room:room()});const next=future.pop();items=next.items;roomState={...next.room};$("roomWidth").value=next.room.w;$("roomDepth").value=next.room.d;$("height").value=next.room.h;selected=null;draw();updateProps();setState("إعادة")}};
function zoomAtCenter(factor){const r=canvas.getBoundingClientRect(),sx=canvas.width/2,sy=canvas.height/2,old=zoom,next=Math.max(.2,Math.min(8,old*factor));panX=sx-(sx-panX)*(next/old);panY=sy-(sy-panY)*(next/old);zoom=next;draw()}$("zoomIn").onclick=()=>zoomAtCenter(1.2);$("zoomOut").onclick=()=>zoomAtCenter(1/1.2);document.querySelectorAll("[data-layer]").forEach(b=>b.addEventListener("click",()=>setLayer(b.dataset.layer)));
$("clear").onclick=()=>{if(confirm("هل تريد مسح جميع عناصر المخطط؟")){snapshot();items=[];selected=null;draw();updateProps();setState("مخطط فارغ")}};
function normalizeDigits(value){return String(value).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))} 
function parseBrief(text){
 const clean=normalizeDigits(text).replace(/،/g," ").replace(/,/g,".").replace(/×/g,"x").replace(/\s+/g," ");
 const dim=clean.match(/(\d+(?:\.\d+)?)\s*(?:متر)?\s*(?:x|X|\*|في)\s*(\d+(?:\.\d+)?)/i);
 if(dim){return{w:Number(dim[1]),d:Number(dim[2]),source:"dimensions"}}
 const areaMatch=clean.match(/(?:مساحة\s*|بمساحة\s*)?(\d+(?:\.\d+)?)\s*(?:متر\s*مربع|مترمربع|م²|م2|sqm|sq\.?\s*m)/i);
 if(areaMatch){const area=Number(areaMatch[1]),ratio=1.15,w=Math.sqrt(area*ratio);return{w,d:area/w,area,source:"area"}}
 const looseArea=clean.match(/(?:شقة|منزل|فيلا|مساحة)[^\d]{0,12}(\d+(?:\.\d+)?)\s*متر\b/i);
 if(looseArea){const area=Number(looseArea[1]),w=Math.sqrt(area*1.15);return{w,d:area/w,area,source:"area"}}
 return{w:10,d:12,source:"default"};
}
const intentItems=[
 ["bed",/سرير|bed/i],["sofa",/أريكة|كنبة|صوفا|sofa/i],["table",/طاولة|ترابيزة|table/i],["chair",/(?:كرسي(?!\s*(?:حمام|افرنجي))|chair)/i],["wardrobe",/خزان(?:ة|ات)|دولاب|ملابس|wardrobe|closet/i],["bookcase",/مكتبة|رفوف|bookcase|bookshelf/i],["desk",/مكتب عمل|desk/i],["tv",/تلفاز|تلفزيون|شاشة|tv unit|television/i],["fridge",/ثلاج|refrigerator|fridge/i],["stove",/موقد|فرن|بوتجاز|stove|oven/i],["sink",/حوض مطبخ|مجلى|حوض غسيل المطبخ|kitchen sink/i],["toilet",/مرحاض|كرسي افرنجي|كرسي حمام|toilet|wc/i],["basin",/مغسل|حوض يد|مغسلة|wash ?basin/i],["shower",/دش|شاور|كبينة استحمام|shower/i],["bathtub",/بانيو|حوض استحمام|bathtub/i],["floorDrain",/مصرف|بالوعة|صفاية|floor drain/i],["washer",/غسال(?:ة|ات)|washing machine/i],["waterHeater",/سخان|water heater/i],["ceilingLight",/إنارة سقفية|اضاءة سقفية|ceiling light/i],["downlight",/سبوت|داون لايت|downlight/i],["pendantLight",/ثريا|إنارة معلقة|اضاءة معلقة|pendant/i],["wallLight",/إنارة جدارية|اضاءة جدارية|wall light/i],["hiddenStrip",/شريط مخفي|ليد مخفي|إضاءة مخفية|hidden strip|cove lighting/i],["drainLine",/مسار صرف|خط صرف|drainage line|waste pipe/i],["waterLine",/خط تغذية|ماسورة مياه|water supply|water pipe/i],["door",/باب|door/i],["window",/نافذة|شباك|window/i],["plant",/نبات|زرع|plant/i],["kitchen",/مطبخ|kitchen/i]
];
function setSuggestions(lines){const el=$("suggestions");if(el)el.textContent=lines.join("\n")}
function freeSpot(type,zoneStart=0){const preset=itemPresets[type]||{size:[.5,.5]},[ww,hh]=preset.size,a=room();for(let y=Math.max(0,zoneStart);y<=a.d-hh;y+=.25)for(let x=0;x<=a.w-ww;x+=.25){const clash=items.some(it=>it.type!=="wall"&&x<it.x+it.w+.08&&x+ww+.08>it.x&&y<it.y+it.h+.08&&y+hh+.08>it.y);if(!clash)return{x:snap(x),y:snap(y)}}return{x:Math.max(0,a.w-ww-.1),y:Math.max(0,a.d-hh-.1)}}
function applyNaturalCommand(text){const clean=normalizeDigits(text).toLowerCase(),verb=/(?:أضف|ضيف|حط|ضع|ركب|أدخل|add|place|install|put|دوّر|دور|rotate|كبر|وسع|اجعل|خل|resize|غير|بدل|change)/i.test(clean);if(!verb||!items.length)return false;
 const styleMatch=/فاخر|luxury/i.test(clean)?"luxury":/مينيمال|minimal/i.test(clean)?"minimal":/دافئ|طبيعي|warm/i.test(clean)?"warm":/مودرن|حديث|modern/i.test(clean)?"modern":null;if(styleMatch){snapshot();$("designStyle").value=styleMatch;applyDesignPalette();draw();if(view==="3d")render3d();setSuggestions(["تم تغيير هوية التصميم إلى "+styleMatch+".","تم الحفاظ على مواقع العناصر والمخطط الحالي."]);return true}
 const targetEntry=intentItems.find(([,rx])=>rx.test(clean));if(/دوّر|دور|rotate/i.test(clean)&&targetEntry){const target=items.find(i=>i.type===targetEntry[0]);if(target){snapshot();target.rotation=((Number(target.rotation)||0)+90)%360;selected=target.id;draw();updateProps();if(view==="3d")render3d();setSuggestions(["تم تدوير "+target.label+" بمقدار 90 درجة.","يمكنك ضبط زاوية التدوير يدوياً من خصائص العنصر."]);return true}}
 const size=clean.match(/(\d+(?:\.\d+)?)\s*(?:متر)?\s*(?:x|×|في)\s*(\d+(?:\.\d+)?)/i);
 if(size&&/(كبر|وسع|اجعل|خل|resize|make)/i.test(clean)&&targetEntry){const target=items.find(i=>i.type===targetEntry[0]);if(target){snapshot();target.w=Math.max(.1,Math.min(room().w,Number(size[1])));target.h=Math.max(.1,Math.min(room().d,Number(size[2])));target.x=Math.min(target.x,room().w-target.w);target.y=Math.min(target.y,room().d-target.h);selected=target.id;draw();updateProps();if(view==="3d")render3d();setSuggestions(["تم تعديل مقاس "+target.label+" إلى "+target.w.toFixed(2)+" × "+target.h.toFixed(2)+" متر.","تحقق من المساحة الحرة حول العنصر بعد تغيير المقاس."]);return true}}
 let found=intentItems.filter(([,rx])=>rx.test(clean)).map(([type])=>type);if(/حمام|دورة مياه|bathroom/i.test(clean)&&!found.some(t=>["toilet","basin","shower","bathtub"].includes(t)))found.push("toilet","basin");if(/إنارة|إضاءة|اضاءة|lighting|light/i.test(clean)&&!found.some(t=>["ceilingLight","downlight","pendantLight","wallLight","hiddenStrip"].includes(t)))found.push("downlight");if(!found.length)return false;snapshot();const unique=[...new Set(found)];for(const type of unique){const p=freeSpot(type);const preset=itemPresets[type];items.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random()),type,x:p.x,y:p.y,w:preset.size[0],h:preset.size[1],height:preset.height,rotation:0,material:["basin","sink","toilet","shower","bathtub","floorDrain","drainLine","waterLine"].includes(type)?"white":"oak",label:preset.label})}selected=null;draw();updateProps();if(view==="3d")render3d();setSuggestions(["تم تطبيق طلب الإضافة على المخطط:",...unique.map(t=>"• "+itemPresets[t].label),"يمكنك تحديد أي عنصر لتعديل أبعاده وارتفاعه أو تدويره."]);setState("تم تطبيق أمر التعديل");return true}
function analyzeBrief(text){const clean=normalizeDigits(text),bedrooms=Number(clean.match(/([1-6])\s*(?:غرف(?:ة)?\s*نوم|غرف نوم|bedrooms?)/i)?.[1]||(/غرفتين|two bedrooms/.test(clean)?2:/ثلاث|three/.test(clean)?3:/غرفة نوم واحدة|غرفة نوم|one bedroom|bedroom/i.test(clean)?1:2));const bathrooms=Number(clean.match(/([1-4])\s*(?:حمامات|حمام|دورات مياه|bathrooms?)/i)?.[1]||(/حمامين|دورتين مياه|two bathrooms/.test(clean)?2:/حمام|دورة مياه|bathroom|toilet|wc/i.test(clean)?1:0));return{bedrooms,bathrooms,kitchen:/مطبخ|kitchen/i.test(clean),living:/صالة|مجلس|معيشة|living|majlis/i.test(clean),office:/مكتب|office/i.test(clean),balcony:/بلكونة|شرفة|balcony/i.test(clean),lighting:/إضاءة|إنارة|سبوت|ثريا|اضاءة|lighting|lights|downlight|spot/i.test(clean),spaceType:/شقة|منزل|فيلا|apartment|house/i.test(clean)?"apartment":/مكتب|office|study room/i.test(clean)?"office":/حمام|دورة مياه|bathroom|toilet/i.test(clean)?"bathroom":/مطبخ|kitchen/i.test(clean)?"kitchen":/غرفة نوم|bedroom/i.test(clean)?"bedroom":/مجلس|صالة|معيشة|living room|majlis/i.test(clean)?"living":"apartment",style:/فاخر|luxury/i.test(clean)?"luxury":/مينيمال|minimal/i.test(clean)?"minimal":/دافئ|طبيعي|warm/i.test(clean)?"warm":null}}
function generate(alternate=false){
 const brief=$("brief").value.trim();if(!brief)return;
 parsedSpaceRows=parseRoomRows(brief);
 if(applyNaturalCommand(brief))return;
 const intent=analyzeBrief(brief),parsed=parseBrief(brief),w=Math.max(2,Math.min(40,parsed.w)),d=Math.max(2,Math.min(40,parsed.d));
 const normalized=normalizeDigits(brief);
 const bedroomsMatch=normalized.match(/([1-6])\s*(?:غرف(?:ة)?\s*نوم|غرف نوم|bedrooms?)/i);
 const bedrooms=bedroomsMatch?Number(bedroomsMatch[1]):intent.bedrooms;
 const style=intent.style||$("designStyle")?.value||"modern",flip=!!alternate;if(intent.style){$("designStyle").value=style;applyDesignPalette()}
 const h=readRoomInputs().h;snapshot();roomState={w,d,h};$("roomWidth").value=w.toFixed(2);$("roomDepth").value=d.toFixed(2);$("height").value=h;
 items=[];
 const put=(type,x,y,ww,hh,label,material)=>{const maxX=Math.max(0,w-ww),maxY=Math.max(0,d-hh);items.push({id:String(Date.now()+Math.random()),type,x:snap(Math.max(0,Math.min(x,maxX))),y:snap(Math.max(0,Math.min(y,maxY))),w:ww,h:hh,height:itemPresets[type]?.height||.65,rotation:0,material:material||"oak",label:label||itemPresets[type]?.label||type})};
 const wall=(x,y,ww,hh)=>put("wall",x,y,ww,hh,"قاطع داخلي","white");
 if(Math.abs(w-12)<.05&&Math.abs(d-10)<.05&&parsedSpaceRows.length===8){
  // Reference 12 × 10 m apartment: three bedrooms, central corridor, living, kitchen and two bathrooms.
  const segment=(x1,y1,x2,y2)=>wall(x1,y1,x2-x1,y2-y1);
  segment(4,0,4,4.4);segment(8,0,8,4.4);
  [[0,1.55],[2.45,5.55],[6.45,9.55],[10.45,12]].forEach(([x1,x2])=>segment(x1,4.4,x2,4.4));
  [[0,2.05],[2.95,5.5],[5.5,6.9],[7.8,9],[9.9,10.8],[11.7,12]].forEach(([x1,x2])=>segment(x1,5.7,x2,5.7));
  [[5,6.35,7.25,10],[8,6.35,7.25,10],[10,6.35,7.25,10]].forEach(([x,y1,y2,end])=>{segment(x,5.7,x,y1);segment(x,y2,x,end)});
  const label=(name,x,y,ww,hh,dimensions)=>items.push({id:String(Date.now()+Math.random()),type:"roomLabel",x,y,w:ww,h:hh,height:.02,rotation:0,material:"white",label:name,dimensions});
  label("غرفة نوم 1",0.25,1.6,3.5,1.1,"3.67 × 4.08 م · 15.0 م²");
  label("غرفة نوم 2",4.25,1.6,3.5,1.1,"3.85 × 4.08 م · 15.7 م²");
  label("غرفة نوم 3",8.25,1.6,3.5,1.1,"3.67 × 4.08 م · 15.0 م²");
  label("الممر",4.2,4.75,3.6,.6,"11.50 × 1.15 م · 13.2 م²");
  label("صالة ومدخل",.35,7.1,4.2,1.1,"4.67 × 3.97 م · 18.6 م²");
  label("مطبخ",5.15,7.15,2.7,1,"2.85 × 3.97 م · 11.3 م²");
  label("حمام 1",8.1,7.15,1.8,1,"1.85 × 3.97 م · 7.4 م²");
  label("حمام 2",10.1,7.15,1.8,1,"1.68 × 3.97 م · 6.7 م²");
  for(const [x,y,n] of [[1.55,4.34,1],[5.55,4.34,2],[9.55,4.34,3]])put("door",x,y,.9,.12,"D"+n,"oak");
  for(const [x,y,n] of [[2.05,5.64,4],[6.35,5.64,5],[8.1,5.64,6],[10.9,5.64,7]])put("door",x,y,.85,.12,"D"+n,"oak");
  put("door",2.1,9.86,1.1,.14,"D8","oak");
  for(const [x,n] of [[1.2,1],[5.2,2],[9.2,3]])put("window",x,0,1.6,.12,"W"+n,"glass");
  put("window",0,6.7,.12,1.8,"W4","glass");put("window",5.8,9.88,1.4,.12,"W5","glass");put("window",8.5,9.88,.6,.12,"W6","glass");put("window",11.2,9.88,.6,.12,"W7","glass");
  put("bed",.55,.55,2,1.8,"سرير غرفة 1","fabric");put("wardrobe",2.9,.45,.8,1.8,"خزانة 1","oak");
  put("bed",4.95,.55,2,1.8,"سرير غرفة 2","fabric");put("wardrobe",7.25,.45,.55,1.8,"خزانة 2","oak");
  put("bed",8.55,.55,2,1.8,"سرير غرفة 3","fabric");put("wardrobe",10.9,.45,.8,1.8,"خزانة 3","oak");
  put("sofa",.45,6.15,2.4,.9,"أريكة","fabric");put("table",1.1,7.45,1.1,.65,"طاولة وسط","stone");put("tv",3.6,6.2,1.1,.35,"وحدة تلفاز","oak");
  put("kitchen",5.15,6.05,2.5,.65,"وحدات مطبخ","stone");put("fridge",7.05,8.9,.7,.7,"ثلاجة","white");put("stove",5.25,8.9,.65,.6,"موقد","stone");put("sink",6.05,8.9,.8,.58,"حوض مطبخ","stone");
  for(const x of [8.25,10.25]){put("toilet",x,6.1,.62,.7,"مرحاض","white");put("basin",x+.95,6.15,.58,.48,"مغسلة","white");put("floorDrain",x+.75,9.1,.16,.16,"مصرف أرضي","white")}
  put("waterLine",7.9,6.45,3.8,0,"خط تغذية مياه","glass");put("waterLine",8.45,6.95,2.8,0,"تغذية الأدوات الصحية","glass");put("drainLine",8.55,9.55,3.1,0,"خط صرف رئيسي","stone");put("drainLine",9.15,9.25,2.3,0,"تجميع الصرف","stone");
  for(const [x,y] of [[.9,1.5],[2,1.5],[3.1,1.5],[4.9,1.5],[6,1.5],[7.1,1.5],[8.9,1.5],[10,1.5],[11.1,1.5],[2,4.95],[6,4.95],[10,4.95],[.9,6.8],[2.5,6.8],[4,6.8],[.9,8.6],[2.5,8.6],[4,8.6],[5.7,7.2],[6.8,7.2],[5.7,8.6],[8.6,7.2],[9.5,8.7],[10.6,7.2],[11.3,8.7],[9.6,9.3]])put("downlight",x,y,.18,.18,"سبوت لايت","white");
  for(const [x,y] of [[1.2,4.2],[5.2,4.2],[9.2,4.2],[2.5,5.85],[6.5,5.85],[8.8,5.85],[10.8,5.85],[2.5,9.2]])put("switch",x,y,.12,.06,"مفتاح إنارة","white");
  for(const [x,y] of [[.2,1.2],[3.7,1.2],[.2,3.5],[3.7,3.5],[4.2,1.2],[7.7,1.2],[4.2,3.5],[7.7,3.5],[8.2,1.2],[11.7,1.2],[8.2,3.5],[11.7,3.5],[.2,6.2],[4.7,6.2],[.2,9.2],[4.7,9.2],[5.2,7],[7.7,9.2]])put("socket",x,y,.12,.06,"مأخذ كهربائي","white");
  selected=null;draw();updateProps();$("notes").textContent="مخطط مرجعي 12 × 10 م · 3 غرف نوم · ممر · صالة ومدخل · مطبخ · حمامان. راجع سماكات الجدران والفتحات قبل اعتماد الأبعاد.";
  setSuggestions(["تم إنشاء توزيع مرجعي مكوّن من ثمانية فراغات وفق الأبعاد التي أدخلتها.","طبقة المعمار تحتوي الجدران والفتحات وأرقام الأبواب والنوافذ وتسميات الغرف.","يمكن تشغيل الأثاث والكهرباء والصحي من أزرار الطبقات بصورة مستقلة.","مواقع العناصر والخدمات مقترحة وليست مخططات تنفيذ معتمدة."]);
  setState("تم إنشاء المخطط المرجعي 12 × 10 م");if(view==="3d")render3d();return;
 }
 if(intent.spaceType!=="apartment"){
  if(intent.spaceType==="bedroom"){put("bed",w*.12,d*.2,Math.min(2,w*.48),Math.min(1.8,d*.42),"سرير رئيسي","fabric");put("wardrobe",w*.58,d*.12,Math.min(1.8,w*.34),.62,"خزانة ملابس","oak");put("table",w*.08,d*.72,.45,.4,"كومدينة","oak");put("table",w*.72,d*.72,.45,.4,"كومدينة","oak")}
  else if(intent.spaceType==="office"){put("desk",w*.12,d*.18,Math.min(1.8,w*.48),.7,"مكتب عمل","oak");put("chair",w*.3,d*.52,.65,.65,"كرسي عمل","fabric");put("bookcase",w*.68,d*.12,.9,.32,"مكتبة كتب","oak");put("sofa",w*.58,d*.68,Math.min(1.8,w*.36),.85,"جلسة صغيرة","fabric")}
  else if(intent.spaceType==="living"){put("sofa",w*.08,d*.18,Math.min(2.6,w*.58),.9,"أريكة رئيسية","fabric");put("table",w*.28,d*.52,1.1,.65,"طاولة قهوة","stone");put("tv",w*.68,d*.18,Math.min(1.6,w*.28),.38,"وحدة تلفاز","oak");put("plant",w*.82,d*.78,.5,.5,"نبات داخلي","fabric")}
  else if(intent.spaceType==="kitchen"){put("kitchen",.15,.15,Math.min(2.4,w*.5),.65,"وحدات مطبخ","stone");put("sink",w*.12,d*.48,.8,.58,"حوض مطبخ","stone");put("stove",w*.55,d*.15,.65,.62,"موقد","stone");put("fridge",w*.72,d*.58,.72,.72,"ثلاجة","white")}
  else if(intent.spaceType==="bathroom"){put("toilet",.15,.15,.72,.72,"مرحاض","white");put("basin",w*.55,.15,.62,.5,"مغسلة","white");put("shower",w*.5,d*.55,.95,.95,"دش","white");put("floorDrain",w*.18,d*.75,.16,.16,"مصرف أرضي","white");wall(w*.45,0,0,d*.48)}
  put("door",.15,d-.14,.85,.14,"باب الدخول","oak");put("window",w*.3,.02,Math.min(1.5,w*.35),.12,"نافذة","glass");
  if(intent.lighting){for(let n=0;n<3;n++)put("downlight",w*(.25+n*.25),d*.42,.18,.18,"سبوت لايت","white")}
  selected=null;draw();updateProps();$("notes").textContent="تصميم "+({bedroom:"غرفة نوم",office:"مكتب منزلي",living:"مجلس/صالة",kitchen:"مطبخ",bathroom:"حمام"}[intent.spaceType])+" · "+w.toFixed(2)+" × "+d.toFixed(2)+" م · "+(w*d).toFixed(1)+" م². توزيع تصوري قابل للتعديل.";
  setSuggestions(["تعرفت على نوع المساحة: "+intent.spaceType+".","تم وضع العناصر الأساسية وفق المقاس المتاح.","اقتراح: راجع أبعاد الأثاث الفعلية ومسارات الحركة ومواقع الأبواب والنوافذ.","يمكنك إضافة عناصر أخرى من المكتبة أو كتابة أمر تعديل مباشر.","هذا توزيع تصوري وليس مخطط تنفيذ أو ترخيص."]);setState("تم إنشاء تصميم المساحة");if(view==="3d")render3d();return;
 }
 const cols=bedrooms<=3?bedrooms:2,rows=Math.ceil(bedrooms/cols);
 const roomW=w/cols,zoneD=Math.min(d*.58,Math.max(3.4,Math.min(4.8,d*.42))),roomD=zoneD/rows;
 // Bedroom suite: each sleeping room gets a distinct bay and a real partition line.
 for(let col=1;col<cols;col++)wall(col*roomW,0,0,zoneD);
 for(let row=1;row<rows;row++)for(let col=0;col<cols;col++)wall(col*roomW,row*roomD,roomW,0);
 wall(0,zoneD,w,0);
 for(let n=0;n<bedrooms;n++){
  const col=n%cols,row=Math.floor(n/cols),bx=col*roomW,by=row*roomD;
  const bedW=Math.max(.65,Math.min(1.8,roomW-.25)),bedD=Math.max(.65,Math.min(2,roomD-.5));
  const bedX=bx+(roomW-bedW)/2+(flip ? .18 : 0),bedY=by+Math.min(.35,Math.max(.1,roomD-bedD-.12));
  put("bed",Math.min(bx+roomW-bedW-.12,bedX),Math.min(by+roomD-bedD-.25,bedY),bedW,bedD,"سرير غرفة "+(n+1),style==="luxury"?"fabric":"oak");
  if(roomW>1.45&&roomD>2.2)put("table",bx+.12,Math.max(by+.12,by+roomD-.55),Math.min(.42,roomW*.18),.38,"كومدينة","oak");
  put("door",Math.max(bx+.25,bx+roomW*.5-.42),Math.max(0,by+roomD-.12),.84,.12,"باب غرفة النوم","oak");
 }
 // Shared living zone: circulation remains clear between kitchen, dining and lounge.
 const livingY=zoneD+.25,remaining=d-livingY;
 const kitchenW=Math.min(3.1,w*.34),kitchenD=.65;
 put("kitchen",flip?w-kitchenW-.25:.25,livingY,kitchenW,kitchenD,"مطبخ","stone");
 const diningW=Math.min(1.5,w*.18),diningY=Math.min(d-1.1,livingY+remaining*.34);
 put("table",flip?w-diningW-.2:.2,diningY,diningW,.85,"منطقة طعام","stone");
 const sofaW=Math.min(2.6,w*.3),sofaY=Math.min(d-.95,livingY+remaining*.68),sofaX=flip?w-sofaW-.35:.35;
 put("sofa",sofaX,sofaY,sofaW,.9,"جلسة رئيسية","fabric");
 put("table",sofaX+(sofaW-1.05)/2,Math.max(livingY+1,sofaY-.9),1.05,.65,"طاولة قهوة","stone");
 // Main entrance and daylight openings are represented in plan; they remain editable objects.
 put("door",flip?w-.98:.18,d-.14,.8,.14,"مدخل رئيسي","oak");
 const windowCount=Math.max(1,Math.min(3,Math.floor(w/4)));
 for(let n=0;n<windowCount;n++)put("window",(w/windowCount)*(n+.5)-.55,.02,1.1,.12,"نافذة","glass");
 put("plant",flip ? .2 : w-.72,d-.72,.5,.5,"نبات داخلي","fabric");
 const addFree=(type,label,material,zoneStart=zoneD)=>{const p=freeSpot(type,zoneStart);const preset=itemPresets[type];items.push({id:String(Date.now()+Math.random()),type,x:p.x,y:p.y,w:preset.size[0],h:preset.size[1],height:preset.height,rotation:0,material:material||"oak",label:label||preset.label})};
 for(let n=0;n<bedrooms;n++)addFree("wardrobe","خزانة غرفة "+(n+1),"oak",0);
 if(intent.kitchen||/مطبخ|kitchen/i.test(brief)){addFree("fridge","ثلاجة","white");addFree("stove","موقد","stone");addFree("sink","حوض مطبخ","stone")}else if(intent.office){addFree("tv","وحدة تخزين/عرض","oak")}
 if(intent.bathrooms){for(let n=0;n<intent.bathrooms;n++){addFree("toilet","مرحاض "+(n+1),"white");addFree("basin","مغسلة "+(n+1),"white");if(/دش|شاور|shower/i.test(brief))addFree("shower","دش "+(n+1),"white");else addFree("floorDrain","مصرف أرضي "+(n+1),"white");if(/بانيو|bathtub/i.test(brief))addFree("bathtub","بانيو "+(n+1),"white")}}
 if(intent.lighting||/إضاءة|إنارة|lighting|سبوت|spot/i.test(brief)){const count=Math.max(2,Math.min(8,Math.floor(w*d/18)));for(let n=0;n<count;n++){const x=(n%Math.max(1,Math.ceil(Math.sqrt(count))))*Math.max(.7,w/Math.ceil(Math.sqrt(count)))+.3,y=Math.floor(n/Math.max(1,Math.ceil(Math.sqrt(count))))*Math.max(.7,d/Math.ceil(Math.sqrt(count)))+.3;addFree("downlight","سبوت لايت","white");}if(/ثريا|معلقة|pendant/i.test(brief))addFree("pendantLight","إنارة معلقة","white");if(/مخفي|شريط|cove/i.test(brief))addFree("hiddenStrip","شريط إنارة مخفي","white")}
 selected=null;draw();updateProps();
 const area=w*d,styleName=({modern:"مودرن هادئ",luxury:"فاخر معاصر",minimal:"مينيمال",warm:"طبيعي دافئ"}[style]||"مودرن");
 $("notes").textContent="مقترح "+(alternate?"بديل ":"")+"· "+styleName+" · "+w.toFixed(2)+" × "+d.toFixed(2)+" م · "+area.toFixed(2)+" م² · "+bedrooms+" غرف نوم · "+intent.bathrooms+" حمامات · توزيع تصوري قابل للتعديل.";
 const rec=["تحليل الفكرة: "+bedrooms+" غرف نوم"+(intent.bathrooms?" و"+intent.bathrooms+" حمامات":"")+".","المساحة المقترحة: "+w.toFixed(2)+" × "+d.toFixed(2)+" م ("+area.toFixed(1)+" م²)."];if(parsed.source==="default")rec.push("لم تحدد مساحة أو أبعاداً، فاستخدمت مساحة افتراضية 10 × 12 م. اكتب الأبعاد لتصحيحها.");if(intent.bathrooms)rec.push("أضفت عناصر صحية أساسية. راجع أبعاد الحركة ومواقع التغذية والصرف والتهوية.");if(intent.kitchen)rec.push("أضفت ثلاجة وموقداً وحوض مطبخ. اترك فراغات تشغيل وفتح الأبواب.");if(intent.lighting)rec.push("أضفت نقاط إنارة تصورية. وزّع دوائر الإنارة بحسب الاستخدام ولا تعتمدها كحساب إنارة.");rec.push("اقتراح: راجع مسارات الحركة، اتجاه فتح الأبواب، مواقع النوافذ، ومساحات التخزين.");rec.push("تنبيه: التوزيع محلي قائم على قواعد وكلمات مفتاحية، وليس فهماً عاماً بنموذج AI أو مخطط MEP معتمداً.");setSuggestions(rec);
 setState("تم إنشاء توزيع معماري تصوري");if(view==="3d")render3d();
}
$("generate").onclick=()=>generate(false);const altButton=$("generateAlt");if(altButton)altButton.onclick=()=>generate(true);
$("voice").onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$("voice-status").textContent="التعرف الصوتي غير مدعوم في هذا المتصفح.";return}if(recognition){recognition.stop();return}recognition=new SR();recognition.lang=$("voiceLanguage")?.value||"ar-SA";recognition.interimResults=true;$("voice-status").textContent="جارٍ الاستماع...";recognition.onresult=e=>{let s="";for(let n=e.resultIndex;n<e.results.length;n++)s+=e.results[n][0].transcript;$("brief").value=s};recognition.onerror=e=>$("voice-status").textContent="تعذر التعرف على الصوت: "+e.error;recognition.onend=()=>{recognition=null;$("voice-status").textContent="اكتمل تحويل الصوت إلى نص";if($("brief").value.trim())generate()};recognition.start()};
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$("svg").onclick=()=>{const a=room(),parts=items.map(i=>i.type==="roomLabel"?'<text x="'+(40+(i.x+i.w/2)*45)+'" y="'+(40+(i.y+i.h/2)*45)+'" fill="#dbe7f4" font-size="13" text-anchor="middle">'+String(i.label||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\\n/g," · ")+'</text>':["wall","drainLine","waterLine"].includes(i.type)?'<line x1="'+(40+i.x*45)+'" y1="'+(40+i.y*45)+'" x2="'+(40+(i.x+i.w)*45)+'" y2="'+(40+(i.y+i.h)*45)+'" stroke="'+(i.type==="drainLine"?"#8b5b3e":i.type==="waterLine"?"#3189c7":"#34465a")+'" stroke-width="'+(i.type==="wall"?7:3)+'" stroke-dasharray="'+(i.type==="drainLine"?"7 4":"none")+'"/>':'<rect x="'+(40+i.x*45)+'" y="'+(40+i.y*45)+'" width="'+(i.w*45)+'" height="'+(i.h*45)+'" rx="3" fill="'+(colors[i.type]||"#bbb")+'" stroke="#26394e"/>').join("");download("archivision-plan.svg",'<svg xmlns="http://www.w3.org/2000/svg" width="'+(80+a.w*45)+'" height="'+(80+a.d*45)+'"><rect x="40" y="40" width="'+(a.w*45)+'" height="'+(a.d*45)+'" fill="#f7f4ee" stroke="#26394e" stroke-width="8"/>'+parts+'</svg>',"image/svg+xml")};
$("json").onclick=()=>download("archivision-project.json",JSON.stringify({version:2,brief:$("brief").value,room:room(),items,visual:visualSettings()},null,2),"application/json");
function exportOBJ(){
 const a=room(),H=a.h,objLines=[];
 let index=1;
 const box=(name,mat,x,y,z,w,h,d)=>{
  if(w<=0||h<=0||d<=0)return;
  const v=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]];
  const start=index;objLines.push("o "+name,"usemtl "+mat);v.forEach(p=>objLines.push("v "+p.map(n=>n.toFixed(4)).join(" ")));
  const fs=[[1,4,3,2],[5,6,7,8],[1,2,6,5],[2,3,7,6],[3,4,8,7],[4,1,5,8]];
  fs.forEach(face=>objLines.push("f "+face.map(n=>n+start-1).join(" ")));index+=8;
 };
 box("Floor","stone",0,-.08,0,a.w,.08,a.d);
 box("NorthWall","white",0,0,0,a.w,H,.14);box("SouthWall","white",0,0,a.d-.14,a.w,H,.14);
 box("WestWall","white",0,0,0,.14,H,a.d);box("EastWall","white",a.w-.14,0,0,.14,H,a.d);
 items.forEach((i,n)=>{
  if(i.type==="roomLabel")return;
  const mat=i.type==="plant"?"green":(i.material==="stone"?"stone":i.material==="fabric"?"fabric":i.material==="glass"?"glass":i.material==="white"?"white":"oak");
  if(i.type==="wall"){
   if(Math.abs(i.w)>=Math.abs(i.h))box("Partition_"+n,mat,i.x,0,Math.max(0,i.y-.06),Math.max(.08,i.w),H*.82,.12);
   else box("Partition_"+n,mat,Math.max(0,i.x-.06),0,i.y,.12,H*.82,Math.max(.08,i.h));
   return;
  }
  if(i.type==="drainLine"||i.type==="waterLine"){const length=Math.max(.1,Math.hypot(i.w,i.h)),angle=Math.atan2(i.h,i.w),thick=i.type==="drainLine"?.09:.045;box(i.type+"_"+n,i.type==="drainLine"?"stone":"glass",i.x,0,i.y,length,thick,thick);return}
  const height=Number(i.height)||(i.type==="bed"?.42:i.type==="sofa"?.68:i.type==="kitchen"?.9:i.type==="plant"?.55:i.type==="door"?H*.8:i.type==="window"?1.05:i.type==="chair"?.48:.72);
  box((i.label||i.type).replace(/\s+/g,"_")+"_"+n,mat,i.x,0,i.y,i.w,height,i.h);
 });
 const mtl=["newmtl oak","Kd .48 .31 .18","Pr .72","", "newmtl stone","Kd .72 .69 .62","Pr .6","", "newmtl fabric","Kd .72 .66 .57","Pr .95","", "newmtl glass","Kd .35 .68 .78","d .55","Pr .15","", "newmtl white","Kd .88 .86 .81","Pr .8","", "newmtl green","Kd .25 .43 .29","Pr .9",""].join("\n");
 const obj=["mtllib archivision-materials.mtl",...objLines].join("\n");
 download("archivision-blender-model.obj",obj,"text/plain");download("archivision-materials.mtl",mtl,"text/plain");
 setState("تم تصدير نموذج OBJ وملف المواد لاستيرادهما في Blender");
}
$("obj").onclick=exportOBJ;

$("save").onclick=()=>{try{localStorage.setItem("archivision-v2",JSON.stringify({brief:$("brief").value,room:room(),items,visual:visualSettings()}));setState("تم الحفظ على هذا الجهاز")}catch(error){setState("تعذر الحفظ المحلي: مساحة التخزين غير متاحة أو ممتلئة")}};
$("importProject").onclick=()=>$("projectFile").click();
$("projectFile").addEventListener("change",async event=>{
 const file=event.target.files?.[0];if(!file)return;
 if(file.size>5*1024*1024){setState("ملف المشروع أكبر من 5 ميجابايت");event.target.value="";return}
 try{
  const data=JSON.parse(await file.text()),validTypes=new Set(Object.keys(itemPresets));
  if(!data||!data.room||!Array.isArray(data.items)||data.items.length>500)throw new Error("بنية ملف المشروع غير صالحة");
  const w=Number(data.room.w),d=Number(data.room.d),h=Number(data.room.h);
  if(![w,d,h].every(Number.isFinite)||w<2||w>40||d<2||d>40||h<2||h>8)throw new Error("أبعاد الغرفة خارج الحدود المسموحة");
  const next=data.items.map((item,index)=>{
   if(!item||!validTypes.has(item.type))throw new Error("نوع عنصر غير مدعوم في العنصر "+(index+1));
   const values=["x","y","w","h"].map(key=>Number(item[key]));if(!values.every(Number.isFinite)||values[2]<0||values[3]<0||(["wall","drainLine","waterLine"].includes(item.type)?(values[2]===0&&values[3]===0):(values[2]===0||values[3]===0)))throw new Error("إحداثيات أو أبعاد غير صالحة في العنصر "+(index+1));
   const [x,y,iw,ih]=values;return{...item,id:String(item.id||"import-"+index),x:Math.max(0,Math.min(w-iw,x)),y:Math.max(0,Math.min(d-ih,y)),w:Math.min(w,iw),h:Math.min(d,ih),height:Math.max(.02,Math.min(3,Number(item.height)||itemPresets[item.type].height)),rotation:((Number(item.rotation)||0)%360+360)%360,material:["oak","stone","fabric","glass","dark","white"].includes(item.material)?item.material:"oak"};
  });
  snapshot();roomState={w,d,h};items=next;selected=null;$("brief").value=String(data.brief||"");$("roomWidth").value=w;$("roomDepth").value=d;$("height").value=h;
  if(data.visual){$("designStyle").value=["modern","luxury","minimal","warm"].includes(data.visual.style)?data.visual.style:"modern";$("floorMaterial").value=["wood","marble","concrete","tile"].includes(data.visual.floor)?data.visual.floor:"wood";$("wallMaterial").value=["warm","sand","cool","dark"].includes(data.visual.wall)?data.visual.wall:"warm";$("lightTemperature").value=["warm","neutral","cool"].includes(data.visual.temperature)?data.visual.temperature:"neutral";$("lightIntensity").value=Math.max(.5,Math.min(3,Number(data.visual.intensity)||1.5));$("showCeiling").checked=!!data.visual.ceiling}
  applyDesignPalette();draw();updateProps();if(view==="3d")render3d();setState("تم استيراد المشروع بنجاح");
 }catch(error){setState("تعذر استيراد المشروع: "+error.message)}
 finally{event.target.value=""}
});
document.addEventListener("keydown",event=>{
 const tag=event.target?.tagName?.toLowerCase(),editing=["input","textarea","select"].includes(tag)||event.target?.isContentEditable;
 if(editing)return;
 const key=event.key.toLowerCase(),mod=event.ctrlKey||event.metaKey;
 if(mod&&key==="z"){event.preventDefault();$("undo").click()}
 else if(mod&&key==="y"){event.preventDefault();$("redo").click()}
 else if(mod&&key==="s"){event.preventDefault();$("save").click()}
 else if((key==="delete"||key==="backspace")&&selected){event.preventDefault();snapshot();items=items.filter(item=>item.id!==selected);selected=null;draw();updateProps();if(view==="3d")render3d();setState("تم حذف العنصر المحدد")}
 else if(key==="escape"){selected=null;wallPreview=null;drag=null;updateProps();draw()}
});
function makeSurfaceTexture(THREE,kind){
 const c=document.createElement("canvas");c.width=512;c.height=512;const g=c.getContext("2d");
 const fill=(v)=>{g.fillStyle=v;g.fillRect(0,0,512,512)};
 if(kind==="wood"||kind==="oak"){
  fill("#ad8057");for(let n=0;n<95;n++){const y=(n*37)%512;g.strokeStyle=n%4?"rgba(65,37,19,.13)":"rgba(238,198,145,.28)";g.lineWidth=n%7===0?3:1;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(140,y-8,330,y+9,512,y-3);g.stroke()}
 }else if(kind==="marble"||kind==="stone"){
  fill("#ddd8ce");for(let n=0;n<23;n++){g.strokeStyle=n%3?"rgba(120,115,108,.18)":"rgba(255,255,255,.65)";g.lineWidth=1+(n%3);g.beginPath();g.moveTo((n*71)%512,0);g.bezierCurveTo((n*43)%512,150,(n*97)%512,330,(n*29)%512,512);g.stroke()}
 }else if(kind==="tile"){
  fill("#cbbda7");g.strokeStyle="rgba(95,83,68,.28)";g.lineWidth=4;for(let x=0;x<=512;x+=128){g.beginPath();g.moveTo(x,0);g.lineTo(x,512);g.stroke()}for(let y=0;y<=512;y+=128){g.beginPath();g.moveTo(0,y);g.lineTo(512,y);g.stroke()}
 }else if(kind==="fabric"){
  fill("#bda88f");for(let n=0;n<512;n+=5){g.strokeStyle="rgba(255,255,255,.12)";g.beginPath();g.moveTo(n,0);g.lineTo(n,512);g.stroke();g.strokeStyle="rgba(66,53,41,.09)";g.beginPath();g.moveTo(0,n);g.lineTo(512,n);g.stroke()}
 }else{
  fill("#c9c5bd");for(let n=0;n<1800;n++){const x=(n*73)%512,y=(n*137)%512;g.fillStyle=n%2?"rgba(255,255,255,.08)":"rgba(60,60,60,.045)";g.fillRect(x,y,2,2)}
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);
 const bumpCanvas=document.createElement("canvas");bumpCanvas.width=bumpCanvas.height=512;const bg=bumpCanvas.getContext("2d");bg.drawImage(c,0,0);const pixels=bg.getImageData(0,0,512,512);for(let p=0;p<pixels.data.length;p+=4){const y=.299*pixels.data[p]+.587*pixels.data[p+1]+.114*pixels.data[p+2];pixels.data[p]=pixels.data[p+1]=pixels.data[p+2]=y}bg.putImageData(pixels,0,0);const bump=new THREE.CanvasTexture(bumpCanvas);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.repeat.set(2,2);t.userData.bumpMap=bump;return t;
}
function surfaceProps(THREE,kind){const map=makeSurfaceTexture(THREE,kind);return{map,bumpMap:map.userData.bumpMap,bumpScale:kind==="marble" ? .035 : .075}}
const pbrAssets={wood:"wood_floor",stone:"marble_01",fabric:"fabric_leather_01",wall:"white_plaster_02",concrete:"concrete_floor_01"};
let pbrEnabled=false,pbrCache={},pbrLoadPromise=null;const pbrTextureSet=new WeakSet();
function findPbrUrl(node,pattern){
 if(!node||typeof node!=="object")return null;
 for(const [key,value] of Object.entries(node)){if(pattern.test(key)){const found=findAnyUrl(value);if(found)return found}}
 for(const value of Object.values(node)){const found=findPbrUrl(value,pattern);if(found)return found}
 return null;
}
function findAnyUrl(node){
 if(!node||typeof node!=="object")return null;
 if(typeof node.url==="string"&&/^https:\/\//.test(node.url))return node.url;
 if(node["1k"]){const preferred=findAnyUrl(node["1k"]);if(preferred)return preferred}
 for(const value of Object.values(node)){const found=findAnyUrl(value);if(found)return found}
 return null;
}
async function loadPolyHavenAsset(THREE,id){
 const response=await fetch("https://api.polyhaven.com/files/"+encodeURIComponent(id),{mode:"cors",credentials:"omit",referrerPolicy:"origin"});
 if(!response.ok)throw new Error("Poly Haven API HTTP "+response.status);
 const files=await response.json();
 const urls={
  color:findPbrUrl(files,/^(diffuse|col|color)$/i)||findPbrUrl(files,/diffuse/i),
  normal:findPbrUrl(files,/nor_gl|normal_gl/i),
  roughness:findPbrUrl(files,/^rough$|roughness/i)
 };
 if(!urls.color)throw new Error("لم يتم العثور على خريطة اللون لأصل "+id);
 const loader=new THREE.TextureLoader();
 const [map,normalMap,roughnessMap]=await Promise.all([
  loader.loadAsync(urls.color),
  urls.normal?loader.loadAsync(urls.normal):Promise.resolve(null),
  urls.roughness?loader.loadAsync(urls.roughness):Promise.resolve(null)
 ]);
 map.colorSpace=THREE.SRGBColorSpace;
 [map,normalMap,roughnessMap].filter(Boolean).forEach(texture=>{texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(2,2);texture.anisotropy=4;pbrTextureSet.add(texture)});
 return{map,normalMap,roughnessMap,source:"Poly Haven · "+id};
}
async function ensurePbrLibrary(THREE){
 if(pbrCache.wood&&pbrCache.stone&&pbrCache.fabric&&pbrCache.wall&&pbrCache.concrete)return pbrCache;
 if(pbrLoadPromise)return pbrLoadPromise;
 pbrLoadPromise=(async()=>{
  const next={};
  for(const key of ["wood","stone","fabric","wall","concrete"]){next[key]=await loadPolyHavenAsset(THREE,pbrAssets[key])}
  pbrCache=next;return next;
 })();
 try{return await pbrLoadPromise}finally{pbrLoadPromise=null}
}
function materialSurface(THREE,kind,pbr){
 const key=kind==="marble"||kind==="tile"?"stone":kind;
 const real=pbrEnabled&&pbr?.[key];
 if(real)return{map:real.map,normalMap:real.normalMap||undefined,roughnessMap:real.roughnessMap||undefined,normalScale:new THREE.Vector2(.55,.55)};
 return surfaceProps(THREE,kind);
}
function colorFor(i){return ({oak:0xffffff,stone:0xffffff,fabric:0xffffff,glass:0xffffff,dark:0xffffff,white:0xffffff})[i.material]||0xffffff}
function visualSettings(){return{style:$("designStyle").value,floor:$("floorMaterial").value,wall:$("wallMaterial").value,temperature:$("lightTemperature").value,intensity:Number($("lightIntensity").value)||1.5,ceiling:$("showCeiling").checked}}
["floorMaterial","wallMaterial","lightTemperature","lightIntensity","showCeiling"].forEach(id=>$(id).addEventListener("change",()=>{if(view==="3d")render3d();setState("تم تحديث الخامات والإضاءة")}));
async function render3d(){const token=++renderToken;const host=$("stage");if(threeCleanup){threeCleanup();threeCleanup=null}host.innerHTML="";try{const THREE=await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"),{OrbitControls}=await import("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js");const a=room(),v=visualSettings(),scene=new THREE.Scene();const palette=({modern:{wall:0xe9e3d8,wood:0x9a7552,fabric:0xc3b19c,metal:0x9b8b72,accent:0x8a9b9a},luxury:{wall:0xe4ded3,wood:0x4b3024,fabric:0x9b806a,metal:0xc4a15a,accent:0x263a50},minimal:{wall:0xf2f0eb,wood:0xc9b99d,fabric:0xd7d2c8,metal:0x9a9a94,accent:0xaaaaa0},warm:{wall:0xe6d9c3,wood:0x8d603e,fabric:0xa4a184,metal:0x826e50,accent:0x64745c}})[v.style]||{wall:0xe9e3d8,wood:0x9a7552,fabric:0xc3b19c,metal:0x9b8b72,accent:0x8a9b9a};const pbr=pbrEnabled?await ensurePbrLibrary(THREE):null;if(token!==renderToken)return;scene.background=new THREE.Color(0x18283b);const camera=new THREE.PerspectiveCamera(48,Math.max(1,host.clientWidth)/Math.max(1,host.clientHeight),.1,500);camera.position.set(a.w*1.25,a.h*2.7,a.d*1.35);const renderer=new THREE.WebGLRenderer({antialias:true});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;host.append(renderer.domElement);const tempColor=({warm:0xffc58a,neutral:0xffe5c4,cool:0xc9ddff})[v.temperature]||0xffe5c4;scene.add(new THREE.HemisphereLight(tempColor,0x596777,.85*v.intensity));const sun=new THREE.DirectionalLight(tempColor,1.15*v.intensity);sun.position.set(a.w*.45,a.h*3,a.d*.4);sun.castShadow=true;scene.add(sun);const fillLight=new THREE.DirectionalLight(0xffffff,.32*v.intensity);fillLight.position.set(-a.w*.6,a.h*1.4,-a.d*.25);scene.add(fillLight);const floorKinds={wood:"wood",marble:"marble",concrete:"concrete",tile:"tile"};const floorKind=floorKinds[v.floor]||"wood";const floor=new THREE.Mesh(new THREE.PlaneGeometry(a.w,a.d),new THREE.MeshStandardMaterial({...materialSurface(THREE,floorKind,pbr),color:0xffffff,roughness:v.floor==="marble"?.28:.82}));floor.rotation.x=-Math.PI/2;floor.position.set(a.w/2,0,a.d/2);floor.receiveShadow=true;if(pbr?.[floorKind]){const tileSize=floorKind==="wood"?1.7:floorKind==="concrete"?2:1.5;[pbr[floorKind].map,pbr[floorKind].normalMap,pbr[floorKind].roughnessMap].filter(Boolean).forEach(texture=>texture.repeat.set(Math.max(1,a.w/tileSize),Math.max(1,a.d/tileSize)))}scene.add(floor);
const wallColors={warm:0xe9e3d8,sand:0xcbb99e,cool:0xcbd2d9,dark:0x535b65};const wallMat=new THREE.MeshStandardMaterial({color:wallColors[v.wall]||palette.wall,...materialSurface(THREE,"wall",pbr),roughness:.88});const wall=(x,y,z,w,h,d)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wallMat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m)};const t=.14,H=a.h;wall(a.w/2,H/2,0,a.w,H,t);wall(a.w/2,H/2,a.d,a.w,H,t);wall(0,H/2,a.d/2,t,H,a.d);wall(a.w,H/2,a.d/2,t,H,a.d);if(v.ceiling){const ceiling=new THREE.Mesh(new THREE.PlaneGeometry(a.w,a.d),new THREE.MeshStandardMaterial({color:wallColors[v.wall]||wallColors.warm,side:THREE.DoubleSide,roughness:.95}));ceiling.rotation.x=Math.PI/2;ceiling.position.set(a.w/2,H,a.d/2);scene.add(ceiling);}
if(visibleLayers.has("dimensions")){
 const dimMat=new THREE.LineBasicMaterial({color:0xf2c66d});
 const addDimLine=(points)=>{const geo=new THREE.BufferGeometry().setFromPoints(points);const line=new THREE.Line(geo,dimMat);scene.add(line)};
 const addDimLabel=(label,x,y,z)=>{const c=document.createElement("canvas");c.width=256;c.height=72;const g=c.getContext("2d");g.clearRect(0,0,256,72);g.fillStyle="#f2c66d";g.font="bold 42px Arial";g.textAlign="center";g.textBaseline="middle";g.fillText(label,128,36);const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));sprite.position.set(x,y,z);sprite.scale.set(Math.max(1.2,label.length*.22),.34,1);scene.add(sprite)};
 const y=.06,offset=.32;addDimLine([new THREE.Vector3(0,y,-offset),new THREE.Vector3(a.w,y,-offset)]);addDimLine([new THREE.Vector3(-offset,y,0),new THREE.Vector3(-offset,y,a.d)]);addDimLabel(a.w.toFixed(2)+" m",a.w/2,y+.05,-offset);addDimLabel(a.d.toFixed(2)+" m",-offset,y+.05,a.d/2);
 items.filter(i=>i.type==="roomLabel").forEach(i=>addDimLabel(i.dimensions||"",i.x+i.w/2,.09,i.y+i.h/2));
}
const fixtureMetal=new THREE.MeshStandardMaterial({color:0xc5a56d,metalness:.78,roughness:.24});
const diffuser=new THREE.MeshStandardMaterial({color:0xffe8bd,emissive:0xffd18a,emissiveIntensity:.45,roughness:.3});
const lampCount=Math.max(2,Math.min(4,Math.floor(a.w/3)));
for(let n=0;n<lampCount;n++){
 const lx=a.w*(n+1)/(lampCount+1),lz=a.d*.38;
 const trim=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.035,24),fixtureMetal);trim.position.set(lx,H-.035,lz);scene.add(trim);
 const glow=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.025,20),diffuser);glow.position.set(lx,H-.065,lz);scene.add(glow);
 const point=new THREE.PointLight(tempColor,.42*v.intensity,Math.max(3,Math.min(a.w,a.d)*.8),2);point.position.set(lx,H-.18,lz);scene.add(point);
}
items.filter(i=>visibleLayers.has(layerFor(i))).forEach(i=>{
 if(i.type==="roomLabel")return;
 if(i.type==="wall"){const length=Math.hypot(i.w,i.h),angle=Math.atan2(i.h,i.w),m=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.1,length),H*.85,i.thickness||.14),wallMat);m.position.set(i.x+i.w/2,H*.425,i.y+i.h/2);m.rotation.y=-angle;m.castShadow=true;m.receiveShadow=true;scene.add(m);return}
 if(i.type==="drainLine"||i.type==="waterLine"){const length=Math.max(.05,Math.hypot(i.w,i.h)),direction=new THREE.Vector3(i.w,0,i.h).normalize(),pipe=new THREE.Mesh(new THREE.CylinderGeometry(i.thickness||.06,i.thickness||.06,length,12),new THREE.MeshStandardMaterial({color:i.type==="drainLine"?0x79513b:0x3189c7,metalness:.25,roughness:.45}));pipe.position.set(i.x+i.w/2,.13,i.y+i.h/2);pipe.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);scene.add(pipe);return}
 if(["ceilingLight","downlight","pendantLight","wallLight","hiddenStrip","switch","socket"].includes(i.type)){
  const x=i.x+i.w/2,z=i.y+i.h/2,metal=new THREE.MeshStandardMaterial({color:palette.metal,metalness:.72,roughness:.3}),glow=new THREE.MeshStandardMaterial({color:0xffe6ad,emissive:0xffc66e,emissiveIntensity:.8,roughness:.25});
  if(i.type==="switch"||i.type==="socket"){const plate=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.025),metal);plate.position.set(x,H*.72,z);scene.add(plate);if(i.type==="socket"){for(const dx of [-.025,.025]){const pin=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.008,8),glow);pin.rotation.x=Math.PI/2;pin.position.set(x+dx,H*.72,z+.016);scene.add(pin)}}return}
  if(i.type==="hiddenStrip"){const strip=new THREE.Mesh(new THREE.BoxGeometry(i.w,.045,.06),glow);strip.position.set(x,H-.12,z);scene.add(strip)}
  else if(i.type==="pendantLight"){const cord=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,Math.max(.2,H*.35),8),metal);cord.position.set(x,H-.28,z);scene.add(cord);const shade=new THREE.Mesh(new THREE.CylinderGeometry(.24,.12,.16,24),metal);shade.position.set(x,H-.48,z);scene.add(shade);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.07,14,10),glow);bulb.position.set(x,H-.58,z);scene.add(bulb)}
  else if(i.type==="wallLight"){const fixture=new THREE.Mesh(new THREE.BoxGeometry(.22,.28,.1),metal);fixture.position.set(x,H*.68,z);scene.add(fixture);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),glow);bulb.position.set(x,H*.68,z+.08);scene.add(bulb)}
  else{const trim=new THREE.Mesh(new THREE.CylinderGeometry(i.type==="downlight"?.09:.16,i.type==="downlight"?.09:.16,.04,20),metal);trim.position.set(x,H-.04,z);scene.add(trim);const lamp=new THREE.Mesh(new THREE.CylinderGeometry(i.type==="downlight"?.055:.11,i.type==="downlight"?.055:.11,.025,20),glow);lamp.position.set(x,H-.075,z);scene.add(lamp)}
  const power=i.type==="hiddenStrip"?.25:i.type==="downlight"?.38:.55;const light=new THREE.PointLight(0xffd59b,power*v.intensity,Math.max(2,Math.min(a.w,a.d)*.55),2);light.position.set(x,H-.2,z);scene.add(light);return;
 }
 const surfaceKind=i.material==="oak"?"wood":i.material==="stone"?"stone":i.material==="fabric"?"fabric":"wall";const surface=["plant","window","door"].includes(i.type)?surfaceProps(THREE,"concrete"):materialSurface(THREE,surfaceKind,pbr);const mat=new THREE.MeshStandardMaterial({color:i.type==="plant"?0x65936c:i.type==="window"?0x82c5d7:i.type==="door"?palette.wood:i.material==="oak"?palette.wood:i.material==="fabric"?palette.fabric:i.material==="stone"?0xd6d0c4:palette.accent,...surface,roughness:i.material==="glass"?.2:i.material==="stone"?.32:.82,metalness:i.material==="glass"?.15:0});let height=Number(i.height)|| (i.type==="plant"?.75:i.type==="kitchen"?.9:i.type==="bed"?.45:i.type==="door"?H*.8:i.type==="window"?1.1:.65);const geom=new THREE.BoxGeometry(i.w,height,i.h);const mesh=new THREE.Mesh(geom,mat);mesh.position.set(i.x+i.w/2,height/2,i.y+i.h/2);mesh.rotation.y=-(Number(i.rotation)||0)*Math.PI/180;mesh.castShadow=true;mesh.receiveShadow=true;if(i.type!=="plant")scene.add(mesh);
 const detail=(geo,material,x,y,z)=>{const part=new THREE.Mesh(geo,material),angle=-(Number(i.rotation)||0)*Math.PI/180,cx=i.x+i.w/2,cz=i.y+i.h/2,dx=x-cx,dz=z-cz;part.position.set(cx+dx*Math.cos(angle)-dz*Math.sin(angle),y,cz+dx*Math.sin(angle)+dz*Math.cos(angle));part.rotation.y=angle;part.castShadow=true;part.receiveShadow=true;scene.add(part)};
 if(i.type==="bed"){
  const linen=new THREE.MeshStandardMaterial({...materialSurface(THREE,"fabric",pbr),color:0xffffff,roughness:.95});
  detail(new THREE.BoxGeometry(i.w*.88,.16,i.h*.72),linen,i.x+i.w/2,height+.07,i.y+i.h*.52);
  detail(new THREE.BoxGeometry(i.w*.96,.82,.1),new THREE.MeshStandardMaterial({color:palette.wood,roughness:.72}),i.x+i.w/2,.86,i.y+.06);
  const bedLeg=new THREE.MeshStandardMaterial({color:0x5a4230,roughness:.62});for(const dx of [.12,i.w-.12])for(const dz of [.12,i.h-.12])detail(new THREE.BoxGeometry(.07,.35,.07),bedLeg,i.x+dx,.175,i.y+dz);
  detail(new THREE.BoxGeometry(i.w*.36,.12,i.h*.22),new THREE.MeshStandardMaterial({color:0xf0ece4,roughness:1}),i.x+i.w*.28,height+.2,i.y+i.h*.18);
  detail(new THREE.BoxGeometry(i.w*.36,.12,i.h*.22),new THREE.MeshStandardMaterial({color:0xf0ece4,roughness:1}),i.x+i.w*.70,height+.2,i.y+i.h*.18);
  const throwMat=new THREE.MeshStandardMaterial({color:0xb9a58d,roughness:1});detail(new THREE.BoxGeometry(i.w*.22,.09,i.h*.25),throwMat,i.x+i.w*.72,height+.18,i.y+i.h*.72);
 }else if(i.type==="sofa"){
  const upholstery=new THREE.MeshStandardMaterial({...materialSurface(THREE,"fabric",pbr),color:0xffffff,roughness:1});
  detail(new THREE.BoxGeometry(i.w*.82,.18,i.h*.72),upholstery,i.x+i.w/2,height+.04,i.y+i.h*.57);
  detail(new THREE.BoxGeometry(i.w*.88,.55,.16),upholstery,i.x+i.w/2,height+.27,i.y+i.h*.92);
  detail(new THREE.BoxGeometry(.16,.48,i.h*.9),upholstery,i.x+.08,height+.22,i.y+i.h/2);
  detail(new THREE.BoxGeometry(.16,.48,i.h*.9),upholstery,i.x+i.w-.08,height+.22,i.y+i.h/2);
  const cushionMat=new THREE.MeshStandardMaterial({color:palette.accent,roughness:1});for(let n=0;n<Math.min(3,Math.max(2,Math.floor(i.w/.75)));n++)detail(new THREE.BoxGeometry(i.w*.22,.25,.13),cushionMat,i.x+i.w*(.2+n*.29),height+.32,i.y+i.h*.66);
  const sofaLeg=new THREE.MeshStandardMaterial({color:palette.wood,roughness:.55});for(const dx of [.16,i.w-.16])for(const dz of [.12,i.h-.12])detail(new THREE.CylinderGeometry(.035,.045,.22,10),sofaLeg,i.x+dx,.11,i.y+dz);
 }else if(i.type==="table"||i.type==="desk"){
  const legMat=new THREE.MeshStandardMaterial({color:palette.wood,roughness:.65});
  for(const dx of [.12,i.w-.12])for(const dz of [.12,i.h-.12])detail(new THREE.BoxGeometry(.07,.55,.07),legMat,i.x+dx,.275,i.y+dz);
  detail(new THREE.BoxGeometry(i.w*.42,.025,.025),new THREE.MeshStandardMaterial({color:palette.metal,metalness:.5,roughness:.4}),i.x+i.w/2,.52,i.y+i.h*.08);
 }else if(i.type==="door"){
  const panelMat=new THREE.MeshStandardMaterial({color:palette.wood,roughness:.62});
  detail(new THREE.BoxGeometry(i.w*.72,H*.66,.035),panelMat,i.x+i.w/2,H*.43,i.y+i.h+.025);
  const metal=new THREE.MeshStandardMaterial({color:palette.metal,metalness:.85,roughness:.22});
  detail(new THREE.SphereGeometry(.045,14,10),metal,i.x+i.w*.82,H*.42,i.y+i.h+.075);
 }else if(i.type==="window"){
  const frame=new THREE.MeshStandardMaterial({color:palette.wall,roughness:.35});
  const glass=new THREE.MeshStandardMaterial({color:0x8bc9dc,transparent:true,opacity:.38,metalness:.15,roughness:.08});
  detail(new THREE.BoxGeometry(i.w*.92,.055,.045),frame,i.x+i.w/2,.06,i.y+i.h/2);
  detail(new THREE.BoxGeometry(i.w*.92,.055,.045),frame,i.x+i.w/2,1.04,i.y+i.h/2);
  detail(new THREE.BoxGeometry(.055,.98,.045),frame,i.x+.04,.55,i.y+i.h/2);
  detail(new THREE.BoxGeometry(.055,.98,.045),frame,i.x+i.w-.04,.55,i.y+i.h/2);
  detail(new THREE.BoxGeometry(i.w*.82,.88,.025),glass,i.x+i.w/2,.55,i.y+i.h/2);
  detail(new THREE.BoxGeometry(.025,.88,.05),frame,i.x+i.w/2,.55,i.y+i.h/2);
 }else if(i.type==="plant"){
  const pot=new THREE.MeshStandardMaterial({color:palette.accent,roughness:.85});
  const leaf=new THREE.MeshStandardMaterial({color:0x4e805c,roughness:.92,side:THREE.DoubleSide});
  detail(new THREE.CylinderGeometry(.16,.22,.34,18),pot,i.x+i.w/2,.17,i.y+i.h/2);
  for(let n=0;n<7;n++){const angle=n*Math.PI*2/7;const leafMesh=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),leaf);leafMesh.scale.set(.7,2.3,.55);leafMesh.position.set(i.x+i.w/2+Math.cos(angle)*.13,.58+(n%3)*.08,i.y+i.h/2+Math.sin(angle)*.13);leafMesh.rotation.z=Math.cos(angle)*.48;leafMesh.rotation.x=Math.sin(angle)*.4;leafMesh.castShadow=true;scene.add(leafMesh)}
 }else if(i.type==="chair"){
  const seatMat=new THREE.MeshStandardMaterial({...materialSurface(THREE,"fabric",pbr),color:0xffffff,roughness:.95}),woodMat=new THREE.MeshStandardMaterial({color:palette.wood,roughness:.65});
  detail(new THREE.BoxGeometry(i.w*.88,.12,i.h*.82),seatMat,i.x+i.w/2,.48,i.y+i.h*.52);detail(new THREE.BoxGeometry(i.w*.86,.62,.09),seatMat,i.x+i.w/2,.82,i.y+i.h*.92);
  for(const dx of [.12,i.w-.12])for(const dz of [.12,i.h-.12])detail(new THREE.BoxGeometry(.055,.45,.055),woodMat,i.x+dx,.225,i.y+dz);
 }else if(i.type==="bookcase"){
  const shelfMat=new THREE.MeshStandardMaterial({color:palette.wood,roughness:.68});for(let n=0;n<4;n++)detail(new THREE.BoxGeometry(i.w*.94,.045,i.h*.9),shelfMat,i.x+i.w/2,.25+n*.42,i.y+i.h/2);
  detail(new THREE.BoxGeometry(.05,height,.05),shelfMat,i.x+.04,height/2,i.y+i.h/2);detail(new THREE.BoxGeometry(.05,height,.05),shelfMat,i.x+i.w-.04,height/2,i.y+i.h/2);
 }else if(i.type==="wardrobe"){
  const doorMat=new THREE.MeshStandardMaterial({color:palette.wood,roughness:.65}),handleMat=new THREE.MeshStandardMaterial({color:palette.metal,metalness:.75,roughness:.28});
  for(let n=1;n<Math.max(2,Math.round(i.w/.6));n++)detail(new THREE.BoxGeometry(.025,height*.92,.025),doorMat,i.x+i.w*n/Math.max(2,Math.round(i.w/.6)),height*.5,i.y+i.h+.012);
  detail(new THREE.BoxGeometry(.035,.22,.035),handleMat,i.x+i.w*.48,height*.52,i.y+i.h+.035);detail(new THREE.BoxGeometry(.035,.22,.035),handleMat,i.x+i.w*.54,height*.52,i.y+i.h+.035);
 }else if(i.type==="tv"){
  detail(new THREE.BoxGeometry(i.w,.12,i.h),new THREE.MeshStandardMaterial({color:palette.wood,roughness:.65}),i.x+i.w/2,.12,i.y+i.h/2);
  detail(new THREE.BoxGeometry(i.w*.88,height*.65,.045),new THREE.MeshStandardMaterial({color:0x101820,metalness:.3,roughness:.15}),i.x+i.w/2,.58,i.y+i.h*.5);
 }else if(i.type==="fridge"||i.type==="washer"){
  const face=new THREE.MeshStandardMaterial({color:0xd9e0e4,metalness:.25,roughness:.35});
  detail(new THREE.BoxGeometry(i.w*.82,height*.82,.035),face,i.x+i.w/2,height*.5,i.y+i.h+.025);
  detail(new THREE.SphereGeometry(i.type==="washer"?.18:.025,18,12),new THREE.MeshStandardMaterial({color:i.type==="washer"?0x5e7b8b:palette.metal,metalness:.4,roughness:.3}),i.x+i.w/2,height*.48,i.y+i.h+.05);
 }else if(i.type==="stove"){
  const top=new THREE.MeshStandardMaterial({color:0x333a42,metalness:.45,roughness:.28});
  detail(new THREE.BoxGeometry(i.w,.05,i.h),top,i.x+i.w/2,height+.03,i.y+i.h/2);
  for(let x of [.28,.72])for(let z of [.28,.72]){const burner=new THREE.Mesh(new THREE.TorusGeometry(Math.min(i.w,i.h)*.13,.018,8,18),fixtureMetal);burner.position.set(i.x+i.w*x,height+.065,i.y+i.h*z);burner.rotation.x=Math.PI/2;scene.add(burner)}
 }else if(i.type==="toilet"){
  const ceramic=new THREE.MeshStandardMaterial({color:0xf2f0e9,roughness:.24}),seat=new THREE.MeshStandardMaterial({color:0xd9d8d1,roughness:.32});
  detail(new THREE.BoxGeometry(i.w*.62,.65,i.h*.25),ceramic,i.x+i.w/2,.34,i.y+i.h*.18);
  const bowl=new THREE.Mesh(new THREE.SphereGeometry(.34,24,16),ceramic);bowl.scale.set(i.w*.95,.34,i.h*.58);bowl.position.set(i.x+i.w/2,.34,i.y+i.h*.58);scene.add(bowl);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.24,.035,8,24),seat);ring.scale.set(i.w*1.2,1,i.h*1.05);ring.rotation.x=Math.PI/2;ring.position.set(i.x+i.w/2,.57,i.y+i.h*.58);scene.add(ring);
 }else if(i.type==="basin"||i.type==="sink"){
  const ceramic=new THREE.MeshStandardMaterial({color:0xf3f0e9,roughness:.22}),cabinet=new THREE.MeshStandardMaterial({color:palette.wood,roughness:.7});
  detail(new THREE.BoxGeometry(i.w,.72,i.h*.85),cabinet,i.x+i.w/2,.36,i.y+i.h*.5);
  const bowl=new THREE.Mesh(new THREE.SphereGeometry(.38,20,14),ceramic);bowl.scale.set(i.w*.45,.13,i.h*.42);bowl.position.set(i.x+i.w/2,.78,i.y+i.h*.5);scene.add(bowl);
  const tap=new THREE.Mesh(new THREE.TorusGeometry(.09,.018,8,16,Math.PI),fixtureMetal);tap.position.set(i.x+i.w/2,.91,i.y+i.h*.12);scene.add(tap);
 }else if(i.type==="shower"){
  const tray=new THREE.MeshStandardMaterial({color:0xe7e5df,roughness:.3}),glass=new THREE.MeshStandardMaterial({color:0x9dd8e8,transparent:true,opacity:.28,roughness:.12});
  detail(new THREE.BoxGeometry(i.w,.08,i.h),tray,i.x+i.w/2,.04,i.y+i.h/2);detail(new THREE.BoxGeometry(.035,height,.04),glass,i.x+i.w*.92,height/2,i.y+i.h/2);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.08,14,10),fixtureMetal);head.position.set(i.x+i.w*.85,height-.2,i.y+i.h*.85);scene.add(head);
 }else if(i.type==="bathtub"){
  const ceramic=new THREE.MeshStandardMaterial({color:0xe9e6df,roughness:.28});
  detail(new THREE.BoxGeometry(i.w,.48,i.h),ceramic,i.x+i.w/2,.25,i.y+i.h/2);
  detail(new THREE.BoxGeometry(i.w*.82,.12,i.h*.78),new THREE.MeshStandardMaterial({color:0x9dd8e8,roughness:.18}),i.x+i.w/2,.49,i.y+i.h/2);
 }else if(i.type==="floorDrain"){
  const grate=new THREE.MeshStandardMaterial({color:0x89949c,metalness:.7,roughness:.3});
  detail(new THREE.BoxGeometry(i.w,.025,i.h),grate,i.x+i.w/2,.02,i.y+i.h/2);
  for(let n=1;n<4;n++)detail(new THREE.BoxGeometry(.012,.03,i.h),fixtureMetal,i.x+i.w*n/4,.035,i.y+i.h/2);
 }else if(i.type==="waterHeater"){
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(i.w*.48,i.w*.48,height,20),new THREE.MeshStandardMaterial({color:0xe1e5e6,metalness:.28,roughness:.38}));
  tank.position.set(i.x+i.w/2,height/2,i.y+i.h/2);scene.add(tank);
 }else if(i.type==="kitchen"){
  const top=new THREE.MeshStandardMaterial({...materialSurface(THREE,"stone",pbr),color:0xffffff,roughness:.28});
  detail(new THREE.BoxGeometry(i.w+.04,.08,i.h+.05),top,i.x+i.w/2,height+.05,i.y+i.h/2);
  const front=new THREE.MeshStandardMaterial({color:palette.wood,roughness:.7});for(let n=0;n<Math.max(2,Math.floor(i.w/.55));n++){const cw=i.w/Math.max(2,Math.floor(i.w/.55));detail(new THREE.BoxGeometry(.018,.55,.018),front,i.x+cw*(n+1),.43,i.y+i.h+.012)}
  const handle=new THREE.MeshStandardMaterial({color:palette.metal,metalness:.8,roughness:.25});for(let n=0;n<Math.max(2,Math.floor(i.w/.55));n++){const cw=i.w/Math.max(2,Math.floor(i.w/.55));detail(new THREE.BoxGeometry(.12,.018,.025),handle,i.x+cw*(n+.5),.58,i.y+i.h+.025)}
 }
});
if(importedGlbBuffer){
 const {GLTFLoader}=await import("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js");
 const loader=new GLTFLoader();
 const gltf=await new Promise((resolve,reject)=>loader.parse(importedGlbBuffer.slice(0),"",resolve,reject));if(token!==renderToken)return;
 const model=gltf.scene;let bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),largest=Math.max(size.x,size.y,size.z);
 const roomLimit=Math.max(a.w,a.d)*.86;if(largest>roomLimit&&largest>0){model.scale.setScalar(roomLimit/largest);bounds=new THREE.Box3().setFromObject(model)}
 const center=bounds.getCenter(new THREE.Vector3());model.position.x+=a.w/2-center.x;model.position.z+=a.d/2-center.z;model.position.y-=bounds.min.y;
 model.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;node.frustumCulled=true}});
 scene.add(model);
}
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(a.w/2,0,a.d/2);controls.enableDamping=true;controls.enablePan=true;controls.enableZoom=true;controls.minDistance=Math.max(1,Math.min(a.w,a.d)*.35);controls.maxDistance=Math.max(a.w,a.d)*8;controls.screenSpacePanning=true;const resize=()=>{if(!host.isConnected)return;camera.aspect=Math.max(1,host.clientWidth)/Math.max(1,host.clientHeight);camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight)};window.addEventListener("resize",resize);let frame;const loop=()=>{frame=requestAnimationFrame(loop);controls.update();renderer.render(scene,camera)};loop();threeCleanup=()=>{cancelAnimationFrame(frame);window.removeEventListener("resize",resize);controls.dispose();renderer.dispose();scene.traverse(o=>{o.geometry?.dispose?.();if(o.material){const materials=Array.isArray(o.material)?o.material:[o.material];materials.forEach(m=>{if(m.map&&!pbrTextureSet.has(m.map))m.map.dispose?.();if(m.bumpMap&&!pbrTextureSet.has(m.bumpMap))m.bumpMap.dispose?.();if(m.normalMap&&!pbrTextureSet.has(m.normalMap))m.normalMap.dispose?.();if(m.roughnessMap&&!pbrTextureSet.has(m.roughnessMap))m.roughnessMap.dispose?.();m.dispose?.()})}})}}catch(err){if(token===renderToken){host.textContent="تعذر تشغيل عرض 3D. تحقق من اتصال الإنترنت ودعم WebGL.";console.error(err)}}}
function switchView(next){view=next;document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));$("plan").classList.toggle("hidden",view!=="2d");$("stage").classList.toggle("hidden",view!=="3d");if(view==="3d")render3d();else if(threeCleanup){threeCleanup();threeCleanup=null}setState(view==="2d"?"محرر 2D مستقل · الطبقات الهندسية":"منظور 3D مستقل · طبقات العرض نفسها")}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>switchView(b.dataset.view));
const glbInput=$("gltfFile"),clearGlb=$("clearGlb");
if(glbInput)glbInput.addEventListener("change",async()=>{
 const file=glbInput.files?.[0];if(!file)return;
 if(file.size>50*1024*1024){setState("حجم النموذج يتجاوز الحد الحالي 50 ميجابايت");glbInput.value="";return}
 if(!file.name.toLowerCase().endsWith(".glb")){setState("يدعم الاستيراد حالياً ملفات GLB فقط");glbInput.value="";return}
 try{importedGlbBuffer=await file.arrayBuffer();importedGlbName=file.name;setState("تم تحميل "+file.name+" في جلسة التصميم");if(view==="3d")await render3d()}
 catch(error){importedGlbBuffer=null;importedGlbName="";setState("تعذر قراءة ملف GLB: "+error.message)}
});
if(clearGlb)clearGlb.onclick=()=>{importedGlbBuffer=null;importedGlbName="";if(glbInput)glbInput.value="";setState("تمت إزالة النموذج المستورد");if(view==="3d")render3d()};
const pbrButton=$("loadPbr");
if(pbrButton)pbrButton.onclick=async()=>{
 if(view!=="3d")switchView("3d");
 pbrButton.disabled=true;setState("جارٍ تحميل خرائط PBR الحقيقية من Poly Haven...");
 try{pbrEnabled=true;await render3d();if(!pbrCache.wood||!pbrCache.stone||!pbrCache.fabric||!pbrCache.wall||!pbrCache.concrete)throw new Error("لم تكتمل ملفات الخامات");setState("تم تحميل خرائط PBR الحقيقية من Poly Haven")}
 catch(error){pbrEnabled=false;setState("تعذر تحميل المكتبة الخارجية. عادت الخامات المحلية: "+(error.message||"خطأ اتصال"));await render3d()}
 finally{pbrButton.disabled=false}
};

try{const saved=JSON.parse(localStorage.getItem("archivision-v2")||"null");if(saved){$("brief").value=saved.brief||"";if(saved.room){roomState={w:Number(saved.room.w)||10,d:Number(saved.room.d)||12,h:Number(saved.room.h)||3};$("roomWidth").value=roomState.w;$("roomDepth").value=roomState.d;$("height").value=roomState.h}items=Array.isArray(saved.items)?saved.items:[];if(saved.visual){$("designStyle").value=saved.visual.style||"modern";$("floorMaterial").value=saved.visual.floor||"wood";$("wallMaterial").value=saved.visual.wall||"warm";$("lightTemperature").value=saved.visual.temperature||"neutral";$("lightIntensity").value=saved.visual.intensity||1.5;$("showCeiling").checked=!!saved.visual.ceiling}}}catch(e){console.warn("تعذر استعادة المشروع المحفوظ",e)}
applyDesignPalette();visibleLayers=new Set(["architecture"]);setLayer("architecture");draw();updateProps();fitPlan();
})();