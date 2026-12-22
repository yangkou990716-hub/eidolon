// Capture the actual optional district for the accessible in-game handbook.
// The dedicated shots use settled states attainable by the main rules. They
// do not substitute for the separate normal title-and-touch traverse test.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {install,load,ready,sharp,$} from './runtime.mjs'
const folder=process.env.PLATES||'results/new-well-plates'
mkdirSync(folder,{recursive:true})
install(416,256)
const {ui}=await load('interface.js'),{ren}=await load('world.js'),{g}=ui
const {journeyStart,search,options,bridges,path}=await load('instrument.js')
await ready()
ui.start(true);ren.setPixelRatio(1);ren.setSize(416,256,false)
const list=search(journeyStart,'a',(s,a)=>s.water===2&&a.has('j')).list
const j=list.reduce((s,[id,i])=>options(s,id)[i].next,journeyStart)
const low=options(j,'echoFork')[0].next,high=options(j,'echoFork')[1].next
const highOpen=options(high,'echoGauge')[0].next,up=options(low,'echoLift')[0].next
const shots={
 echoSill:[j,-.61,.56,15.4],echoFork:[j,0,.56,14.3],echoLift:[low,-.31,.64,17],
 echoBank:[up,2.8,.68,17.2],echoGauge:[high,-.67,.58,14.1],
 echoRest:[high,-.93,.57,14],echoExit:[highOpen,.03,.56,16]
}
const out={}
for(const [id,[s,yaw,pitch,distance]] of Object.entries(shots)){
 assert(path(bridges(s),'j',id))
 g.resetTo({s,at:id,count:list.length+3})
 g.intro=0;g.manual=true;g.cy=g.yaw=yaw;g.cp=g.pitch=pitch;g.cz=g.zoom=distance
 for(let i=0;i<27;i++)g.step(1/12)
 g.city.detail(false,g.foot);g.photo(true)
 const jpeg=await sharp($('view').toBuffer('image/png')).resize(338,208).jpeg({quality:82}).toBuffer()
 const m=await sharp(jpeg).metadata()
 assert.deepEqual([m.width,m.height],[338,208])
 out[id]='data:image/jpeg;base64,'+jpeg.toString('base64')
 writeFileSync(folder+'/'+id+'.jpg',jpeg)
}
writeFileSync(folder+'/append-to-plates.js','\n// Resonance Well field guide plates, baked by tests/echo-well-plates.mjs.\nObject.assign(plates,'+JSON.stringify(out,null,1)+')\n')
console.log(Object.keys(out).length+' real in-game handbook plates, each 338 × 208')
