import assert from 'node:assert/strict'
import {initial,journeyStart} from '../src/instrument.js'
import {parseJourney,readJourney,SAVE_LIMIT} from '../src/savegame.js'
const start={s:initial,at:'a',count:0}
const save={...start,stack:[start],marks:{0:start},mem:['z'],visited:['a']}
const parsed=parseJourney(JSON.stringify(save),{checkGoal:true})
assert.deepEqual(parsed.s,initial)
assert.deepEqual(parsed.stack,save.stack)
assert.deepEqual(parsed.marks,save.marks)
const study=structuredClone({...save,s:journeyStart,marks:{0:{...start,s:journeyStart}}})
delete study.s.pinMiddle;delete study.marks[0].s.pinMiddle;delete study.s.duet;delete study.s.siphon
assert.deepEqual(parseJourney(JSON.stringify(study)).s,journeyStart)
for(const bad of [
 {...save,at:'unknown'}, {...save,s:{...initial,v8:7}}, {...save,s:{...initial,water:9}},
 {...save,s:{...initial,duet:1}}, {...save,s:{...journeyStart,mirror:1}}
]) assert.throws(()=>parseJourney(JSON.stringify(bad),{recoverHistory:true}))
assert.throws(()=>parseJourney(' '.repeat(SAVE_LIMIT+1)))
const broken={...save,stack:[start,null,{...start,at:'wrong'}],marks:{0:start,1:{s:[]}},visited:'a',mem:456}
assert.throws(()=>parseJourney(JSON.stringify(broken)))
const restored=parseJourney(JSON.stringify(broken),{recoverHistory:true})
assert.deepEqual(restored.stack,[start])
assert.deepEqual(restored.marks,{0:start})
assert.deepEqual(restored.visited,[])
assert.deepEqual(restored.mem,[])
assert.equal(parseJourney(JSON.stringify({...save,stack:new Array(100).fill(start)})).stack.length,72)
Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('儲存空間不可用')}})
assert.equal(readJourney('eidolon.infinite.3'),null)
assert.deepEqual(readJourney('isolated-trial',()=>({getItem:k=>k==='isolated-trial'?JSON.stringify(save):null})),parsed)
console.log('存檔格式共用：舊版與工作室遷移、受損歷史救回、手動匯入拒絕、停用儲存與 72 步上限通過。')
