import assert from 'node:assert/strict'
import {install,load,ready} from './runtime.mjs'
import {journeyStart,search,options} from '../src/instrument.js'
import {wedgeGraph} from '../src/wedge.js'
import {wedgeNames} from '../src/wedge-zone-rules.js'
import {wedgeRead} from '../src/wedgeGuide.js'

install(390,844)
const {ui}=await load('interface.js'),{g}=ui
await ready()
ui.start(true)

let s=journeyStart
for(const [id,k] of search(s,'a',state=>state.link).list)s=options(s,id)[k].next
const entrance=s
const route=search(s,'wedgeSill',(state,area)=>state.wedgeStage===10&&area.has('hub'),5000,wedgeGraph)
const stations=new Map(),loadReadings=new Map()
for(const [id,k] of route.list){
 if(!stations.has(id))stations.set(id,s)
 if(id==='wedgeLoad'){
  const reading=wedgeRead(s,id)
  if(reading.startsWith('左柱'))loadReadings.set('柱荷重',s)
  if(reading.includes('榫肩朝'))loadReadings.set('榫肩方向',s)
 }
 s=options(s,id)[k].next
}
assert.deepEqual([...stations.keys()].sort(),Object.keys(wedgeNames).sort())
assert.deepEqual([...loadReadings.keys()].sort(),['柱荷重','榫肩方向'].sort())

function stand(at,s){
 g.resetTo({at,s,count:125})
 g.visited=['a','n','hub',at]
 g.intro=0
 g.step(1/30)
 ui.refresh();ui.pins()
 const before=ui.paint()
 const position=g.pos.clone(),time=g.time
 for(let i=0;i<102;i++)g.step(.1)
 assert(g.time-time>=10)
 assert.equal(g.at,at)
 assert(g.pos.equals(position),at+' should remain stationary')
 ui.refresh();ui.pins()
 return {before,after:ui.paint()}
}
const text=svg=>[...svg.matchAll(/<text\b[^>]*>(.*?)<\/text>/g)].map(m=>m[1]).join('')
function checkReading(at,s,fixture=at){
 const reading=wedgeRead(s,at)
 const {before,after}=stand(at,s)
 assert(text(before.svg).includes(reading),fixture+' arrival reading: '+reading)
 assert(text(after.svg).includes(reading),fixture+' stationary reading: '+reading)
 assert(after.boxes.every(([id])=>id==='pause'||id.startsWith('act')),fixture+' compact controls')
}
for(const [at,s] of stations)checkReading(at,s)
for(const [label,s] of loadReadings)checkReading('wedgeLoad',s,label)

const outside=stand('hub',entrance)
assert.match(outside.before.svg,/迴流臺/)
assert.doesNotMatch(outside.after.svg,/迴流臺|合軸/)
assert(outside.after.boxes.every(([id])=>id==='pause'||id.startsWith('act')))
console.log('390×844：十二站及承重庭兩種讀數靜止十秒後仍顯示，區外照常收起')
