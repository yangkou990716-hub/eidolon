import assert from 'node:assert/strict'
import fs from 'node:fs'
import {install,load,ready,$,emit,compose} from './runtime.mjs'
const tall=process.argv.includes('--portrait'),W=tall?390:960,H=tall?844:600
install(W,H)
const {ui}=await load('interface.js'),{g}=ui
const {journeyStart,search,options,path}=await load('instrument.js')
const {echoNotchMeasure}=await load('echo-notch-rules.js')
const {echoWellSaveValid}=await load('echo-well-rules.js')
const {v,T,cam,ren}=await load('world.js')
await ready()
const dir=process.env.OUTPUT||'results/notch-'+(tall?'portrait':'desktop'),stick=$('stick'),Y=v(0,1,0)
fs.mkdirSync(dir,{recursive:true})
let dt=1/60,t=0,steps=0
function tick(sec=dt){
 for(let i=0;i<Math.ceil(sec*60);i++){
  g.step(dt);t+=dt
  if(!g.anim){steps++;assert(g.locate(g.pos.clone()),[g.at,JSON.stringify(g.pos)].join(' '))}
 }
}
const p=id=>v(g.p[id].x,g.p[id].y,g.p[id].z)
function board(id){
 const goal=p(id)
 const e=()=>{
  const d=goal.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy)
  d.y=0;d.normalize();return {pointerId:1,clientX:54+d.x*38,clientY:H-64+d.z*38}
 }
 if(g.at===id&&g.pos.distanceTo(goal)<.42)return
 stick.onpointerdown(e())
 for(let n=0;n<2500&&g.pos.distanceTo(goal)>.32;n++){stick.onpointermove(e());tick()}
 stick.onlostpointercapture();tick(.17)
 assert(g.at===id&&g.pos.distanceTo(goal)<.42,JSON.stringify({id,pos:g.pos,p:g.p[id],floor:g.ground[g.at]}))
}
function walk(id){const many=path(g.edges,g.at,id);assert(many,g.at+' to '+id);many.forEach(board)}
function draw(){ui.refresh();ui.pins();return ui.paint()}
function tap(label,blocked=false){
 draw()
 const b=$('dock').children.find(n=>n.textContent.includes(label))
 assert(b,[label,g.at,g.count].join(','))
 if(blocked)assert.equal(b['aria-disabled'],'true')
 b.click()
 if(blocked){assert(!g.anim&&!g.pending);tick(.45)}
 else{assert(g.anim||g.pending);while(g.anim||g.pending)tick();tick(.24)}
}
async function photo(n){
 if(process.argv.includes('--no-pictures'))return
 ren.setSize(W,H,false);g.photo(true)
 await (await compose(draw().svg,W,H)).png().toFile(dir+'/'+n+'.png')
}
function measureRealDeck(a,b){
 const mesh=g.city.links.get(a+'-'+b+'-span')
 assert(mesh?.visible,'walkable graph edge has no visible floor '+a+'/'+b)
 const P=p(a),Q=p(b),up=Y.clone().applyAxisAngle(v(0,0,1),g.p[a].r*Math.PI/2)
 let n=0
 for(const t of [.19,.31,.43,.53,.65,.77,.83]){
  const foot=P.clone().lerp(Q,t),id=t<.5?a:b
  assert(g.ground[id].lanes.some(L=>L.a.id===a&&L.b.id===b))
  const cast=new T.Raycaster(foot.clone().addScaledVector(up,.29),up.clone().negate(),0,.61)
  assert(cast.intersectObject(mesh,true).length,'missing actual floor '+a+'/'+b)
  n++
 }
 return {samples:n,normal:up.toArray()}
}
const here=()=>({id:g.at,pos:g.pos.toArray(),r:g.p[g.at].r,measured:(({a,b,peak})=>({a,b,peak}))(echoNotchMeasure(g.s))})
function back(){g.saved=JSON.parse(JSON.stringify(g.saved));$('third').click();tick(.25)}
$('third').click();tick(2)
assert.deepEqual(g.s,journeyStart)
const start=search(g.s,g.at,(s,A)=>A.has('j')&&s.water===2).list
for(const [id,k] of start){walk(id);tap(options(g.s,id)[k].label)}
walk('j');walk('echoFork');tap('敲高管');walk('echoGauge');tap('讓真反響退開聲箍');walk('echoExit')
const common={at:g.at,meters:g.odometer,commands:g.count,t,save:JSON.stringify(g.saved)},result={viewport:[W,H],common:{...common,save:undefined}}
walk('echoPivot')
const marker=g.city.notchModel.index
const before=marker.getWorldPosition(v())
const rgb=(a)=>({x:a.x,y:a.y,z:a.z})
const firstproj=marker.getWorldPosition(v()).project(cam)
const visible=k=>Math.abs(k.x)<.95&&Math.abs(k.y)<.95&&Math.abs(k.z)<1
assert(visible(firstproj),'fixed witness before gravity turn')
const begin=here()
await photo('safe-hinge-before')
walk('echoToe')
tap('試扣兩支陷波',true)
assert(!path(g.edges,g.at,'echoFootSocket'))
assert(!g.city.links.get('echoToe-echoFootSocket-span')?.visible)
tap('伸出一格管線');assert(!echoNotchMeasure(g.s).cancelled)
tap('伸出一格管線');assert(echoNotchMeasure(g.s).cancelled)
tap('試扣兩支陷波');const floorProof=measureRealDeck('echoToe','echoFootSocket');walk('echoFootSocket')
const foot=here();assert.equal(foot.r,0);assert.equal(foot.pos[1],22);assert.equal(g.s.echoShunt,1)
await photo('horizontal-endpoint')
back();assert.equal(g.at,'echoFootSocket');assert.equal(g.s.echoLead,2)
assert(!echoWellSaveValid(g.s,'echoSideSocket'))
walk('echoToe');walk('echoPivot');walk('echoExit')
result.horizontal={foot,walkTime:t-common.t,fold:begin,firstproj:rgb(firstproj),deck:floorProof,route:['echoPivot','echoToe','echoFootSocket','echoExit']}
g.saved=JSON.parse(common.save);$('third').click();tick(.35)
walk('echoPivot')
const t1=t
tap('把掛座翻向壁面')
assert.equal(g.p.echoPivot.r,1);assert(!path(g.edges,g.at,'echoExit'))
assert(marker.getWorldPosition(v()).distanceTo(before)<1e-8,'the same landmark must not rotate with the platform')
const after=marker.getWorldPosition(v()).project(cam)
assert(visible(after),'fixed witness after gravity turn')
await photo('safe-hinge-after')
walk('echoWall')
assert.equal(g.pos.x,128);assert(g.pos.y>35.66)
assert(echoNotchMeasure(g.s).cancelled);assert.equal(g.s.echoLead,0)
tap('伸出一格管線');tap('試扣兩支陷波',true)
assert(!g.city.links.get('echoWall-echoSideSocket-span')?.visible)
tap('縮回一格管線')
tap('試扣兩支陷波');const wallProof=measureRealDeck('echoWall','echoSideSocket');walk('echoSideSocket')
const wall=here();assert.equal(wall.r,1);assert(wall.pos[1]>35.67)
await photo('vertical-endpoint')
back();assert.equal(g.at,'echoSideSocket');assert.equal(g.s.echoFace,1);assert.equal(g.s.echoShunt,2)
assert(!echoWellSaveValid(g.s,'echoFootSocket'));walk('echoWall');walk('echoPivot');tap('讓掛座回正');walk('echoExit')
result.vertical={wall,walkTime:t-t1,after:rgb(after),landmark:marker.getWorldPosition(v()).toArray(),deck:wallProof,route:['echoPivot','echoWall','echoSideSocket','echoPivot','echoExit'],steps}
fs.writeFileSync(dir+'/report.json',JSON.stringify(result,null,2))
console.log(JSON.stringify(result,null,2))
