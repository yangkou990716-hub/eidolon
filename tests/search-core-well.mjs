import assert from 'node:assert/strict'
import {journeyStart,options,search,searchCore,area,bridges,path} from '../src/instrument.js'
import {echoWellSaveValid} from '../src/echo-well-rules.js'
const j=search(journeyStart,'a',(s,a)=>s.water===2&&a.has('j')).list.reduce((s,[i,k])=>options(s,i)[k].next,journeyStart)
const pitch=options(j,'echoFork')[1].next,latch=options(pitch,'echoGauge')[0].next
const ext=s=>options(s,'echoToe')[1].next
const floor=options(ext(ext(latch)),'echoToe')[2].next
const wall=options(options(latch,'echoPivot')[0].next,'echoWall')[2].next
assert(echoWellSaveValid(floor,'echoFootSocket'))
assert(echoWellSaveValid(wall,'echoSideSocket'))
assert(!echoWellSaveValid({...floor,echoLead:0},'echoFootSocket'))
assert(!echoWellSaveValid({...wall,echoLead:1},'echoSideSocket'))
const proof=[]
for(const [start,origin] of [['echoFootSocket',floor],['echoSideSocket',wall]]){
 let s=origin,at=start
 const solver=searchCore(s,at);assert(solver.list&&solver.count<=90000)
 if(start==='echoSideSocket')assert.equal(solver.list[0][0],'echoPivot')
 for(const [id,index] of solver.list){
  assert(path(bridges(s),at,id),'no walk to '+id)
  const a=options(s,id)[index]
  assert(a?.next)
  s=a.next;at=id
 }
 assert(s.final&&area(bridges(s),at).has('end'))
 proof.push({start,states:solver.count,commands:solver.list.length,at})
}
assert.equal(search(journeyStart,'a').list.length,47)
console.log('Core continuation from both physical optional endpoints',proof)
