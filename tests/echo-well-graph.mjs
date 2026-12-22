// Factor the optional district: core states stay unchanged, while each real
// new walking component is proved separately instead of multiplying a later
// unrelated puzzle by the already-completed well's settings.
import assert from 'node:assert/strict'
import {area,bridges,code,initial,journeyStart,options,path,poses,search} from '../src/instrument.js'
import {isEchoNotch} from '../src/echo-notch-rules.js'
import {echoWellSignal,echoWellFields} from '../src/echo-well-rules.js'
import {normalize} from '../src/migration.js'
import {profile} from '../src/support.js'
const old=search(initial,'a')
assert.equal(old.list.length,39)
assert.deepEqual(bridges(initial).filter(e=>e.some(id=>id.startsWith('echo'))),[])
assert(!path(bridges(journeyStart),'a','echoSill'))
const prefix=search(journeyStart,'a',(s,a)=>s.water===2&&a.has('j')).list
assert(prefix)
const actual=prefix.reduce((s,[id,index])=>options(s,id)[index].next,journeyStart)
assert(path(bridges(actual),'j','echoSill'))
assert.equal(poses(actual).echoLift.y,10)
const floors=bridges(actual), stair=floors.find(e=>e[0]==='echoFork'&&e[1]==='echoGauge')
assert(stair&&stair[2]==='stair')
const p=poses(actual),shape=profile(p.echoFork,p.echoGauge,stair[2])
assert.equal(shape.rise,12);assert.equal(shape.count,59)
assert(shape.rise/shape.count<.21)
const queue=[],all=new Map()
function seen(s,id){
 const a=area(bridges(s),id),k=code(s,a,'all')
 if(!all.has(k)){all.set(k,{s,a});queue.push({s,a})}
}
seen(actual,'echoSill')
let edges=0
for(let {s,a} of queue){
 assert(a.has('j'),'no way back to the old shaft')
 assert(!s.echoLatch||a.has('echoExit'),'latched span must really support')
 for(let id of a)if(id.startsWith('echo')&&!isEchoNotch(id))for(let {next} of options(s,id))if(next){seen(next,id);edges++}
}
assert.equal(queue.length,9)
const reachable=queue.filter(({s})=>s.echoLatch)
assert.equal(reachable.length,4)
const low=queue.find(({s})=>s.echoPitch===1&&!s.echoDeck&&!s.echoLatch).s
assert(echoWellSignal(low).low>.2&&echoWellSignal(low).low<.24)
assert(!echoWellSignal(low).pass)
assert.equal(options(low,'echoGauge')[0].next,null)
const stage=options(low,'echoLift')[0].next
assert(echoWellSignal(stage).pass)
assert.equal(poses(stage).echoLift.y,22)
assert(path(bridges(stage),'echoLift','echoBank'))
const high=queue.find(({s})=>s.echoPitch===2&&!s.echoDeck&&!s.echoLatch).s
assert(echoWellSignal(high).pass)
assert(path(bridges(high),'echoFork','echoGauge'))
const oldStudy={...actual};for(const k in echoWellFields)delete oldStudy[k]
assert.deepEqual(normalize({s:oldStudy,at:'j'}).s,actual)
assert.throws(()=>normalize({s:{...actual},at:'echoExit'}))
assert.throws(()=>normalize({s:{...actual,water:0},at:'echoBank'}))
assert(!path(bridges({...stage,final:1}),'j','echoSill'))
console.log({base:old.list.length,prefix:prefix.length,localStates:queue.length,edges,exitStates:reachable.length,stair:shape.rise,stepCount:shape.count})
