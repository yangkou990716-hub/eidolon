import {install,ready,load,$} from './runtime.mjs'
import {initial,options} from '../src/instrument.js'
import assert from 'node:assert/strict'
install()
const key='eidolon.infinite.3'
// 完全由規則產生暫存測資。儲存庫不附任何存檔。
const old={s:initial,at:'a',count:0,stack:[],marks:{},visited:['a'],mem:[]}
for(const [at,index] of [['o',1],['c',0],['o',1]]){
 old.stack.push({s:old.s,at,count:old.count})
 old.s=options(old.s,at)[index].next
 old.count++
}
old.at='n'
old.visited=['a','o','w','c','b','v','n']
old.marks[0]={at:'a',s:initial,count:0}
old.marks[1]={at:'n',s:old.s,count:old.count}
const fixture=JSON.stringify(old)
localStorage.setItem(key,fixture)
const {ui}=await load('interface.js')
const {g}=ui
await ready();ui.start()
function check(){
 assert.equal(g.at,'n');assert.equal(g.count,3)
 assert.deepEqual(g.s,old.s);assert.deepEqual(g.stack,old.stack)
 assert.deepEqual(g.marks,old.marks)
}
check()
g.undo();assert.equal(g.s.roll,1)
ui.start(true)
ui.menu('transfer')
let item=find=>$('menu').children.find(find)
let field=name=>item(x=>x.tagName===name)
let apply=()=>item(x=>x.textContent==='讀入並取代進度').click()
let before=localStorage.getItem(key)
for(let bad of ['{','{}',fixture.replace('"v8":8','"v8":1'),fixture.replace('"at":"n"','"at":"?"')]){
 field('TEXTAREA').value=bad;apply()
 assert.equal(localStorage.getItem(key),before)
 assert(ui.paused)
}
let file=field('INPUT')
file.files=[new Blob([fixture],{type:'application/json'})]
await file.onchange()
assert.match(item(x=>x.tagName==="P"&&x.textContent.includes("已選取")).textContent,/尚未讀入。請按「讀入並取代進度」確認/)
assert.equal(field('TEXTAREA').value,fixture)
assert.equal(localStorage.getItem(key),before)
apply();assert(!ui.paused);check()
g.undo();assert.equal(g.count,2);assert.equal(g.s.roll,1)
ui.menu('transfer')
field('TEXTAREA').value=fixture.replaceAll('"siphon":0,','')
apply();check()
console.log('III.1 月舟存檔接續、復原、檔案讀入與文字遷移通過，4 份錯誤資料均未改寫進度。')
