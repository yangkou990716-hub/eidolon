import assert from 'node:assert/strict'
import {install,load,ready,resize,emit,$} from './runtime.mjs'
install(1536,730)
const {ui}=await load('interface.js'),{g}=ui
await ready()
const dt=1/30
function advance(seconds,check){
 for(let i=0;i<Math.round(seconds/dt);i++){g.step(dt);check?.()}
}
function press(key,time,check){
 emit('keydown','Key'+key);advance(time,check);emit('keyup','Key'+key)
}
function arrive(){
 ui.start(true);advance(3.5)
 press('W',3.4);advance(.4)
 press('E',.1);assert.equal(g.anim.duration,6.3);advance(7.4)
 press('W',3.2);assert.equal(g.at,'w')
}
const trials=[]
for(const pause of [0,.2,.5,1]){
 arrive();advance(pause)
 const angle=Math.round(g.cy*180/Math.PI)
 let back=false
 press('D',3,()=>{if(g.at==='o')back=true})
 trials.push({pause,angle,end:g.at,back})
}
console.table(trials)
for(const {angle,end,back} of trials){assert(Math.abs(angle)<1);assert(!back);assert.equal(end,'c')}
resize(390,844)
arrive();advance(1)
const event=(x,y)=>({pointerId:5,clientX:x,clientY:y})
const view=$('view')
view.onpointerdown(event(110,220));view.onpointermove(event(240,255));view.onpointerup(event(240,255));view.onlostpointercapture(event(240,255))
advance(1);assert(Math.abs(g.cy+.78)<.01);assert(g.manual)
press('R',.1);advance(1);assert(Math.abs(g.cy)<.01)
function steer(x,y,seconds){
 $('stick').onpointerdown(event(54+36*x,innerHeight-64+36*y))
 advance(seconds,()=>{assert(g.locate(g.pos.clone()));assert.equal(g.route.length,0)})
 $('stick').onlostpointercapture()
 advance(.35)
}
steer(1,0,2.72);assert.equal(g.at,'c')
press('E',.1);advance(4);assert(g.s.claw&&g.at==='c')
steer(-1,0,4.25);assert.equal(g.at,'w')
steer(0,1,3.1);assert.equal(g.at,'o')
console.log('Touch, manual drag, R, hook and return passed')

// Walk from the title with continuous real movement input, including
// the return bend. A press may be released without leaving a queued route.
for(const touch of [false,true]){
 resize(...(touch?[390,844]:[1366,768]))
 arrive()
 press('D',3);advance(.25)
 press('E',.1);advance(4)
 assert(g.s.claw&&g.at==='c')
 const yaw=g.cy
 const start=()=>touch?$('stick').onpointerdown(event(18,innerHeight-64)):emit('keydown','KeyA')
 const stop=()=>touch?$('stick').onlostpointercapture():emit('keyup','KeyA')
 start()
 let sawCorner=false,sawApproach=false
 advance(8,()=>{
  assert(g.locate(g.pos.clone()))
  assert(!g.route.length&&!g.pending)
  assert(Math.abs(g.cy-yaw)<.001)
  if(!sawCorner&&g.at==='w'&&g.pos.y<1){
   ui.refresh();ui.pins()
   const {svg}=ui.paint()
   assert(!svg.includes('data-exit="c"')&&!svg.includes('>牽引栓<'))
   assert.match(svg,/銅鏈繃向哪個圓環/)
   assert.doesNotMatch(svg,/data-exit=|沿金線回初始鉸橋/)
   sawCorner=true
   if(touch){
    stop()
    const here=g.pos.clone()
    advance(.35)
    assert(g.pos.equals(here))
    start()
   }
  }
  if(!sawApproach&&g.at==='o'&&g.pos.z< -4){
   ui.refresh();ui.pins()
   const {svg}=ui.paint()
   assert.match(svg,/新手任務 5/)
   assert(!svg.includes('切換導軌'))
   sawApproach=true
  }
 })
 stop();advance(.3)
 assert(sawCorner&&sawApproach)
 assert.equal(g.at,'o')
 assert(g.pos.length()<.12)
 ui.refresh();ui.pins()
 assert.match(ui.paint().svg,/切換導軌/)
 press('F',.1);advance(1.5)
 assert.equal(g.s.channel,1)
}
console.log('Held A, interrupted left stick, stable heading, supported landing and F passed')

// Reduced motion keeps the camera with the moving traveller, while a
// static diagram still shows which socket is now connected.
const {cam}=await load('world.js')
g.prefs.reduce=true
resize(844,390)
arrive();press('D',3);advance(.3)
press('E',.1);advance(3,()=>{
 if(g.anim&&g.at==='c')assert(cam.position.y>10)
})
assert(g.s.claw&&g.at==='c')
ui.refresh();ui.pins()
assert.match(ui.paint().svg,/◇ 接倒庭/)
console.log('Reduced motion keeps the hook diagram without a flyby')
