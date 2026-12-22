// Independent offline replay: normal title button, virtual touch and normal dock
// actions. No direct writes to the traveller, saved state or walking route.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {install,load,ready,$,emit,compose} from './runtime.mjs'
install(960,600)
const {ui}=await load('interface.js'),{g}=ui
const M=await load('instrument.js'),W=await load('world.js'),N=await load('navigation.js'),G=await load('guide.js')
const {journeyStart,options,search,path,flow,poses,bridges}=M
const {v,T,ren}=W
await ready()
const output=process.env.OUTPUT||'results/puzzle-depth',legacy=process.argv.includes('--control')
fs.mkdirSync(output,{recursive:true})
const stick=$('stick'),Y=v(0,1,0)
let t=0, moving=0, idle=0, active=false
function steps(dt=1/60,n=1){
 for(let i=0;i<n;i++){
  t+=dt;if(active)moving+=dt;else idle+=dt
  g.step(dt)
  if(!g.anim)assert(g.locate(g.pos.clone()),'traveller unsupported at '+g.at)
 }
}
const seconds=s=>steps(1/60,Math.ceil(s*60))
const settled=()=>{
 for(let i=0;i<1200&&(g.anim||g.pending||g.route.length);i++)steps()
 assert.equal(g.pending,null);assert.equal(g.anim,null);assert.equal(g.route.length,0)
}
const enter=()=>$('third').click()
function draw(){ui.refresh();ui.pins();return ui.paint()}
const point=id=>v(g.p[id].x,g.p[id].y,g.p[id].z)
function walker(id){
 if(g.at===id&&g.pos.distanceTo(point(id))<.42)return
 let p=point(id);active=true
 const pointer=d=>({pointerId:1,clientX:54+d.x*38,clientY:innerHeight-64+d.z*38})
 const dir=()=>{
  let d=p.clone().sub(g.pos);if(g.s.final)d.y=0
  return d.applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy).normalize()
 }
 stick.onpointerdown(pointer(dir()))
 for(let i=0;i<2200&&g.pos.distanceTo(p)>.35;i++){stick.onpointermove(pointer(dir()));steps()}
 stick.onlostpointercapture();active=false;seconds(.16)
 assert.equal(g.at,id,JSON.stringify([id,g.at,g.pos]))
 assert(g.pos.distanceTo(p)<.43,'not at real landing: '+id+' / '+g.pos.distanceTo(p))
}
function walk(id){
 const via=path(g.edges,g.at,id)
 assert(via,'no physical connection '+g.at+' → '+id)
 via.forEach(walker)
}
function dock(label){
 const {svg}=draw(),buttons=$('dock').children,b=buttons.find(x=>x.textContent.includes(label))
 assert(b,JSON.stringify([label,g.at,g.count,g.pos,svg.slice(-350)]))
 b.click()
}
function command(label){dock(label);assert(g.anim||g.pending,'did not start '+label);settled()}
async function photo(name){
 if(process.argv.includes('--no-pictures'))return
 ren.setSize(960,600,false);g.photo(true);const {svg}=draw();await (await compose(svg,960,600)).png().toFile(output+'/'+name+'.png')
}
const xyz=p=>[p.x,p.y,p.z]
const rounded=n=>+n.toFixed(3)
const mark=()=>({s:{...g.s},at:g.at,pos:xyz(g.pos),walkTime:rounded(moving),otherTime:rounded(idle),sim:rounded(t),actions:g.count,distance:rounded(g.odometer)})
const report={version:legacy?'clean main':'candidate',mode:'fixed 60Hz game update using normal title, touch input and dock buttons, not device/human time'}

enter();assert.deepEqual(g.s,journeyStart);seconds(2)
walk('o');dock('翻轉');assert(g.pending||g.anim)
while(g.pending)steps()
assert.equal(g.anim.duration,6.3);settled();walk('c');command('掛鉤');walk('o')
const before=mark(),lessonNormal=G.lesson(g)
if(!legacy){assert.match(lessonNormal.note,/圓槽/);assert.match(lessonNormal.note,/沒有連桿/)}
await photo('opening-round-selected')
command('翻轉');assert.equal(g.s.roll,2)
assert(!path(g.edges,g.at,'b'),'round stop must never open the real passage')
if(!legacy){
 let ws=g.city.workshop
 assert(ws.round.piston.position.y>ws.diamond.piston.position.y)
}
await photo('opening-round-does-not-cross')
command('轉回');command('切換導軌')
const lessonArmed=G.lesson(g)
if(!legacy)assert.match(lessonArmed.note,/菱槽已對準銅鏈/)
await photo('opening-diamond-selected')
command('翻轉')
assert(path(g.edges,g.at,'b'))
if(!legacy){
 let ws=g.city.workshop
 assert(ws.diamond.piston.position.y>ws.round.piston.position.y)
}
walk('b');await photo('opening-crossed-actual-bridge')
report.opening={before,after:mark(),roundBlocked:true,lessonNormal,lessonArmed}

ui.start(true);seconds(2)
const fixed=(s,reach)=>s.duet&&s.lift===2&&s.water===2&&s.return&&!s.gear&&s.wheel===3&&!s.reverse&&s.orbit===2&&s.flip&&flow(s).power&&reach.has('hub')
const prefix=search(journeyStart,'a',fixed,150000).list
assert(prefix)
for(let [id,index] of prefix){walk(id);command(options(g.s,id)[index].label)}
walk('hub');assert(fixed(g.s,new Set(['hub'])))
report.common=mark()
const common=JSON.stringify(g.saved)
assert.equal(g.saved.at,'hub')
const sharedState=g.s,original=structuredClone(g.s)
const alt=options(sharedState,'hub').findIndex(a=>a.kind==='balance-pair')
if(legacy)assert.equal(alt,-1)
else{
 assert(alt>=0)
 const dry=options({...sharedState,slide:0},'hub')[alt],tied=options({...sharedState,gear:1},'hub')[alt]
 assert(!dry.next&&/北渠/.test(dry.blocked));assert(!tied.next&&/分離/.test(tied.blocked))
 const rev=options({...sharedState,reverse:1},'hub')[alt]
 assert.equal(rev.dir,-1);assert.equal(rev.next.wheel,1)
 const revMotion=N.interpolate({...sharedState,reverse:1},{...rev,delta:N.deltaOf(sharedState,rev.next)},.45,.45)
 assert(Math.abs(revMotion.wheel-2)<.05)
 // Old standalone saves and ordinary reloaded saves need no new flags.
 assert(!('balancePair' in g.saved.s))
}
report.branch=[]
for(let label of ['借重捲輪',...legacy?[]:['借雙弦捲輪']]){
 assert.equal(g.at,'hub')
 const start={t,moving,idle,actions:g.count,distance:g.odometer},collisions=[]
 const i=options(g.s,'hub').findIndex(a=>a.label===label),fo=N.forecast(g.s,'hub',i),next=fo.next
 assert(next);dock(label);assert(g.anim||g.pending)
 while(g.pending)steps()
 assert(g.anim)
 const duration=g.anim.duration
 let before=.0,stage1=null
 for(let j=0;j<800&&g.anim;j++){
  steps()
  const A=g.anim
  if(A&&label.startsWith('借雙')&&A.ease>.43&&A.ease<.48&&!stage1){
   stage1={fraction:rounded(A.fraction),ease:rounded(A.ease),towerY:rounded(g.p.t.y),wheel:xyz(point('u')).map(rounded),traveller:xyz(g.pos).map(rounded)}
   assert(Math.abs(stage1.towerY-10)<.12,'first catch should leave tower mid-way')
   assert(Math.abs(stage1.wheel[1])<.12,'one tooth must leave the bucket at the true bottom before the next catch')
   await photo('return-one-tooth-between-catches')
  }
  if(A){assert(g.pos.distanceTo(point('hub'))<.07);before=A.ease}
 }
 assert(before>.99);assert.deepEqual(g.s,next)
 if(stage1){assert.equal(g.s.wheel,1);assert.equal(g.p.t.y,0)}
 await photo(label.startsWith('借雙')?'return-after-two-tooth':'return-after-one-tooth')
 const best=search(g.s,g.at).list
 assert(best?.length)
 for(let [id,k] of best){walk(id);command(options(g.s,id)[k].label)}
 walk('end');seconds(1.2);assert(g.won)
 const endpoint=mark()
 await photo(label.startsWith('借雙')?'return-dawn-two-tooth':'return-dawn-one-tooth')
 report.branch.push({label,steps:g.count-start.actions,move:rounded(moving-start.moving),other:rounded(idle-start.idle),duration,end:endpoint,stage1,afterWinding:[next.wheel,next.lift],physicalMeters:rounded(g.odometer-start.distance),operations:best.length,report:fo.note})
 if(label==='借重捲輪'&&!legacy){
  // Reload only the genuinely-played state, including its true traversal and undo history.
  g.saved=JSON.parse(common);enter();seconds(1.2)
  assert.deepEqual(g.s,original);assert.equal(g.at,'hub')
  assert.deepEqual(xyz(g.pos),xyz(point('hub')))
 }
}
if(!legacy){
 assert(report.branch[1].steps<report.branch[0].steps)
 assert(report.branch[1].physicalMeters<report.branch[0].physicalMeters)
 assert.equal(report.branch[1].stage1.towerY,10)
}
fs.writeFileSync(output+'/report.json',JSON.stringify(report,null,2))
console.log(report.branch.map(({label,steps,move,other,physicalMeters,afterWinding,stage1})=>({label,steps,move,other,physicalMeters,afterWinding,stage1})))
