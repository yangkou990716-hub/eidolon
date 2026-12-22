import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const drumFixture=await import(pathToFileURL(process.env.DRUM_SPEC))
import {makePosedGeometry} from '../tools/r04-posed-geometry.mjs'
import {liveBodyProbe} from '../tools/r04-live-body-probe.mjs'
import {install,load,ready,$,compose} from './runtime.mjs'
const portrait=process.argv.includes('--portrait'),W=portrait?390:960,H=portrait?844:600
install(W,H)
const {ui}=await load('interface.js'),{g}=ui
const {journeyStart,search,options,path,bridges}=await load('instrument.js')
const {bearingForces,trussSaveValid,trussKeelFork,trussRelayCheck}=await load('truss-zone-rules.js')
const {locate,pierRadius}=await load('support.js')
const {v,T,ren,scene,cam}=await load('world.js')
const {viewRead,viewReceiver}=await load('truss-vantage.js')
await ready()
const out=process.env.OUTPUT||'results/body-plate-'+(portrait?'portrait':'desktop'),stick=$('stick'),Y=v(0,1,0)
fs.mkdirSync(out,{recursive:true})
const body=liveBodyProbe(T,v,g,scene,{eligible:q=>q.at.startsWith('truss'),spacing:.25})
const {meshProof}=makePosedGeometry(T,v,g)
const canopy={stanceChecks:0,movingSeat:0,intersections:[],gateChecks:0,gateIntersections:[]}
function checkCanopy(){
 const m=g.city.trussVantage
 if(!m.finMesh.parent.visible)return
 if(g.at==='trussSight'&&g.anim?.kind==='truss-vantage'){
  const P=g.p.trussSight,D=g.pos.distanceTo(v(P.x,P.y,P.z))
  if(g.anim.fraction>.14)assert(D<.035,'the seat and the rider take the same true curve')
  const ray=new T.Raycaster(g.pos.clone().add(v(0,.34,0)),v(0,-1,0),0,.86)
  g.city.root.updateWorldMatrix(true,true)
  assert(ray.intersectObject(g.city.nodes.trussSight,true).length,'moving slab missing below body')
  canopy.movingSeat++
 }
 if(serial%3||!['trussLower','trussSight','trussJaw'].includes(g.at))return
 canopy.stanceChecks++
 const hit=meshProof(m.finMesh)
 if(Object.values(hit.intersections).some(Boolean)||Object.values(hit.closedMeshVertices).some(Boolean))canopy.intersections.push({t,foot:g.foot.toArray(),at:g.at,hit})
 for(const gate of m.rims){
  const proof=meshProof(gate.barrier)
  canopy.gateChecks++
  if(Object.values(proof.intersections).some(Boolean)||Object.values(proof.closedMeshVertices).some(Boolean))
   canopy.gateIntersections.push({t,foot:g.foot.toArray(),at:g.at,open:gate.open,which:gate.which,proof})
 }
}

const turning=liveBodyProbe(T,v,g,scene,{eligible:q=>q.at==='trussCurl'&&q.anim?.kind==='truss-yoke'||q.at==='trussSight'&&q.anim?.kind==='truss-vantage',spacing:.36,includeAnimation:()=>true})
const filming=process.env.TRUSS_FILM==='1',clips={},steadyWitness=new Map()
let t=0,allFeet=0,cues=[],routes=[],group=null,raw=[],film=null,serial=0;const native=new Map(),log=[],portable=[]
function startClip(name){
 if(!filming)return
 const dir=out+'/'+name;fs.mkdirSync(dir,{recursive:true})
 film={name,dir,start:serial,frames:[]};clips[name]=film.frames
}
function endClip(){film=null}
function step(sec=1/60){
 for(let i=0;i<Math.ceil(sec*60);i++){
  g.step(1/60);t+=1/60;serial++
  if(film&&(serial-film.start)%5===0){
   g.photo(true);fs.writeFileSync(film.dir+'/'+String(film.frames.length).padStart(4,'0')+'.jpg',$('view').toBuffer('image/jpeg',82))
   film.frames.push({t,at:g.at,kind:g.anim?.kind??null,foot:g.foot.toArray(),spring:!!g.s.trussStepBrace,keel:g.s.trussKeel})
  }
  if(!g.anim){
   allFeet++;assert(g.locate(g.pos.clone()),JSON.stringify([g.at,g.pos,'no support']));body.take(t)
   if(g.at.startsWith('truss')){
    const key=g.at+'/'+g.count
    if(!steadyWitness.has(key))steadyWitness.set(key,{s:g.s,at:g.at,n:g.count,standing:g.pos.toArray()})
   }
  }else turning.take(t)
  checkCanopy()
 }
}
function render(){ui.refresh();ui.pins();return ui.paint()}
function action(label,want=''){
 const start=t,where=g.at
 if(where.startsWith('truss'))log.push({kind:'operate',start,place:where,label,allowed:!want})
 render()
 const b=$('dock').children.find(x=>x.textContent.includes(label))
 assert(b,JSON.stringify([label,g.at,g.pos]))
 if(want){assert.equal(b['aria-disabled'],'true');assert.match(b.title,new RegExp(want))}
 b.click()
 if(want){
  assert(!g.pending&&!g.anim);step(.25);cues.push({at:g.at,label,title:b.title,
   offer:g.city.trussModel.keelFork.position.z,dogs:g.city.trussModel.stops.map(s=>s.dog.rotation.z),
   columns:g.city.trussModel.railStops.map(s=>s.cap.position.y),...bearingForces(g.s)})
  return
 }
 assert(g.pending||g.anim,'did not start '+label)
 for(let i=0;i<1800&&(g.pending||g.anim||g.route.length);i++)step()
 assert(!g.pending&&!g.anim&&!g.route.length)
 step(.25)
}
const pos=id=>v(g.p[id].x,g.p[id].y,g.p[id].z)
function walk(id){
 const mark={kind:'walk',start:t,place:g.at,to:id,metres:-g.odometer}
 const route=path(g.edges,g.at,id);assert(route,'no footway '+g.at+' → '+id)
 for(const stop of route){
  const target=pos(stop)
  if(g.at===stop&&g.pos.distanceTo(target)<.40)continue
  const pointer=()=>{
   const d=target.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy)
   d.y=0;d.normalize();return {pointerId:1,clientX:54+d.x*38,clientY:H-64+d.z*38}
  }
  stick.onpointerdown(pointer())
  for(let i=0;i<2400&&g.pos.distanceTo(target)>.32;i++){stick.onpointermove(pointer());step()}
  stick.onlostpointercapture();step(.17)
  assert(g.at===stop&&g.pos.distanceTo(target)<.42,JSON.stringify([stop,g.at,g.pos]))
  group?.trace.push([stop,...g.pos.toArray()])
 }
 mark.metres+=g.odometer;mark.seconds=t-mark.start;if(mark.place.startsWith('truss')||id.startsWith('truss'))log.push(mark)
}
async function photo(n,noWords=false){
 if(process.argv.includes('--no-pictures'))return
 ren.setSize(W,H,false);g.photo(true)
 if(noWords){fs.writeFileSync(out+'/'+n+'.png',$('view').toBuffer('image/png'));raw.push(n);return}
 await (await compose(render().svg,W,H)).png().toFile(out+'/'+n+'.png')
}
function checkBridge(a,b){
 const mesh=g.city.links.get(a+'-'+b+'-span'),p=pos(a),q=pos(b),up=Y.clone().applyAxisAngle(v(0,0,1),g.p[a].r*Math.PI/2)
 assert(mesh?.visible)
 const d=p.distanceTo(q),start=pierRadius(a)-.40,end=pierRadius(b)-.40
 const lead= g.ground[a].lanes.find(v=>v.a.id===a&&v.b.id===b)
 assert(lead&&d>start+end)
 for(const x of [.2,.31,.43,.55,.68,.8]){
  const h=p.clone().lerp(q,(lead.start+lead.length*x)/d)
  assert(locate(g.ground,x<.5?a:b,h.clone()),'walkable deck expected')
  const cast=new T.Raycaster(h.addScaledVector(up,.3),up.clone().negate(),0,.51)
  assert(cast.intersectObject(mesh,true).length)
 }
}
$('third').click();step(2)
assert.deepEqual(g.s,journeyStart)
const prep=search(g.s,g.at,(s,a)=>a.has('j')&&s.water===2).list
for(const [id,k] of prep){walk(id);action(options(g.s,id)[k].label)}
walk('echoFork');action('敲高管');walk('echoGauge');action('讓真反響退開聲箍');walk('echoExit')
function toeAt(x,z){
 const origin=pos('trussLoad'),target=origin.clone().add(v(x,0,z)),near=.10
 const touch=()=>{
  const q=target.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy)
  q.y=0;q.normalize();return {pointerId:1,clientX:54+q.x*38,clientY:H-64+q.z*38}
 }
 stick.onpointerdown(touch())
 for(let i=0;i<500&&g.pos.distanceTo(target)>near;i++){stick.onpointermove(touch());step()}
 stick.onlostpointercapture();step(.85)
 assert(g.at==='trussLoad'&&g.pos.distanceTo(target)<.15,[g.at,JSON.stringify(g.pos)].join(' '))
}

walk('echoPivot');walk('echoToe')
action('伸出一格管線');action('伸出一格管線');action('試扣兩支陷波')
walk('trussLoad');assert(!path(g.edges,g.at,'trussPocket'))
action('試送穿榫','榫肩')
for(let i=0;i<3;i++)action('把穿榫轉一刻')
assert(trussRelayCheck(g.s).key.fits);action('試送穿榫')
assert(g.edges.some(([a,b,k])=>a==='trussLoad'&&b==='trussPocket'&&k==='stair'))
walk('trussPocket');const shelf=g.pos.toArray()
await photo('first-true-vertical-stair')
assert(!path(g.edges,g.at,'trussLower'))
action('試交吊舌到回口','不在同一高度')
action('放一格牽索');assert(trussRelayCheck(g.s).cord.aligned)
action('試交吊舌到回口');walk('trussLower');const lower=g.pos.toArray()
assert(!g.s.trussKeel&&trussRelayCheck(g.s).path===1)
action('把架肩斜索接到空承臂');assert.equal(g.s.trussWarrant,226)
assert(g.city.trussRelay.stays.visible&&!g.s.trussKeel)
const tensioned=g.edges.some(([a,b])=>a==='trussJaw'&&b==='trussLower')
assert(tensioned,'legacy deck now has a distinct high stay')
checkBridge('trussJaw','trussLower')
assert(path(g.edges,g.at,'trussJaw'),'do not remove the old tensioned direct way')
if(process.env.CHECK_OLD_CROSS==='1'){walk('trussJaw');walk('trussLower')}
walk('trussSight')
startClip('vantage-physical-ride')
let sightings=[]
function realVane(stage='arrived'){
 const q=g.s.trussView??1,from=pos('trussSight').add(v(0,1.68,0)),to=v(...viewReceiver),d=to.clone().sub(from)
 g.city.root.updateWorldMatrix(true,true)
 const hit=new T.Raycaster(from,d.clone().normalize(),0,d.length()).intersectObject(g.city.trussVantage.finMesh,true)[0]
 const rule=viewRead(q)
 assert.equal(!!hit,rule.eyeHitsStone!==null)
 cam.updateMatrixWorld(true)
 const eyeCamera=cam.position.clone(),cameraRay=to.clone().sub(eyeCamera)
 const cameraHit=new T.Raycaster(eyeCamera,cameraRay.clone().normalize(),0,cameraRay.length()).intersectObject(g.city.trussVantage.finMesh,true)[0]
 const projection=to.clone().project(cam)
 assert(Math.abs(projection.x)<1&&Math.abs(projection.y)<1,'reference collar must stay in the ordinary viewport')
 assert.equal(!!cameraHit,q!==0,'ordinary camera needs the same meaningful occlusion result')
 const gates=g.city.trussVantage.rims.map(r=>[r.which,r.open,r.hinge.rotation.x])
 assert.deepEqual(gates.map(x=>x[1]),[q===1,q===0])
 for(const [,open,angle] of gates)assert.equal(angle,open?Math.PI/2:0)

 sightings.push({q,stage,eye:from.toArray(),hit:hit?.point.toArray()??null,dockable:rule.dockable,actualRoutes:g.edges.filter(e=>e.includes('trussSight')),
   ordinaryCamera:eyeCamera.toArray(),cameraTarget:projection.toArray(),gates,cameraHit:cameraHit?.point.toArray()??null})
}
realVane();await photo('rib-parking-natural',true);step(.30)
action('載臺繞石肋右邊');realVane();await photo('rib-right-natural',true);endClip()
await obtainFile([['trussView',3]])
step(.65);realVane('restore-right');assert(!g.watch&&!g.route.length)
await photo('rib-right-after-portable-reload',true)
const rightHeight=g.p.trussSight.y-g.p.trussJaw.y
assert(rightHeight>1.97&&rightHeight<2.02)
const edgeTests=[]
for(const id of ['trussJaw','trussLower']){
 const since=t,target=pos(id)
 for(let i=0;i<80;i++){
  const d=target.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy)
  d.y=0;d.normalize()
  stick.onpointerdown({pointerId:1,clientX:54+d.x*38,clientY:H-64+d.z*38});step()
 }
 stick.onlostpointercapture();step(.12)
 assert.equal(g.at,'trussSight','projected floor cannot take the avatar')
 assert(Math.abs(g.pos.y-g.p.trussSight.y)<.001,'closed shelf keeps the rider well above the other floor')
 edgeTests.push({id,seconds:t-since,foot:g.pos.toArray(),gap:rightHeight})
}
assert(!path(g.edges,g.at,'trussJaw'),'blocked view is an honest dead end with safe retreat')
action('乘臺回到肋根');action('載臺繞石肋左邊');realVane();await photo('rib-left-natural',true)
await obtainFile([['trussView',3]])
step(.65);realVane('restore-left');assert(!g.watch&&!g.route.length)
await photo('rib-left-after-portable-reload',true)
assert(g.edges.some(([a,b,k])=>a==='trussSight'&&b==='trussJaw'&&k==='stair'))
walk('trussJaw');endClip()
assert(g.edges.some(([a,b])=>a==='trussJaw'&&b==='trussLower'))
action('改把架肩索接長臂')
assert(g.s.trussWarrant===226&&g.s.trussLoop===2&&g.s.trussRelayService===1)
assert(!g.edges.some(([a,b])=>a==='trussJaw'&&b==='trussLower'),'the material stay has gone to the long arm')
assert(path(g.edges,g.at,'trussLower'),'falling back through the real high route remains possible')
walk('trussLoad')
assert(g.edges.some(([a,b])=>a==='trussLoad'&&b==='trussCurl'))
walk('trussCurl')
function realViewFromText(raw){return JSON.parse(raw).s.trussView??1}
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
 fs.writeFileSync(out+'/'+id+'-q'+realViewFromText(raw)+(id==='echoFootSocket'?'-service'+JSON.parse(raw).s.trussRelayService:'')+'-normal-download.json',raw)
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
 portable.push({id,groups:[real.s.trussKeyDone,real.s.trussRelayLatch,real.s.trussView,real.s.trussWarrant],badQueries})
}
await obtainFile([['trussKeyQuarter',1],['trussRelayAnchored',0],['trussReeve',1],['trussView',3],['trussRelayService',0]])
action('扳短鉸座上壁面');walk('trussWall');const wall=g.pos.toArray()
assert(g.p.trussCurl.r===1&&g.s.trussWarrant===226&&Math.abs(g.p.trussCurl.y-46)<1e-8)
walk('trussCurl');action('扳短鉸座回地面');walk('trussLoad')
walk('trussPocket');action('繞兩輪折返')
action('試交吊舌到回口','不在同一高度')
action('放一格牽索');action('試交吊舌到回口')
assert(!path(g.edges,g.at,'trussLower')&&!g.city.trussRelay.stays.visible)
walk('trussJaw');const shortcut=g.pos.toArray()
assert(g.s.trussWarrant===226);walk('trussLoad');walk('echoFootSocket')
const here=g.at,centre=pos(here),{point,drum}=drumFixture
assert.equal(here,'echoFootSocket');assert(g.canReturnDrum())
const records=[],side=liveBodyProbe(T,v,g,scene,{eligible:q=>q.at===here,spacing:.19})
const local=()=>g.pos.clone().sub(centre)
function approach(x,z,ends=true){
 const dest=centre.clone().add(v(x,0,z))
 const ptr=()=>{
  const q=dest.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy)
  q.y=0;q.normalize()
  return {pointerId:1,clientX:54+q.x*38,clientY:H-64+q.z*38}
 }
 stick.onpointerdown(ptr())
 for(let i=0;i<(ends?550:85)&&g.pos.distanceTo(dest)>.054;i++){stick.onpointermove(ptr());step();side.take(t)}
 stick.onlostpointercapture();step(.12);side.take(t)
 if(ends)assert(g.at===here&&g.pos.distanceTo(dest)<.10,JSON.stringify([g.at,dest.toArray(),g.pos.toArray()]))
}
function arc(a,b,n){
 for(let q=1;q<=n;q++)approach(...point(a+(b-a)*q/n))
}
function clickRope(label){
 render()
 const button=$('dock').children.find(x=>x.textContent.includes(label))
 assert(button,[g.at,label]);button.click();step(.16)
}
const pre=structuredClone(g.s),oldEdges=JSON.stringify(g.edges),oldCount=g.count
walk('echoExit');walk('echoFootSocket')
assert.deepEqual(g.s,pre);assert.equal(JSON.stringify(g.edges),oldEdges)
approach(...point(0));arc(0,1.3,12);arc(1.3,0,12)
assert.equal(g.count,oldCount);assert(!g.returnCord.armed)
startClip('01-opt-in-and-rewind');clickRope('取回索');assert(g.returnCord.armed);await photo('00-player-opts-in')
arc(0,1.40,12);assert(g.returnCord.armed&&g.returnCord.w>1.1);await photo('01-visible-half-tension')
arc(1.40,0,12);assert(g.returnCord.armed&&Math.abs(g.returnCord.w)<.18);await photo('02-visible-slack-again')
assert.deepEqual(g.s,pre)
approach(...drum.centre,false)
assert(g.returnCord.armed&&g.returnCord.reason==='slack-centre')
assert(Math.hypot(local().x-drum.centre[0],local().z-drum.centre[1])>.649)
clickRope('鬆開回索');assert(!g.returnCord.armed);assert.deepEqual(g.s,pre);endClip()
for(const dir of [-1,1]){
 approach(...point(0));startClip(dir<0?'02-take-short-arm':'03-take-long-arm');clickRope('取回索')
 arc(0,dir*Math.PI,28)
 assert.equal(g.returnCord.reason,'caught')
 const mode=dir===1?1:0
 assert.equal(g.s.trussRelayService,mode)
 const leg=g.edges.find(([a,b])=>b==='trussCurl'&&['trussSill','trussLoad'].includes(a))
 assert.equal(leg[0],mode?'trussLoad':'trussSill')
 assert(path(g.edges,here,'j')&&path(g.edges,here,'trussLoad'))
 records.push({dir,mode,leadHeight:g.returnCord.y,leg,centreAtFinish:g.pos.toArray()})
 await photo(mode?'04-high-collar-keeps-long-arm':'03-low-collar-keeps-short-arm');endClip()
 // Genuine normal menu writes/reads without an armed trace in its data.
 await obtainFile([['trussRelayService',1-mode]])
 assert(!g.returnCord.armed&&g.s.trussRelayService===mode)
 assert.equal(JSON.parse(localStorage.getItem('eidolon.infinite.3')).s.trussRelayService,mode)
 const start=t
 walk(mode?'trussLoad':'trussSill');walk('trussCurl')
 assert.equal(g.at,'trussCurl')
 records.at(-1).boarded={feet:g.pos.toArray(),arrivalSeconds:t-start}
 await photo(mode?'06-boarded-the-long-arm':'05-boarded-the-short-arm')
 walk(mode?'trussLoad':'trussSill');walk('echoFootSocket')

}
walk('echoExit');walk('j')
const physical=side.report,solid=physical.obstructions.filter(x=>x.object.name!=='return-cord-non-solid')
assert.equal(solid.length,0,JSON.stringify(solid.slice(0,4)))
fs.writeFileSync(out+'/return-drum-live.json',JSON.stringify({records,unarmed:true,slackCentre:true,footer:g.pos.toArray(),sideSamples:physical.stableSamples,solid,expectedHandNearCable:physical.obstructions.length-solid.length},null,2))
const data={allFeet,t,shelf,lower,wall,shortcut,sightings,canopy,portable,edgeTests,clips,returned:g.pos.toArray(),log,cues,body:body.report,turning:turning.report}
assert(canopy.movingSeat>100&&canopy.stanceChecks>100)
assert.equal(canopy.intersections.length,0)
assert(canopy.gateChecks>100);assert.equal(canopy.gateIntersections.length,0)
fs.writeFileSync(out+'/report.json',JSON.stringify(data,null,2))
fs.writeFileSync(out+'/stable-replayed-stances.json',JSON.stringify([...steadyWitness.values()],null,2))
console.log(JSON.stringify(data))
