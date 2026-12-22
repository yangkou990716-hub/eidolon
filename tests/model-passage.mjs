import assert from 'node:assert/strict'
import test from 'node:test'
import {area,bridges,journeyStart,names,options,path,search} from '../src/instrument.js'
import {install,load,ready,$} from './runtime.mjs'

// 從新旅程實際可達的雙穹室起算。搜尋計操作數，另外展開每次操作之間必走的站位。
function solve(s,at,destination){
 const {list}=search(s,at,(_,reach)=>reach.has(destination))
 assert.ok(list,'無法抵達'+names[destination])
 const steps=[],route=[names[at]]
 function walk(to){
  const via=path(bridges(s),at,to)
  assert.ok(via,`${at} 到 ${to} 沒有通路`)
  route.push(...via.slice(1).map(id=>names[id]))
  at=to
 }
 for(const [id,k] of list){
  walk(id)
  const {label,next}=options(s,at)[k]
  assert.ok(next,label)
  steps.push({at,s,label})
  route.push(label)
  s=next
 }
 walk(destination)
 return {s,steps,route}
}
const room=solve(journeyStart,'a','room').s
const exit=solve(room,'room','out')
const aligned=exit.steps.find(step=>step.label==='進入模型').s
const action=(s,id,label)=>options(s,id).find(a=>a.label===label)?.next
const enter=s=>action(s,'room','進入模型')

test('模型入口可往返，未對齊時不接短橋，也不改變原屋機關',()=>{
 for(const patch of [{house:2},{inside:0},{rail:1},{shutter:0},{}]){
  const s={...aligned,...patch},tiny=enter(s)
  assert.deepEqual(tiny,{...s,small:1})
  assert.ok(!enter(tiny))
  assert.deepEqual(action(tiny,'room','回到房間'),s)
  assert.ok(!action(s,'room','抽出窗榫'))
  if(Object.keys(patch).length)assert.deepEqual([...area(bridges(tiny),'room')],['room'])
 }
})

test('只能在短橋末端抽榫，抽榫後須走回入口才能離開',()=>{
 const tiny=enter(aligned)
 assert.ok(!action(tiny,'room','抽出窗榫'),'入口仍可隔空抽榫')
 const reach=[...area(bridges(tiny),'room')]
 assert.equal(reach.length,2,'模型內應只有入口與窗榫兩站')
 const end=reach[1]
 assert.ok(!['door','bolt','key','out'].includes(end))
 assert.ok(!action(tiny,end,'進入模型')&&!action(tiny,end,'回到房間'))
 const open=action(tiny,end,'抽出窗榫')
 assert.deepEqual(open,{...tiny,latch:1})
 assert.deepEqual([...area(bridges(open),end)],[end,'room'])
 assert.ok(!action(open,end,'回到房間'))
 const back=action(open,'room','回到房間')
 assert.deepEqual(back,{...aligned,latch:1})
 assert.deepEqual(path(bridges(back),'room','out'),['room','out'])
 assert.ok(!path(bridges(back),'room',end))
})

test('雙穹室到東壁的最短解須經過窗榫站再折返',()=>{
 console.log(`最短 ${exit.steps.length} 次操作　${exit.route.join(' → ')}`)
 assert.equal(exit.steps.length,8)
 const [start,pin,back]=exit.steps.slice(-3)
 assert.deepEqual([start.label,pin.label,back.label],['進入模型','抽出窗榫','回到房間'])
 assert.equal(start.at,'room')
 assert.notEqual(pin.at,start.at,'求解器跳過了短橋')
 assert.equal(back.at,start.at)
 assert.equal(exit.s.small,0)
 assert.equal(exit.s.latch,1)
})

test('進出模型後讀檔，逐次復原仍回到同一座位並保留交叉繞索',async()=>{
 install()
 const {ui}=await load('interface.js'),{g}=ui
 await ready()
 g.saved={s:aligned,at:'room',count:0,stack:[],visited:['room']}
 ui.start()
 const before=structuredClone(g.snapshot())
 for(const label of ['進入模型','回到房間']){
  const index=options(g.s,g.at).findIndex(a=>a.label===label)
  assert.ok(g.command(index))
  for(let i=0;g.anim||g.pending;i++){
   assert.ok(i<300,label)
   g.step(1/30)
  }
  const expected=structuredClone({current:g.snapshot(),stack:g.stack})
  ui.menu('transfer')
  $('menu').children.find(b=>b.textContent==='讀入並取代進度').click()
  assert.ok(!ui.paused)
  assert.deepEqual({current:g.snapshot(),stack:g.stack},expected)
 }
 assert.deepEqual(g.s,before.s)
 g.undo()
 assert.deepEqual(g.snapshot(),{...before,s:{...before.s,small:1},count:1})
 g.undo()
 assert.deepEqual(g.snapshot(),before)
})
