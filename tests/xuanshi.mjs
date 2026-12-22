import assert from 'node:assert/strict'
import {install,load,ready} from './runtime.mjs'
import {journeyStart,search,bridges,path,options} from '../src/instrument.js'
import {courtStart,courts} from '../src/xuanshi.js'
import {forecast} from '../src/navigation.js'
import {normalize} from '../src/migration.js'

const expected=[
 ['折角','左左左右左'],
 ['承閘','右右右左左左轉右'],
 ['逆口','右左左左右右左右右右'],
 ['借石','右右左左右右右右右右右'],
 ['分星','右右右左左左右左右右右右右右'],
 ['疊落','右右轉左轉左右左左右轉左轉左右左左'],
 ['雙芯','左左左左左左右左轉左左左轉左右右左轉左'],
]
assert.equal(expected.length,courts.length)
install()
const {ui}=await load('interface.js'),{g}=ui
await ready()
ui.start(true)
function play(k){
 assert(g.command(k))
 for(let j=0;g.anim||g.pending;j++){
  assert(j<180)
  g.step(1/20)
 }
 assert(g.locate(g.pos.clone()))
}
function reload(){
 const before=structuredClone(g.snapshot())
 g.saved=normalize(JSON.parse(localStorage.getItem('eidolon.infinite.3')))
 ui.start()
 assert.deepEqual(g.snapshot(),before)
 assert.deepEqual(g.edges,bridges(before.s))
}
let s={...journeyStart,...courtStart(),roll:2,claw:1,channel:1},at='b'
const lengths=new Set()
for(const [i,[title,word]] of expected.entries()){
 const {id}=courts[i]
 assert.equal(courts[i].title,title)
 assert(path(bridges(s),at,id),'missing span to '+title)
 const {list}=search(s,id,u=>u.court>i)
 assert(list,title)
 assert.equal(list.map(([j,k])=>j===id?'左右轉'[k]:'?').join(''),word)
 assert(!lengths.has(list.length));lengths.add(list.length)
 g.resetTo({s,at:id,count:4+g.count})
 for(const [,k] of list){
  const snapshot=structuredClone(g.snapshot())
  const preview=forecast(s,id,k)
  assert.deepEqual(g.snapshot(),snapshot)
  play(k)
  s=options(s,id)[k].next
  assert.deepEqual(g.s,s)
  assert.deepEqual(g.edges,preview.edges)
  reload()
  g.undo()
  assert.deepEqual(g.snapshot(),snapshot)
  play(k)
  assert.deepEqual(g.s,s)
 }
 assert.equal(s.court,i+1)
 at=id
 console.log(title,list.length,word)
}
