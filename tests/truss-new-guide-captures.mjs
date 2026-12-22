import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {install,load,ready,$,compose,sharp} from './runtime.mjs'
import {liveBodyProbe} from '../tools/r04-live-body-probe.mjs'
const direct=process.argv.includes('--direct'),wide=process.argv.includes('--wide'),W=wide?960:390,H=wide?600:844
install(W,H)
const {ui}=await load('interface.js'),{g}=ui
const {journeyStart,search,options,path}=await load('instrument.js')
const {geometry,basis}=await load('truss-crossed-leaves.js')
const {scene,T,v,ren,cam}=await load('world.js')
const {transfer}=await load('truss-optical-coupler.js')
await ready()
const probe=liveBodyProbe(T,v,g,scene,{eligible:run=>run.at.startsWith('truss'),spacing:.29})
const Y=v(0,1,0),stick=$('stick'),out=process.env.OUTPUT??(wide?'results/optical-native-wide':process.argv.includes('--explore')?'results/optical-native-explore':'results/optical-native')
mkdirSync(out,{recursive:true})
let tm=0,feet=0
const changing=liveBodyProbe(T,v,g,scene,{eligible:q=>q.at.startsWith('truss')&&/^truss-(leaf|ray)-/.test(q.anim?.kind),spacing:.24,includeAnimation:()=>true})
const samples=[],legs=[],clips={},portable=[],decisions=[],orbits=[],rays=[]
let serial=0,clip=null
function beginClip(name){
 if(process.env.FILM!=='1')return
 const dir=out+'/'+name;mkdirSync(dir,{recursive:true});clip={name,dir};clips[name]=[]
}
function endClip(){clip=null}
const step=(sec=1/60)=>{
 for(let i=0;i<Math.ceil(sec*60);i++){
  g.step(1/60);tm+=1/60;serial++
  if(clip&&serial%5===0){
   g.photo(true)
   const frames=clips[clip.name];writeFileSync(clip.dir+'/'+String(frames.length).padStart(4,'0')+'.jpg',$('view').toBuffer('image/jpeg',83))
   frames.push({t:tm,at:g.at,pos:g.pos.toArray(),anim:g.anim?.kind??null,leaf:g.s.trussCrossLeaf})
  }
  if(!g.anim){
   assert(g.locate(g.pos.clone()),JSON.stringify([g.at,g.pos,'no support']))
   probe.take(tm);feet++
  }else if(serial%6===0)changing.take(tm,true)
 }
}
const pos=id=>v(g.p[id].x,g.p[id].y,g.p[id].z)
const open=(a,b)=>g.edges.some(([i,j])=>i===a&&j===b||i===b&&j===a)
function walk(id){
 const from=g.at,start=tm,d0=g.odometer
 const rt=path(g.edges,g.at,id);assert(rt,'no footway '+g.at+' → '+id)
 for(const stop of rt){
  const where=pos(stop)
  if(g.at===stop&&g.pos.distanceTo(where)<.40)continue
  const aim=()=>{
   const d=where.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy)
   d.y=0;d.normalize()
   return {pointerId:1,clientX:54+d.x*38,clientY:H-64+d.z*38}
  }
  stick.onpointerdown(aim())
  for(let i=0;i<2400&&g.pos.distanceTo(where)>.32;i++){stick.onpointermove(aim());step()}
  stick.onlostpointercapture();step(.17)
  assert(g.at===stop&&g.pos.distanceTo(where)<.42,JSON.stringify([stop,g.at,g.pos]))
  if(stop.startsWith('truss'))samples.push({stop,position:g.pos.toArray()})
 }
 legs.push({from,to:id,start,end:tm,metres:g.odometer-d0,secs:tm-start})
}
function act(label,blocked=''){
 const first=tm,where=g.at
 ui.refresh()
 const b=$('dock').children.find(x=>x.textContent.includes(label));assert(b,[g.at,label])
 assert.equal(b['aria-disabled'],blocked?'true':'false',[g.at,label,b.title])
 if(blocked)assert.match(b.title,new RegExp(blocked))
 b.click()
 if(blocked){assert(!g.anim&&!g.pending);step(.30);return}
 assert(g.anim||g.pending)
 for(let i=0;i<1600&&(g.anim||g.pending||g.route.length);i++)step()
 assert(!g.anim&&!g.pending&&!g.route.length)
 step(.30)
 decisions.push({first,last:tm,where,label})
}
async function obtainFile(badQueries){
 const id=g.at,old=structuredClone(g.saved)
 ui.menu('transfer')
 const get=n=>[n,...(n.children||[]).flatMap(get)]
 const dom=get($('menu')),box=dom.find(n=>n.tagName==='TEXTAREA'),file=dom.find(n=>n.tagName==='INPUT')
 const apply=dom.find(n=>n.textContent==='讀入並取代進度'),down=dom.find(n=>n.textContent==='下載存檔')
 assert(box&&file&&apply&&down)
 const oldURL=URL.createObjectURL,nt=globalThis.setTimeout,blobs=[]
 URL.createObjectURL=b=>(blobs.push(b),oldURL(b))
 globalThis.setTimeout=(fn,ms)=>nt(fn,ms===30000?20:ms)
 try{down.click()}finally{URL.createObjectURL=oldURL;globalThis.setTimeout=nt}
 const raw=await blobs[0].text()
 writeFileSync(out+'/'+id+'-pose'+JSON.parse(raw).s.trussCrossLeaf+'-normal-download.json',raw)
 const real=JSON.parse(raw)
 assert.deepEqual(real,old)
 for(const [k,val] of badQueries){
  const altered=structuredClone(real)
  altered.s[k]=val;box.value=JSON.stringify(altered);apply.click()
  assert.match($('menu').textContent,/無法讀入/)
  assert.deepEqual(g.saved,real)
 }
 file.files=[new File([raw],'relay-vantage-normal-download.json',{type:'application/json'})]
 await file.onchange();apply.click()
 assert($('menu').hidden);assert.equal(g.at,id);assert.deepEqual(g.s,real.s)
 portable.push({id,pose:real.s.trussCrossLeaf,badQueries})
}
function explore(name,dx){
 if(!process.argv.includes('--explore'))return
 const el=$('view'),x=W/2,y=H/2,yaw=g.yaw,start=tm,d0=g.odometer
 const event=(u)=>({button:0,pointerType:'touch',pointerId:2,clientX:x+u*dx,clientY:y})
 el.onpointerdown(event(0))
 for(let i=1;i<=60;i++){el.onpointermove(event(i/60));step()}
 el.onpointerup(event(1));step(.45)
 assert(Math.abs(g.yaw-yaw)>.4,'the ordinary touch should freely orbit')
 assert.equal(g.odometer,d0)
 const rig=g.city.trussOptical.base.getWorldPosition(v())
 cam.updateMatrixWorld(true)
 orbits.push({name,start,end:tm,yaw:[yaw,g.yaw],labNDC:rig.project(cam).toArray()})
}
function beamWorldProof(name,strict){
 const base=g.city.trussOptical.base,t=transfer(g.s.trussRayHeight??0,g.s.trussRayTilt??0)
 scene.updateMatrixWorld(true);cam.updateMatrixWorld(true)
 const isDesc=(o,root)=>{for(let a=o;a;a=a.parent)if(a===root)return true;return false}
 const worldcheck=[]
 for(const seg of t.segments){
  const A=v(...seg[0]).applyMatrix4(base.matrixWorld),B=v(...seg[1]).applyMatrix4(base.matrixWorld),D=B.clone().sub(A)
  const ray=new T.Raycaster(A,D.clone().normalize(),.03,D.length()-.04)
  const collision=ray.intersectObject(scene,true).filter(h=>!isDesc(h.object,base)&&!isDesc(h.object,g.pilot.root)).slice(0,3)
  worldcheck.push({A:A.toArray(),B:B.toArray(),hard:collision.map(h=>({d:h.distance,point:h.point.toArray(),name:h.object.name})),
   inCrop:Array.from({length:9},(_,i)=>A.clone().lerp(B,(i+1)/10).project(cam)).filter(p=>Math.abs(p.x)<.92&&p.y>-.58&&p.y<.63).length})
 }
 rays.push({name,port:t.port,reason:t.reason,worldcheck})
 if(strict)assert(worldcheck.every(x=>!x.hard.length),JSON.stringify({name,worldcheck}))
}
const plates={}
async function handbook(id,yaw,pitch,zoom){
 assert.equal(g.at,id)
 assert(g.locate(g.pos.clone())?.[1]===id)
 assert.equal(g.s.trussRayCoupled,0)
 const before={yaw:g.yaw,cy:g.cy,pitch:g.pitch,cp:g.cp,zoom:g.zoom,cz:g.cz,manual:g.manual,aspect:cam.aspect,f:g.focus.clone()}
 const proof={at:id,foot:g.pos.toArray(),state:g.s,mode:'true normal visit then local authored handbook framing; no route callout'}
 g.manual=true;g.yaw=g.cy=yaw;g.pitch=g.cp=pitch;g.zoom=g.cz=zoom
 cam.aspect=416/256;cam.updateProjectionMatrix();ren.setSize(416,256,false)
 for(let j=0;j<15;j++)step()
 g.city.detail(false,g.foot);g.photo(true)
 const pic=await sharp($('view').toBuffer('image/png')).resize(338,208).jpeg({quality:86}).toBuffer()
 writeFileSync(out+'/'+id+'.jpg',pic);writeFileSync(out+'/'+id+'.json',JSON.stringify(proof,null,2))
 plates[id]='data:image/jpeg;base64,'+pic.toString('base64')
 if(Object.keys(plates).length===2)writeFileSync(out+'/append-plates.js','\n// B04 supplementary photos: both ordinary legal visits, no solution overlays.\nObject.assign(plates,'+JSON.stringify(plates,null,1)+')\n')
 g.manual=before.manual;g.yaw=before.yaw;g.cy=before.cy;g.pitch=before.pitch;g.cp=before.cp;g.zoom=before.zoom;g.cz=before.cz;g.focus.copy(before.f)
 cam.aspect=before.aspect;cam.updateProjectionMatrix();ren.setSize(W,H,false)
}
async function photo(name){
 if(process.argv.includes('--no-pictures'))return
 ui.refresh();ui.pins();ren.setSize(W,H,false);g.photo(true)
 await (await compose(ui.paint().svg,W,H)).png().toFile(out+'/'+name+'.png')
}
$('third').click();step(2)
const prep=search(journeyStart,'a',(s,a)=>s.water===2&&a.has('j')).list
for(const [id,k] of prep){walk(id);act(options(g.s,id)[k].label)}
walk('echoFork');act('敲高管');walk('echoGauge');act('讓真反響退開聲箍')
walk('echoExit');walk('echoPivot');walk('echoToe')
act('伸出一格管線');act('伸出一格管線');act('試扣兩支陷波')
walk('trussSill');await photo('safe-truss-sill-open')
act('扳橫軸進一刻');act('轉直軸進一刻')
assert(open('trussSill','trussSaddle')&&!open('trussSill','trussNorth'))
walk('trussSaddle');await handbook('trussSaddle',.42,.83,11.1)
assert.equal(transfer(g.s.trussRayHeight,g.s.trussRayTilt).reason,'stone')
beginClip('01-baffle-versus-low-receiver');step(.55);beamWorldProof('near-baffle',false);await photo('ordinary-baffle-hit')
explore('first-low-optical',135)
await photo('optional-orbit-baffle-hit')
act('鏡架向上行一格')
assert.equal(transfer(g.s.trussRayHeight,g.s.trussRayTilt).port,'低路抱閂')
beamWorldProof('true-low',true);await photo('same-stance-lower-receiver');step(.55);endClip()
if(!direct){walk('trussJaw');walk('trussSaddle')}
walk('trussSill')
act('轉直軸回一刻');act('扳橫軸回一刻')
walk('trussLoad')
for(let i=0;i<3;i++)act('把穿榫轉一刻')
act('試送穿榫');walk('trussSill')
act('轉直軸進一刻');act('扳橫軸進一刻')
assert(!open('trussSill','trussSaddle')&&open('trussSill','trussNorth'))
walk('trussNorth');await handbook('trussNorth',.12,.87,11.2)
beginClip('02-retain-opposite-branch');step(.35);act('將收光端接入抱閂')
assert(open('trussSill','trussSaddle')&&open('trussSill','trussNorth'))
await obtainFile([['trussRayTilt',3],['trussRayCoupled',null]])
await photo('upper-couples-lower-route')
if(!direct){walk('trussPocket');endClip();walk('trussNorth')}
walk('trussSill')
if(!direct){
 walk('trussSaddle');act('鏡架向上行一格','只有光束托住')
 assert(open('trussSill','trussSaddle'));walk('trussSill')
}
act('扳橫軸回一刻');act('轉直軸回一刻')
act('扳橫軸進一刻');act('轉直軸進一刻')
walk('trussSaddle')
explore('other-side-higher-mirror',115)
beginClip('03-ray-misses-then-raises-other-branch');step(.35);act('切換入光高度')
assert.equal(transfer(g.s.trussRayHeight,g.s.trussRayTilt).port,null)
assert(!open('trussSill','trussNorth')&&open('trussSill','trussSaddle'))
act('鏡架向上行一格')
assert.equal(transfer(g.s.trussRayHeight,g.s.trussRayTilt).port,'北肩抱閂')
assert(open('trussSill','trussNorth')&&open('trussSill','trussSaddle'))
beamWorldProof('true-high',true);await photo('optical-holds-high-route-with-low-retained');step(.55);endClip()
walk('trussSill');walk('trussNorth');act('把收光抱閂退開','讓岩葉真正托住')
assert(open('trussNorth','trussPocket'))
await obtainFile([['trussRayTilt',0],['trussRayCoupled',0],['trussRayHeight',null]])
if(!direct){walk('trussPocket');walk('trussNorth')}
walk('trussSill');walk('echoFootSocket');walk('echoExit');walk('j')
assert.equal(g.at,'j')
const start=decisions.findIndex(d=>d.where==='echoToe'&&d.label==='試扣兩支陷波')
assert(start>=0)
const verified=decisions.slice(start)
const spacing=verified.slice(1).map((d,i)=>{
 const a=verified[i];return {from:a.where,after:a.label,where:d.where,before:d.label,
  elapsed:d.first-a.last,walk:legs.filter(l=>l.secs>0&&l.start>=a.last&&l.end<=d.first).reduce((r,l)=>r+l.secs,0),
  chosenOrbit:orbits.filter(o=>o.start>=a.last&&o.end<=d.first).reduce((r,o)=>r+o.end-o.start,0)}
})
const result={direct,viewport:[W,H],tm,feet,body:probe.report,animation:changing.report,samples,legs,decisions,spacing,orbits,rays,clips,portable}
writeFileSync(out+'/report.json',JSON.stringify(result,null,2))
console.log(JSON.stringify(result))
assert.equal(result.body.obstructions.length,0)
assert.equal(result.animation.obstructions.length,0)
