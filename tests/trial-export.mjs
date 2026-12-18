// Exercise the opt-in UI through to the actual JSON Blob, without writing a
// participant record or using the browser clipboard or a network connection.
import assert from 'node:assert/strict'
import {install,$,tick} from './runtime.mjs'
import {enableField} from '../tools/field.js'
import {observations,summarize} from '../tools/trial-summary.mjs'
import {initial,names,zones} from '../src/instrument.js'

install()
const g={s:{...initial},at:'n',odometer:1,live:false}
const ui={g,start(){g.live=true},close(){ui.paused=false}}
enableField(ui,{soft:true},names,zones,()=> '自動',{},'local-test')
const nodes=n=>[n,...n.children.flatMap(nodes)]
const tap=label=>{
 const button=nodes($('menu')).find(n=>n.tagName==='BUTTON'&&n.textContent===label)
 assert(button,label);button.click()
}
let link
const create=document.createElement
document.createElement=tag=>{
 const el=create(tag)
 if(tag==='a')el.onclick=()=>{link=el}
 return el
}
$('third').click()
tick(performance.now())
g.onFieldCommand('操作・逆行');g.onFieldCommand('復原')
g.onFieldMap(null);g.onFieldMap({applied:true});g.onFieldMap({applied:false})
g.onFieldMenu('guide');g.onFieldMenu('guide');g.onFieldMenu('guide')
g.onFieldMenu('pause')
tap('記錄理解連動')
g.at='l';g.s.gear=0;tick(performance.now())
g.at='p';g.s.water=1;tick(performance.now())
$('menu').replaceChildren()
g.onFieldMenu('pause')
tap('本次紀錄')
const notes=nodes($('menu')).filter(n=>n.tagName==='TEXTAREA')
assert.equal(notes.length,12)
notes[8].value='測試用自由回答';notes[8].oninput()
notes[0].value='測試文字，不計入觀察統計';notes[0].oninput()
const picker=nodes($('menu')).find(n=>n.tagName==='SELECT')
picker.value='找不到路';picker.onchange()
// Do not keep the process running for the anchor's cleanup timer.
import {mock} from 'node:test'
const timer=mock.method(globalThis,'setTimeout',()=>{})
try{tap('下載 JSON')}finally{timer.mock.restore()}
assert.equal(link.download,'eidolon-trial-1.json')
const {resolveObjectURL}=await import('node:buffer')
const record=JSON.parse(await resolveObjectURL(link.href).text())
URL.revokeObjectURL(link.href)
assert.equal(record.版本,'local-test')
assert.equal(record.觀察紀錄.現在要去哪原話,notes[8].value)
assert.equal(record.觀察紀錄.首次翻橋後原話,notes[0].value)
assert.deepEqual(record.主動查看次數,{地圖:1,提示:1,圖鑑:0,預演:1,回看:1})
assert.deepEqual(record.事件紀錄.map(e=>e.事件),['操作・逆行','復原','地圖','回看','預演','提示','理解連動'])
assert.equal(record.事件紀錄.at(-1).站位,'月舟')
assert.deepEqual(observations([record]),[{項目:'首次卡點',結果:'找不到路',人數:1}])
for(const label of ['分離輪軸','月舟','成功取水','理解連動','提示']){
 assert.equal(summarize([record]).find(r=>r.里程碑===label).完成,1,label)
}
console.log('Trial menu, observer marker, questionnaire, JSON download and summary passed')

g.onFieldRestart()
g.at='a';g.s={...initial};g.odometer=0
tick(performance.now())
g.onFieldMenu('guide');g.onFieldClose();g.onFieldMenu('guide')
$('menu').replaceChildren();g.onFieldMenu('pause');tap('本次紀錄')
const timer2=mock.method(globalThis,'setTimeout',()=>{})
try{tap('下載 JSON')}finally{timer2.mock.restore()}
assert.equal(link.download,'eidolon-trial-2.json')
const next=JSON.parse(await resolveObjectURL(link.href).text())
URL.revokeObjectURL(link.href)
assert.equal(next.主動查看次數.提示,2)
assert.equal(next.主動查看次數.地圖,0)
assert.deepEqual(next.觀察紀錄,{})
assert.deepEqual(Object.keys(next.首次到達秒數),['提示'])
