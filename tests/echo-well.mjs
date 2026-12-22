// The two proof routes start with the real Chapter III title entry, using
// normal touch and dock handlers and game support collision throughout.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {install,load,ready,$,emit,compose} from './runtime.mjs'
const portrait=process.argv.includes('--portrait'),W=portrait?390:960,H=portrait?844:600
install(W,H)
const {ui}=await load('interface.js'),{g}=ui
const {journeyStart,search,options,path,area}=await load('instrument.js')
const {echoWellSignal}=await load('echo-well-rules.js')
const {v,ren}=await load('world.js')
await ready()
const output=process.env.OUTPUT||'results/echo-well-'+(portrait?'portrait':'desktop')
fs.mkdirSync(output,{recursive:true})
let t=0, firstWorldPath=[], current=null, best=-Infinity, low=Infinity,floorChecks=0,feetMetres=0,carrierMetres=0
function step(s=1/60){
 for(let n=0;n<Math.ceil(s*60);n++){
  const prev=g.pos.clone(),carry=g.anim?.kind==='echo-lift'
  g.step(1/60);t+=1/60
  const d=g.pos.distanceTo(prev)
  if(carry)carrierMetres+=d;else if(!g.anim&&d<.50)feetMetres+=d
  if(!g.anim){assert(g.locate(g.pos.clone()),JSON.stringify([g.at,g.pos,'no solid floor']));floorChecks++}
  if(g.at.startsWith('echo')){best=Math.max(best,g.pos.y);low=Math.min(low,g.pos.y)}
 }
}
function stop(){for(let i=0;i<1800&&(g.anim||g.pending||g.route.length);i++)step()
 assert(!g.anim&&!g.pending&&!g.route.length,'action did not settle '+g.at)
}
const stick=$('stick'),Y=v(0,1,0),point=id=>v(g.p[id].x,g.p[id].y,g.p[id].z),xyz=p=>[p.x,p.y,p.z]
function to(id){
 if(g.at===id&&g.pos.distanceTo(point(id))<.43)return
 const p=point(id)
 const pointer=()=>{
  const d=p.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy)
  d.y=0;d.normalize();return {pointerId:1,clientX:54+d.x*38,clientY:H-64+d.z*38}
 }
 stick.onpointerdown(pointer())
 for(let i=0;i<2400&&g.pos.distanceTo(p)>.36;i++){stick.onpointermove(pointer());step()}
 stick.onlostpointercapture();step(.17)
 if(!(g.at===id&&g.pos.distanceTo(p)<.45)){
  const dir=p.clone().sub(g.pos);dir.y=0;dir.normalize()
  const q=g.pos.clone().addScaledVector(dir,.072)
  throw Error(JSON.stringify({id,xyz:xyz(p),at:g.at,pos:xyz(g.pos),q:xyz(q),found:g.locate(q),floor:g.ground[g.at],cy:g.cy,anim:g.anim?.label}))
 }
 const row=[id,...xyz(g.pos)]
 if(current)current.trace.push(row);else firstWorldPath.push(row)
}
function walk(id){const p=path(g.edges,g.at,id);assert(p,g.at+' has no current floor to '+id);p.forEach(to)}
function draw(){ui.refresh();ui.pins();return ui.paint()}
function touch(label,blocked=false){
 draw()
 const b=$('dock').children.find(x=>x.textContent.includes(label))
 assert(b,JSON.stringify([label,g.at,g.pos,g.count]))
 if(blocked)assert.equal(b['aria-disabled'],'true')
 b.click()
 if(blocked){assert(!g.anim);assert(!g.pending);step(.75)}
 else{assert(g.anim||g.pending,label+' did not start');stop()}
}
async function photo(name){
 if(process.argv.includes('--no-pictures'))return
 ren.setSize(W,H,false);g.photo(true)
 await (await compose(draw().svg,W,H)).png().toFile(output+'/'+name+'.png')
}
$('third').click()
assert.deepEqual(g.s,journeyStart)
assert(!path(g.edges,'a','echoSill'))
step(2)
const getThere=search(journeyStart,'a',(s,a)=>s.water===2&&a.has('j')).list
assert(getThere)
for(let [id,n] of getThere){walk(id);touch(options(g.s,id)[n].label)}
walk('j');assert(g.s.water===2)
const common=JSON.stringify(g.saved),base=g.odometer,report={viewport:[W,H],prefix:{actions:g.count,t,metres:g.odometer,firstWorldPath},routes:[]}
await photo('true-old-hollow-shaft')
for(const direction of ['high','low']){
 const start=t,distance=feetMetres,cage=carrierMetres;current={direction,trace:[]}
 walk('echoSill');walk('echoFork')
 await photo(direction+'-real-entry')
 if(direction==='high'){
  touch('敲高管');walk('echoLift')
  touch('以低音抬鳴芯臺',true)
  assert.equal(g.s.echoDeck,0)
  walk('echoFork');to('echoGauge')
  assert(g.pos.y>21.98,'fixed rising staircase was not reached by actual foot movement')
  // This branch meets the same gate with the lift still down.
  assert(echoWellSignal(g.s).high>.7);assert.equal(g.s.echoDeck,0)
 }else{
  touch('敲低管');to('echoGauge')
  const quiet=echoWellSignal(g.s)
  assert(quiet.low<.70)
  touch('讓真反響退開聲箍',true)
  to('echoFork');walk('echoLift')
  const a=options(g.s,'echoLift').findIndex(x=>x.kind==='echo-lift')
  assert(a>=0)
  draw();$('dock').children.find(b=>b.textContent.includes('以低音抬')).click()
  let middle
  for(let i=0;i<450&&(g.pending||g.anim);i++){
   step()
   if(g.anim&&g.pos.y>15&&g.pos.y<17&&!middle){middle=xyz(g.pos);assert(Math.hypot(g.pos.x-91,g.pos.z+61)<.06);await photo('low-midway-real-rising-disc')}
  }
  assert(middle)
  assert(g.at==='echoLift'&&g.pos.y>=22-.01)
  current.mid=middle
  const payload=structuredClone(g.saved)
  $('third').click();step(.35)
  assert.deepEqual(g.s,payload.s)
  assert.deepEqual(xyz(g.pos),[91,22,-61])
  walk('echoBank');walk('echoGauge');assert(echoWellSignal(g.s).low>.7)
 }
 assert.equal(g.at,'echoGauge');assert(!path(g.edges,g.at,'echoExit'))
 touch('讓真反響退開聲箍')
 walk('echoExit')
 assert(!g.city.echoVigil.status().arrived,'player walked faster than the keeper')
 // Reload at a genuinely reached bank. Our arrival must not be used
 // to fake the slower keeper's 20 m crossing and far-dock step or the two receipts.
 g.saved=JSON.parse(JSON.stringify(g.saved))
 $('third').click();step(.35)
 assert.equal(g.at,'echoExit')
 assert(!g.city.echoVigil.status().arrived)
 assert(g.city.echoVigil.status().walked<.6)
 step(13.95)
 const approach=g.city.echoVigil.status()
 assert(approach.walked>20&&approach.walked<21.08&&!approach.arrived&&approach.strokes===0,'on the far dock, the keeper still has to reach the bell')
 step(2.05)
 const receipt=g.city.echoVigil.status()
 assert.deepEqual(receipt,{walked:21.08,arrived:true,strokes:2})
 await photo(direction+'-true-far-bank')
 assert(g.visited.includes('echoExit'));assert(g.s.echoLatch===1)
 const reached=xyz(g.pos)
 walk('echoRest');walk('echoGauge');walk('echoFork');walk('echoSill');walk('j')
 assert.equal(g.at,'j');assert.equal(g.s.water,2)
 const final=JSON.parse(JSON.stringify(g.saved))
 $('third').click();step(.3);assert.deepEqual(g.s,final.s);assert.equal(g.at,'j')
 const memory=structuredClone(g.saved);assert(memory.visited.includes('echoExit'))
 current.metrics={t:t-start,metres:feetMetres-distance,raisedMetres:carrierMetres-cage,observerPause:16,reached,height:[low,best],floorChecks,capture:'number of geometry-integrated control steps, not physical hardware'}
 report.routes.push(current)
 if(direction==='high'){g.saved=JSON.parse(common);$('third').click();step(.4);assert(g.s.echoPitch===0&&g.at==='j');low=Infinity;best=-Infinity}
}
fs.writeFileSync(output+'/report.json',JSON.stringify(report,null,2))
console.log(JSON.stringify(report,null,2))
