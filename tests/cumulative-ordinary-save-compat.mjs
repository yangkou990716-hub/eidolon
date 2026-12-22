import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {install,load,ready,$} from './runtime.mjs'
const [from,output]=process.argv.slice(2)
assert(from&&output)
install(390,844)
const key='eidolon.infinite.3',original=readFileSync(from,'utf8'),old=JSON.parse(original)
localStorage.setItem(key,original)
const {ui}=await load('interface.js'),g=ui.g
await ready()
const sameCore=(s)=>{
 for(const [k,v] of Object.entries(old.s))assert.equal(s[k],v,k)
 if(old.s.study)for(const k of ['trussCrossLeaf','trussRayHeight','trussRayTilt','trussRayCoupled'])assert.equal(s[k],0,k)
}
assert(g.saved);assert.equal(g.saved.at,old.at);assert.equal(g.saved.count,old.count);sameCore(g.saved.s)
assert.equal(localStorage.getItem(key),original)
$('third').click()
assert(g.live);assert.equal(g.at,old.at);assert.equal(g.count,old.count);sameCore(g.s)
assert(localStorage.getItem('eidolon.infinite.3.b04lab.98fb')==null)
assert(localStorage.getItem('eidolon.infinite.3.b04drumlab.98fb')==null)
const normal=localStorage.getItem(key),before=g.snapshot()
const nested=JSON.parse(normal)
const dom=n=>[n,...(n.children||[]).flatMap(dom)]
ui.menu('transfer')
const all=dom($('menu')),text=all.find(n=>n.tagName==='TEXTAREA'),input=all.find(n=>n.type==='file'),apply=all.find(n=>n.textContent==='讀入並取代進度')
assert(text&&input&&apply)
for(const mode of ['root','nested-mark','undo-before-retained']){
 const bad=structuredClone(nested)
 if(mode==='root')bad.s.trussCrossLeaf=null
 if(mode==='nested-mark')bad.marks={...bad.marks,0:{...structuredClone(bad),s:{...bad.s,trussRayCoupled:null}}}
 if(mode==='undo-before-retained')bad.stack=[{...structuredClone(bad),s:{...bad.s,trussRayTilt:null}},...Array.from({length:73},()=>({s:bad.s,at:bad.at,count:bad.count}))]
 text.value=JSON.stringify(bad);apply.click()
 assert.match($('menu').textContent,/無法讀入|無法辨識/)
 assert.equal(localStorage.getItem(key),normal)
 assert.deepEqual(g.snapshot(),before)
}
input.files=[new File([original],'verified-old-ordinary.json',{type:'application/json'})]
await input.onchange();apply.click();assert($('menu').hidden)
assert.equal(g.at,old.at);sameCore(g.s)
assert.equal(JSON.parse(localStorage.getItem(key)).count,old.count)
const result={oldFixture:from,realStation:old.at,count:old.count,keptUndo:g.stack.length,
 keptJournal:g.journalMarks,storageKey:key,unchangedAtParse:true,explicitNullRejectedAt3Places:true,normalFileRoundtrip:true}
writeFileSync(output,JSON.stringify(result,null,2));console.log(JSON.stringify(result))
