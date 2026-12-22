import assert from 'node:assert/strict'
import {install,load,ready,$,resize} from './runtime.mjs'
import {journeyStart,initial,workshop,search,bridges,path,options,area,code} from '../src/instrument.js'
import {courts,courtFields,courtStart} from '../src/xuanshi.js'
import {forecast,hints,plan} from '../src/navigation.js'
import {normalize} from '../src/migration.js'

const expected=[
 ['折角','左左左右左'],
 ['承閘','右右右左左左轉右'],
 ['逆口','右左左左右右左右右右'],
 ['借石','右右左左右右右右右右右'],
 ['分星','右右右左左左右左右閘左左右右右'],
 ['疊落','右右轉左轉左右左左右轉左轉左右左左'],
 ['雙芯','左左左左左左右左轉左左左轉左右右左轉左'],
]
assert.equal(expected.length,courts.length)
install()
const {ui}=await load('interface.js'),{g}=ui
await ready()
ui.start(true)
function play(k){
 assert(g.command(k))
 if(g.anim&&g.s.court>=1&&g.s.court<=6){
  assert(!g.command(k));assert.match(ui.paint().svg,/暫不接受連點/)
 }
 for(let j=0;g.anim||g.pending;j++){
  assert(j<180)
  g.step(1/20)
 }
 assert(g.locate(g.pos.clone()))
}
function reload(){
 const before=structuredClone(g.snapshot())
 g.saved=normalize(JSON.parse(localStorage.getItem('eidolon.infinite.3')))
 ui.start()
 assert.deepEqual(g.snapshot(),before)
 assert.deepEqual(g.edges,bridges(before.s))
}
// Measure continuous walking, including intermediate piers, at 30 Hz.
// Count each direction together so two traversals are one round trip.
let longest=0,total=0
const visits=new Map(),shapes=new Set()
function walk(to){
 const via=path(g.edges,g.at,to)
 assert(via,'missing span to '+to)
 for(let i=1;i<via.length;i++){
  const edge=[via[i-1],via[i]].sort().join('/')
  visits.set(edge,(visits.get(edge)||0)+1)
 }
 g.route=via.slice(1)
 let frames=0
 while(g.route.length){
  assert(++frames<=900,'over 30 seconds to '+to)
  g.step(1/30)
  assert(g.locate(g.pos.clone()))
 }
 assert.equal(g.at,to)
 longest=Math.max(longest,frames);total+=frames
}
function distinct(list){
 let s=g.s
 const shape=list.map(([id,k])=>{
  const a=options(s,id)[k]
  s=a.next
  return a.kind+'/'+a.dir
 }).join(',')
 assert(!shapes.has(shape),shape)
 shapes.add(shape)
}
const boarding=(_,area)=>area.has('n')
assert.equal(search({...initial,...workshop},'a',boarding).list.length,4)
assert.equal(search(journeyStart,'a',boarding).list.length,89)
for(const [goal,expected] of [[u=>u.claw,[['o',1],['c',0]]],[(_,area)=>area.has('b'),[['o',2],['o',1]]]]){
 const {list}=search(g.s,g.at,goal)
 assert.deepEqual(list,expected)
 distinct(list)
 for(const [id,k] of list){
  walk(id)
  const old=structuredClone(g.snapshot())
  play(k);reload();g.undo()
  assert.deepEqual(g.snapshot(),old)
  play(k)
 }
}
let s=g.s
for(const [i,[title,word]] of expected.entries()){
 const {id}=courts[i]
 assert.equal(courts[i].title,title)
 walk(id)
 const {list}=search(s,id,u=>u.court>i)
 assert(list,title)
 assert.equal(list.map(([j,k],i)=>j==='wing'&&list[i-1][0]==='fork'?'閘':'左右轉'[k]).join(''),word)
 distinct(list)
 for(const [j,[id,k]] of list.entries()){
  if(g.at!==id)walk(id)
  if(id==='lip')assert(!path(g.edges,id,'reed'))
  const snapshot=structuredClone(g.snapshot())
  const preview=forecast(s,id,k)
  assert.deepEqual(g.snapshot(),snapshot)
  assert.equal(hints(g).index,k)
  assert.deepEqual(plan(g,'n').gap,[id,id==='reed'?'lip':id==='fork'?'wing':courts[i+1]?.id??'v'])
  if(!j)for(const [w,h] of [[390,844],[844,390],[320,568],[568,320]]){
   resize(w,h);ui.refresh();ui.pins()
   const {svg,boxes}=ui.paint()
   assert.match(svg,/data-court=/)
   assert(!/undefined|NaN/.test(svg))
   for(const [key,x,y,a,b] of boxes)if(key.startsWith('act')){
    assert(x>=0&&y>=0&&a>=44&&b>=44&&x+a<=w+1&&y+b<=h+1,key)
   }
   ui.openMap(0,null,preview)
   assert.match($('paper').innerHTML,/data-court=/)
   ui.closeMap()
   assert.deepEqual(g.snapshot(),snapshot)
  }
  if(j===list.length-1){g.lastMove=g.time-120;g.mistakes=4;g.helpCheck();assert(g.offer)}
  play(k)
  if(j===list.length-1){g.helpCheck();assert(!g.offer);assert.equal(g.mistakes,0)}
  s=options(s,id)[k].next
  assert.deepEqual(g.s,s)
  assert.deepEqual(g.edges,preview.edges)
  if(id==='lip'&&s.court===3)assert(g.pitch>.6&&g.aimExit==='rest')
  reload()
  if(j===Math.floor(list.length/2)){
   const depth=g.stack.length
   ui.menu('transfer')
   $('menu').children.find(b=>b.textContent==='讀入並取代進度').click()
   assert(!ui.paused);assert.equal(g.stack.length,depth)
   assert.deepEqual(g.s,s)
   for(const bad of [{stone:25},{copper:s.stone},{stop:99},{tilt:0.5}])
    assert.throws(()=>courtFields({...s,...bad},id))
  }
  g.undo()
  assert.deepEqual(g.snapshot(),snapshot)
  play(k)
  assert.deepEqual(g.s,s)
 }
 assert.equal(s.court,i+1)
 console.log(title,list.length,word)
}
walk('n')
assert.equal(g.count,89)
assert.equal(shapes.size,9)
const most=Math.max(...visits.values())
assert(most<=2)
console.log({longest:longest/30,walking:total/30,most,shapes:shapes.size})

// Include both sides of the ratchet and both possible first weights.
// A wrong first landing must not need an undo to leave the room.
for(const i of [2,4]){
 const start={...journeyStart,...courtStart(i),claw:1,channel:1,roll:2}
 const todo=[[start,courts[i].id]],seen=new Set()
 for(const [state,at] of todo){
  const reach=area(bridges(state),at),key=code(state,reach)
  if(seen.has(key))continue
  seen.add(key)
  assert(search(state,at,u=>u.court>i).list)
  for(const id of reach){
   courtFields(state,id)
   for(const {next} of options(state,id))if(next?.court===i)todo.push([next,id])
  }
 }
 assert(seen.size>=30)
 console.log(courts[i].title,seen.size)
}
