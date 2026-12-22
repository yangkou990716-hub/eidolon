// Run on the expansion candidate after the shared save implementation is
// merged. The start/undo/marks are produced by the real expansion commands.
import assert from 'node:assert/strict'
import {install,load,ready,$} from './runtime.mjs'
import {replayWitnesses} from '../tools/reach-volume.mjs'
const rule=await load('instrument.js')
const {parseJourney,SAVE_LIMIT,readJourney}=await load('savegame.js')
assert(Object.hasOwn(rule.names,'echoExit'),'This QA target needs the actual echo-well modules.')
const prefix=rule.search(rule.journeyStart,'a',(s,a)=>s.water===2&&a.has('j')).list
assert(prefix)
const list={version:1,routes:[{id:'approach',steps:[...prefix,['j']]}]}
const before=[...replayWitnesses(rule,list)].at(-1)
let s=before.s
const steps=[['echoSill'],['echoFork','echo-low'],['echoLift','echo-lift'],['echoBank'],['echoGauge','echo-catch'],['echoExit']].map(([at,kind])=>{
 if(!kind)return [at]
 const q=rule.options(s,at),i=q.findIndex(o=>o.kind===kind&&o.next)
 assert(i>=0,at)
 s=q[i].next
 return [at,i]
})
list.routes.push({id:'rise',from:'approach',steps})
const all=[...replayWitnesses(rule,list)]
const snapshots=all.filter(x=>x.at.startsWith('echo')).map(({s,at,n})=>({s,at,count:n}))
const latest=snapshots.at(-1),previous=snapshots.at(-2)
const save={...latest,stack:snapshots.slice(0,-1),marks:{6:snapshots[0]},mem:[],journalMarks:['echoCourierStamp','foreign-event','echoCourierStamp'],visited:['a','j','echoExit']}
const d=parseJourney(JSON.stringify(save),{checkGoal:true})
assert.equal(d.at,'echoExit')
assert.deepEqual(d.journalMarks,['echoCourierStamp'])
assert.equal(parseJourney(JSON.stringify({...save,stack:new Array(80).fill(previous)})).stack.length,72)
const keys=['echoPitch','echoDeck','echoLatch']
const compare=(restored,actual)=>keys.forEach(k=>assert.equal(restored.s[k],actual.s[k],k))
compare(d,latest)
compare(d.stack.at(-1),previous)
compare(d.marks[6],snapshots[0])
const good=JSON.stringify(save)
const roundtrip=readJourney('trial-only',()=>({getItem:k=>k==='trial-only'?good:null}))
compare(roundtrip,latest)
assert.deepEqual(roundtrip.journalMarks,['echoCourierStamp'])
assert.deepEqual(parseJourney(JSON.stringify({...save,journalMarks:null})).journalMarks,[])
const damaged={...save,stack:[snapshots[0],null,{...previous,s:{...previous.s,echoPitch:7}},previous],marks:{6:snapshots[0],2:{s:[]}}}
assert.throws(()=>parseJourney(JSON.stringify(damaged)))
const repaired=parseJourney(JSON.stringify(damaged),{recoverHistory:true})
assert.equal(repaired.stack.length,2)
assert.deepEqual(Object.keys(repaired.marks),['6'])
compare(repaired,latest)
for(const s of [
 {...latest.s,echoPitch:3},{...latest.s,echoDeck:-1},{...latest.s,echoLatch:2},
 {...latest.s,echoLatch:0},{...latest.s,water:1},{...latest.s,final:1}
])assert.throws(()=>parseJourney(JSON.stringify({...save,s}),{recoverHistory:true}))
assert.throws(()=>parseJourney(' '.repeat(SAVE_LIMIT+1)))
const legacy={s:{...rule.initial},at:'a',count:5}
const old=parseJourney(JSON.stringify(legacy))
assert.equal(old.count,5)
assert.ok(!old.s.study)
install(390,844)
const {ui}=await load('interface.js')
await ready()
ui.start(true)
ui.menu('transfer')
const items=$('menu').children
const file=items.find(n=>n.tagName==='INPUT')
file.files=[new Blob([good],{type:'application/json'})]
await file.onchange()
assert.equal(ui.g.at,'a','選檔不得立刻覆蓋原進度')
items.find(n=>n.textContent==='讀入並取代進度').click()
assert.equal(ui.paused,false)
assert.equal(ui.g.at,latest.at)
compare(ui.g,latest)
assert.deepEqual(ui.g.journalMarks,['echoCourierStamp'])
const {Passage}=await load('passage.js'),loaded=new Passage()
loaded.start()
compare(loaded,latest)
assert.deepEqual(loaded.journalMarks,['echoCourierStamp'])
loaded.undo()
compare(loaded,previous)
assert.deepEqual(loaded.journalMarks,['echoCourierStamp'],'復原機關不重演已完成旁支')
loaded.start(true)
assert.deepEqual(loaded.journalMarks,[],'新旅程須清掉已完成記事')
console.log('回聲井合法路線：新欄位、站位、72步格式、撤銷/區域快照、壞歷史救回、錯誤範圍拒絕及原存檔遷移通過。')
