import assert from 'node:assert/strict'
import {install,load,ready,$,menuButton} from './runtime.mjs'
import {area,bridges,journeyStart,names,options,path,search} from '../src/instrument.js'
import {fittings,fittingResult} from '../src/fitting.js'
import {hints} from '../src/navigation.js'

install(390,844)
const {ui}=await load('interface.js'),{g}=ui
await ready()
ui.start(true)
const stops=[]
let s=journeyStart
for(const [at,k] of search(s,'a').list){
 const action=options(s,at)[k]
 stops.push({at,s,action,k,count:stops.length})
 s=action.next
}
const take=label=>{
 const stop=stops.find(row=>row.action.label===label)
 assert(stop,label)
 return stop
}
function draw(){
 ui.refresh();ui.pins()
 return ui.paint()
}
function finish(){
 for(let i=0;g.anim||g.pending;i++){
  assert(i<360,'機關必須停下來')
  g.step(.05)
 }
 return draw()
}
function press(id,label){
 const b=id==='menu'?menuButton(label):$(id).children.find(node=>node.textContent===label||node.textContent.slice(1)===label)
 assert(b,id+' '+label)
 b.click()
}
function restore({at,s,count}){
 const old={at,s,count,visited:['a',at],stack:[],mem:[]}
 g.saved=structuredClone(old)
 ui.start()
 ui.menu('transfer')
 press('menu','讀入並取代進度')
 assert.equal(ui.paused,false)
 assert.deepEqual(g.snapshot(),{at,s,count})
 assert.deepEqual(g.edges,bridges(s))
 draw()
}
const route=(stop,goal)=>{assert(search(stop.s,stop.at,goal).list,stop.at)}
const court=take('向左翻')
restore(take('掛鉤'))
route(g,u=>u.court>0)
restore(court)
const courtBefore=g.snapshot()
press('dock','試落配重')
press('menu','試向右翻')
assert.match($('menu').textContent,/試石沿箭頭/)
press('menu','回到石槽')
assert.deepEqual(g.snapshot(),courtBefore)
press('dock','向右翻');finish()
assert.notDeepEqual(g.s,court.s)
route(g,u=>u.court>0)
g.undo();draw()
assert.deepEqual(g.snapshot(),courtBefore)
for(const row of stops.filter(row=>row.at==='b')){press('dock',row.action.label);finish()}
assert(path(g.edges,'b','ledge'))
restore({...g.snapshot(),at:'ledge'})
route(g,u=>u.court>1)

const cases=[
 {kind:'i',entry:'穿過水面',action:'移動支架',out:'浮回水面',count:16,guess:['左緣','三格'],correct:['右緣','三格'],
  reached:()=>path(g.edges,'i','k')},
 {kind:'room',entry:'放下配重',action:'進入模型',out:'回到房間',count:24,guess:['東窗','三格','朝外'],correct:['東窗','一格','朝外'],
  reached:()=>path(g.edges,'room','out')}
]
for(const fixture of cases){
 const {kind,entry,action,out,count,guess,correct,reached}=fixture
 const {axes,test,answer}=fittings[kind],inside=take(action),after=take(out)
 let tried=0,success=0
 function enumerate(setting){
  if(setting.length===axes.length){tried++;success+=+fittingResult(kind,setting).matches;return}
  axes[setting.length][1].forEach((_,i)=>enumerate([...setting,i]))
 }
 enumerate([])
 assert.deepEqual([tried,success],[count,1])
 const before=take(entry)
 restore(before)
 route(g,u=>u.final)
 restore(inside)
 const snap=g.snapshot(),h=hints(g)
 assert.equal(h.lines[3],answer)
 assert(h.lines.slice(0,3).every(line=>!line.includes('選「')))
 press('dock',action)
 press('menu','推動試件')
 assert.match($('menu').textContent,/試件|起點|第一格/)
 for(const label of guess)press('menu',label)
 press('menu',test)
 assert.match($('menu').textContent,/缺口/)
 assert.deepEqual(g.snapshot(),snap)
 assert.equal(ui.paused,true)
 for(const label of correct)press('menu',label)
 press('menu',test);finish()
 assert.deepEqual(g.s,inside.action.next)
 if(kind==='room'){
  assert(path(g.edges,'room','pin'))
  restore(take('抽出窗榫'))
  assert(path(g.edges,'pin','room'))
 }
 restore(after)
 press('dock',out);finish()
 assert(reached())
 restore(g.snapshot())
 route(g,u=>u.final)
}
const shortcut=take('拉索開底閘')
restore(shortcut)
assert(path(g.edges,'k','x'))
const full=options(g.s,'x').find(row=>row.label==='釋放水壓')
press('dock','拉索開底閘');finish()
assert.deepEqual(g.s,full.next)
assert.equal(g.at,'k')
assert(area(g.edges,'k').has('x'))
route(g,u=>u.final)
assert.equal(Object.keys(names).length,61)
console.log('倒庭、橋影、縮尺：原地試驗與復原、舊存檔、錯誤設定、可解與底閘捷徑')
