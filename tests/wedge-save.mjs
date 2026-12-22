import assert from 'node:assert/strict'
import {normalize} from '../src/migration.js'
import {wedgeSaveKeys} from '../src/wedgeSave.js'
import {wedgeFields} from '../src/wedge-zone-rules.js'
import {wedgeGraph} from '../src/wedge.js'
import {initial,journeyStart,options,search} from '../src/instrument.js'

const old={at:'a',s:initial},fresh={at:'hub',s:{...journeyStart,link:1}}
for(const d of [old,fresh])assert.deepEqual(normalize(structuredClone(d)),d)
let s=fresh.s
const save={stack:[],marks:{6:{at:'wedgeSill',s}}}
for(const [id,k] of search(s,'wedgeSill',(u,a)=>u.wedgeStage===10&&a.has('hub'),5000,wedgeGraph).list){
 save.stack.push({at:id,s})
 s=options(s,id)[k].next
 const d=normalize({s:structuredClone(s),at:id})
 assert.equal(wedgeSaveKeys(d.s).length,Object.keys(wedgeFields).length)
 assert.deepEqual(d.s,s)
}
Object.assign(save,{at:'a',s:{...s,sun:1,final:1}})
const copy=normalize(JSON.parse(JSON.stringify(save)))
assert.equal(copy.stack.length,49)
assert.deepEqual(copy.s,save.s)
assert.equal(copy.marks[6].s.wedgeStage,0)
for(const d of [
 {at:'wedgeWall',s:fresh.s},{at:'wedgeUpper',s:{...s,wedgeYoke:1,wedgeKeel:0}},
 {at:'wedgeSill',s:{...s,study:0}},{at:'wedgeSill',s:{...s,final:1}},
 {at:'hub',s:{...s,wedgeReins:2}},{at:'hub',s:{...s,wedgeVane:24}},
 {at:'hub',s:{...s,wedgeCrossLeaf:24}},{at:'wedgeSight',s:{...s,wedgeView:.1}}
])assert.throws(()=>normalize(structuredClone(d)),/索廊/)
console.log('楔岩存檔、舊檔、復原堆疊及檢查點通過')
