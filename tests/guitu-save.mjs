// An L-shaped recording must not cut through open air on reload or undo.
import assert from 'node:assert/strict'
import {install,ready,load,$} from './runtime.mjs'
import {sections} from './guitu.mjs'
import {options} from '../src/instrument.js'
install()
const {ui}=await load('interface.js'),{g}=ui
const {readFootsteps}=await load('guituScene.js')
await ready()
ui.start(true)
g.resetTo({s:sections[2].s,at:'sill',count:0})
const act=label=>{
 const index=options(g.s,g.at).findIndex(a=>a.label===label)
 assert(index>=0&&g.command(index))
 for(let j=0;g.anim||g.pending;j++){assert(j<200);g.step(1/30)}
}
const walk=id=>{
 g.route=[id]
 for(let j=0;g.route.length;j++){assert(j<300);g.step(1/30)}
 assert.equal(g.at,id)
}
act('錄製殘影')
walk('beam')
const midway=structuredClone(g.snapshot())
assert(midway.steps.length>30)
g.resetTo(midway)
walk('cove')
act('收錄腳步')
const d=JSON.parse(localStorage.getItem('eidolon.infinite.3'))
assert(d.steps.length>midway.steps.length)
assert(d.steps.some((x,i)=>i%3===0&&Math.hypot(x+6000,d.steps[i+2]+7900)<25))
assert.deepEqual(readFootsteps({...d,steps:[1,2,NaN]}),{})
assert.deepEqual(readFootsteps({...d,steps:Array(1200).fill(0)}),{})
ui.menu('transfer')
const item=find=>$('menu').children.find(find)
item(x=>x.tagName==='TEXTAREA').value=JSON.stringify(d)
item(x=>x.textContent==='讀入並取代進度').click()
assert(!ui.paused)
assert.deepEqual(g.snapshot().steps,d.steps)
act('回放殘影')
g.undo()
assert.deepEqual(g.snapshot().steps,d.steps)
console.log('轉角腳步在中途重讀、攜帶進度及復原後保留')

const {localModel,relationships}=await load('navigation.js')
const {book}=await load('guide.js')
const {returnBook}=await load('guituView.js')
const {homeNames}=await load('guitu.js')
assert.equal(returnBook({},book),book)
for(const id of Object.keys(homeNames))assert(returnBook(g.s,book)[id],id)
assert(relationships(g).some(([a,b,t])=>a==='sill'&&b==='cove'&&t==='錄下的腳步'))
assert(localModel(g,1).shown.has('cove'))
assert(!localModel(g,1).shown.has('sideTab'))
ui.menu('book')
assert($('menu').textContent.includes('錄製終點'))
ui.menu('entry/cove')
assert($('menu').textContent.includes('窄口旁的石臺'))
console.log('手記與地圖保留起訖，隱藏已離開的環')
