import assert from 'node:assert/strict'
import {install,load,ready,emit,$,resize,follow} from './runtime.mjs'
import {initial,names,options,area,bridges,poses,search,measure,mod,nextStep} from '../src/instrument.js'
import {goal,plan,forecast,hints} from '../src/navigation.js'
install()
const {ui}=await load('interface.js'),{cam,scene,v}=await load('world.js'),{g}=ui
await ready()
const key='eidolon.infinite.3'
const get=()=>JSON.stringify([g.snapshot(),g.stack,g.visited,g.pos,g.saved,localStorage.getItem(key)])
let steps=0,maxError=0,animations=0
function step(dt=1/24){
 g.step(dt);steps++
 if(g.anim){
  let p=g.p[g.at],d=g.pos.distanceTo(v(p.x,p.y,p.z))
  maxError=Math.max(maxError,d)
  assert(d<1e-4)
  assert(cam.up.dot(v(0,1,0).applyQuaternion(g.frame()))>.999999)
  animations++
 }
}
function walk(to){
 const route=plan(g,to)
 assert(route.ok)
 follow(g,to,plan)
 let k=0
 do{step();if(k++>2400)throw Error('超時 '+g.at+' '+to)}while(g.route.length)
 assert.equal(g.at,to)
 assert(g.pos.distanceTo(v(...['x','y','z'].map(i=>g.p[to][i])))<.02)
}
function act(i,k){
 walk(i)
 const probe=get(),p=forecast(g.s,i,k)
 assert(p.next);assert.equal(probe,get())
 assert(g.command(k))
 while(g.anim||g.pending)step()
 assert.deepEqual(g.s,p.next);assert.deepEqual(g.edges,p.edges)
 for(let key in g.p)for(let field of ['x','y','z'])assert(Math.abs(p.p[key][field]-g.p[key][field])<.00001)
}
let script=search(initial,'a').list
ui.start(true)
for(let i=0;i<55;i++)step()
assert.equal(goal(g).id,'o')
let saved=get(),view=[cam.position.toArray(),cam.quaternion.toArray(),g.yaw,g.pitch,g.zoom].flat()
const count=()=>{let i=0;scene.traverse(()=>i++);return i}
let objects=count()
for(let i=0;i<60;i++){
 ui.openMap(i%4);ui.mapCommand('plus');ui.mapCommand('floor');ui.closeMap()
 ui.observe(true);ui.observe(false)
 assert.equal(get(),saved)
 assert.deepEqual([cam.position.toArray(),cam.quaternion.toArray(),g.yaw,g.pitch,g.zoom].flat(),view)
}
assert.equal(count(),objects)
for(const mode of [0,2,1]){
 g.prefs.mode=mode
 for(const [w,h] of [[844,390],[390,844]]){
  resize(w,h)
  ui.openMap()
  assert(ui.sheet.labels.length)
  for(const [id,x,y,rx,ry] of ui.sheet.labels)assert(rx>=22&&ry>=22,id)
  ui.mapCommand('pin:o')
  assert(!ui.sheet.buttons.some(([id])=>id==='walk'))
  ui.mapCommand('walk')
  assert(ui.sheet&&!g.route.length)
  ui.closeMap()
  assert.equal(get(),saved)
 }
}
emit('keydown','KeyS');step();emit('keyup','KeyS')
let anchor=g.pos.clone()
$('stick').onpointerdown({pointerId:8,clientX:54,clientY:innerHeight-108})
for(let j=0;j<6;j++)step()
$('stick').onlostpointercapture()
assert(g.pos.distanceTo(anchor)>.01)
walk('o')
ui.refresh();let b=$('dock').firstChild
let before=get()
for(const [mode,preview] of [[1,false],[2,true]]){
 Object.assign(g.prefs,{mode,preview})
 b.onpointerdown({pointerId:2,timeStamp:0})
 await new Promise(ok=>setTimeout(ok,480))
 b.onpointerup({timeStamp:480});b.click()
 assert(!ui.sheet&&!g.anim&&!g.pending);assert.equal(get(),before)
}
g.prefs.mode=1
b.onpointerdown({pointerId:4,timeStamp:0});b.onpointerup({timeStamp:460});b.click()
b.onpointerdown({pointerId:5});b.onpointercancel();b.click()
assert(!g.anim&&!g.pending);assert.equal(get(),before)
resize(844,390)
b.onpointerdown({pointerId:3})
await new Promise(ok=>setTimeout(ok,500))
b.onpointerup();b.click()
assert(ui.sheet?.preview?.next?.roll===1)
assert(!ui.sheet.buttons.some(([id])=>id==='obj'))
ui.closeMap();assert.equal(get(),before)
resize(390,844)
for(let i=0;i<18;i++){ui.openMap(0,null,forecast(g.s,g.at,1));ui.closeMap();assert.equal(get(),before)}
b.onpointerdown({pointerId:6,timeStamp:0});b.onpointerup({timeStamp:90});b.click()
assert.equal(g.anim.duration,6.3)
ui.openMap();assert(!ui.sheet)
while(g.anim)step()
assert.equal(goal(g).id,'w');walk('w');assert.equal(goal(g).id,'c')
let save=JSON.parse(localStorage.getItem(key))
g.saved=save;ui.start();assert.equal(g.at,'w');assert.equal(g.s.roll,1)
walk('c');act('c',0);g.undo();assert.equal(g.s.claw,0)
act('c',0);g.rewind();assert.equal(g.at,'a');g.undo();assert.equal(g.at,'c')
for(let mode of [0,2,1]){
 let d=get();g.prefs.mode=mode;g.prefs.guide=mode!==2;assert(names[goal(g).id]);assert.equal(d,get())
}
let r=plan(g,'b');assert(!r.ok);assert.equal(r.to,'o');assert(r.gap)
for(let i=0;i<3;i++){ui.openMap();ui.mapCommand('pin:b');ui.closeMap()}
g.time+=15;g.helpCheck();assert(g.offer);g.dismiss()
let h=hints(g);assert(options(g.s,h.id)[h.index].next)
console.log('地圖開合 60 回，預演取消 19 回，鏡位與存檔未變。場景物件數',objects)
console.log('已驗證搖桿、手動探索、重力、略過、切換輔助、區域還原、撤銷、長按與斷路。')
const split=end(script.slice(0,script.findIndex(([id])=>id==='l')+1))
const compass=gear=>hints({s:{...split,gear},at:'l',visited:['n']}).lines
assert.match(compass(0)[0],/已分離/)
assert(!compass(0).join('').includes('同轉'))
assert.match(compass(1)[0],/同轉/)
const scripts=[script]
let first=search(initial,'a',(s,a)=>s.water===2&&a.has('y')).list
function end(seq,init=initial){let s=init;for(let [i,k] of seq)s=options(s,i)[k].next;return s}
let jar=measure(end(first)),toBell=first.concat(jar)
let toGarden=search(end(toBell),'chime',(s,a)=>a.has('z')).list,side=toBell.concat(toGarden),finish=search(end(side),'z').list
scripts.push(side.concat(finish))
let stages=[]
for(let [j,seq] of scripts.entries()){
 ui.start(true,initial);g.intro=0 // Full regression of both existing save routes.
 for(let [i,k] of seq){
  act(i,k)
  if(!j)stages.push({at:g.at,s:g.s,visited:g.visited.slice(),count:g.count})
  if(j&&g.count===toBell.length)walk('chime')
  if(j&&g.count===side.length)walk('z')
 }
 walk('end');for(let i=0;i<270;i++)step()
 assert(g.done&&g.won)
 if(j)assert.equal(g.memories.length,2)
 console.log(j?'雙支線通關':'主線通關',g.count,'次操作，回憶',g.memories.length)
}
ui.start(true);g.intro=0
const routeBudget=search(g.s,g.at).list.length+20
while(!g.s.final&&g.count<routeBudget){let hint=hints(g);act(hint.id,hint.index)}
assert(g.s.final)
walk('end')
console.log('循羅盤走到日心',g.count,'次操作')
let samples=0,buttons=0
for(const [w,h] of [[390,844],[430,932],[844,390],[1366,768],[1920,1080]]){
 resize(w,h)
 for(let stage of stages){
  g.resetTo(stage);g.visited=stage.visited;g.intro=0;g.step(1/24)
  ui.refresh();ui.pins();let {boxes,svg}=ui.paint()
  assert(!svg.includes('NaN'))
  for(let [id,x,y,ww,hh] of boxes){
   if(x<0)continue
   assert(x+ww<=w+1&&y+hh<=h&&ww>=44&&hh>=44,id+' '+[x,y,ww,hh].join('/'))
   buttons++
  }
  const head=g.foot.clone().addScaledVector(cam.up,1.63).project(cam)
  assert(Math.abs(head.x)<1&&Math.abs(head.y)<1&&Math.abs(head.z)<=1)
  samples++
 }
}
console.log({steps,animations,maxError,samples,buttons})

