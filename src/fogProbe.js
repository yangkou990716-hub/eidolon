// Standalone measurement entry only. Keep it out of the shipping module list.
import {Passage} from './passage.js'
import {journeyStart,search,options,regions,zones} from './instrument.js'
import {Batch,scene,cam,ren,v,smooth,shadows} from './world.js'
import {exposure} from './light.js'
import {pier} from './works.js'
import {runFrames} from './frame.js'
import * as sound from './echo.js'

const game=new Passage()
game.save=()=>{} // Never write the benchmark's synthetic progress.
game.start(true)
game.prefs.guide=false

// Sample the first visit to each mechanism on the current main route.
const stops=new Map([['a',journeyStart]])
let state=journeyStart
for(const [id,k] of search(state,'a').list){
 if(['n','g','room','hub'].includes(id)&&!stops.has(id))stops.set(id,state)
 state=options(state,id)[k].next
}
stops.set('end',state)
const views=['fog',...stops.keys(),'control']
const stones=new Batch()
const first=v(3,0,22)
for(const point of [first,v(-2.5,0,28),v(2,0,34)]){
 stones.save(point.x,point.y,point.z)
 pier(stones,2.48)
 stones.restore()
}
const path=stones.bake(scene)
path.visible=false

const $=id=>document.getElementById(id)
document.body.classList.add('iii')
$('title').hidden=true
const meter=$('meter'),dock=$('dock')
document.body.append(meter,dock)
dock.style.display='flex'
Object.assign(meter.style,{opacity:1,top:'var(--top)',pointerEvents:'none'})
function button(text,action){
 const b=document.createElement('button')
 b.textContent=text
 b.onclick=action
 dock.append(b)
 return b
}
let view=0,struck=-Infinity,drag
function strike(){
 if(view!==0)return
 struck=performance.now()
 sound.start()
 sound.bell(293.66,0,.075)
 // Screen direction follows the camera, even on the opposite side.
 const pan=first.clone().project(cam).x-game.foot.clone().project(cam).x
 sound.coupling('wheel',pan*1.8,1.8)
}
const bell=button('敲鐘',strike)
button('切換鏡頭',()=>place((view+1)%views.length))
addEventListener('keydown',e=>{if(e.code==='KeyQ'&&!e.repeat)strike()})
const canvas=$('view')
canvas.onpointerdown=e=>{
 if(view!==0)return
 canvas.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,yaw:game.yaw}
}
canvas.onpointermove=e=>{
 if(drag?.id===e.pointerId)game.yaw=drag.yaw-.006*(e.clientX-drag.x)
}
canvas.onlostpointercapture=()=>{drag=null}

let label,frame,last,previous,samples
function place(index){
 view=index
 const id=views[index],at=stops.has(id)?id:'a'
 label=id==='fog'?'霧庫':id==='control'?'白石長橋 · 側望':regions[zones[at]]
 bell.hidden=view!==0
 struck=-Infinity
 drag=null
 game.resetTo({at,s:stops.get(at)})
 game.won=at==='end'
 game.time=6
 game.manual=true
 game.intro=0
 if(id!==at)game.yaw=game.cy=Math.PI
 for(let j=0;j<42;j++)game.step(1/12)
 frame=0
 last=null
 samples=new Map()
}
function resize(){
 cam.aspect=innerWidth/innerHeight
 cam.updateProjectionMatrix()
 ren.setPixelRatio(1)
 ren.setSize(innerWidth,innerHeight,false)
 shadows(1024)
 place(view)
}
addEventListener('resize',resize)
document.addEventListener('visibilitychange',()=>{last=null;sound.pause(document.hidden)})
resize()

// Three resets its counters per pass by default. Include the shadow pass.
if(!ren.soft)ren.info.autoReset=false
function record(key,ms){
 const s=samples.get(key)??{times:[],calls:0,faces:0}
 samples.set(key,s)
 s.times.push(ms)
 if(s.times.length>120)s.times.shift()
 if(!ren.soft){
  s.calls=Math.max(s.calls,ren.info.render.calls)
  s.faces=Math.max(s.faces,ren.info.render.triangles)
 }
 const fps=1000*s.times.length/s.times.reduce((a,b)=>a+b,0)
 s.text=key+'　'+fps.toFixed(2)+' FPS'+(ren.soft?'':'　峰值 '+s.calls+' 次繪製 · '+s.faces+' 面')
}
runFrames(now=>{
 const dt=last===null?0:now-last
 if(frame>6&&dt>0)record(previous,dt)
 last=now
 game.step(Math.min(dt/1000,.2))
 const age=(performance.now()-struck)/1000
 const wasVisible=path.visible
 path.visible=age<3
 if(view===0||views[view]==='control'){
  // Use the star chamber's existing mist in both matched views.
  exposure(cam,1,4)
  if(view===0)cam.userData.light[6]+=.103*(1-smooth((3-age)/.85))
 }
 previous=view===0?(path.visible?'顯形':'霧中'):'基準'
 if(!ren.soft)ren.info.reset()
 game.photo(frame%2===0||wasVisible!==path.visible)
 frame++
 meter.textContent=[label+'　'+canvas.width+'×'+canvas.height+'　'+(ren.soft?'WASM':'WebGL 2'),
  ...Array.from(samples.values(),s=>s.text)].join('\n')
})
