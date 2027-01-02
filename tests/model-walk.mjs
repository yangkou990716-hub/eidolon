import assert from 'node:assert/strict'
import {install,load,ready,$,resize,menuButton} from './runtime.mjs'
import {journeyStart,options,search} from '../src/instrument.js'
import {atLanding} from '../src/navigation.js'
install()
const {ui}=await load('interface.js'),{g}=ui
const {T,v,cam}=await load('world.js')
await ready()
let s=journeyStart
for(const [id,k] of search(s,'a').list){
 const a=options(s,id)[k]
 if(a.label==='進入模型')break
 s=a.next
}
function start(state=s){
 g.saved={at:'room',s:state,visited:['a','n','room'],stack:[],count:18}
 ui.start();g.step(.03)
}
function transfer(){
 const before=structuredClone([g.snapshot(),g.stack])
 ui.menu('transfer')
 $('menu').children.find(b=>b.textContent==='讀入並取代進度').click()
 assert.ok(!ui.paused)
 assert.deepEqual([g.snapshot(),g.stack],before)
 g.step(.04)
}
function press(label,cancel=false){
 ui.refresh()
 const {boxes,svg}=ui.paint()
 assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
 const i=$('dock').children.findIndex(b=>b.textContent.includes(label))
 assert.ok(i>=0,label)
 const button=$('dock').children[i],[,left,top,w,h]=boxes.find(([id])=>id==='act'+i)
 assert.ok(w>=44&&h>=44&&left>=0&&top>=0&&left+w<=innerWidth&&top+h<=innerHeight)
 button.getBoundingClientRect=()=>({left,top,right:left+w,bottom:top+h})
 const e={pointerId:7,isPrimary:true,pointerType:'touch',clientX:left+w/2,clientY:top+h/2,timeStamp:0}
 button.onpointerdown(e)
 if(cancel)button.onpointermove({...e,clientX:left-1})
 button.onpointerup({...e,timeStamp:90});button.click()
 if(cancel){assert.ok(!g.pending&&!g.anim);return}
 if(label==='進入模型'&&ui.paused){
  assert.equal($('menu').dataset.page,'fitting/room')
  for(const choice of ['東窗','一格','朝外','試接窗榫'])menuButton(choice).click()
  assert.ok(!ui.paused)
 }
 assert.ok(g.anim||g.pending)
 for(let n=0;g.anim||g.pending;n++){
  assert.ok(n<180)
  g.step(1/30)
 }
 g.step(.03)
}
let frames=0,rays=0,longest=0
function check(){
 assert.ok(g.locate(g.pos.clone()))
 const root=g.pilot.root,p=root.position,up=cam.up
 const meshes=[]
 g.city.workshop.model.traverseVisible(m=>{if(m.isMesh)meshes.push(m)})
 const hit=(origin,dir,distance)=>{
  const ray=new T.Raycaster(origin,dir,0,distance)
  ray.layers.enableAll();rays++
  return ray.intersectObjects(meshes,false)[0]
 }
 assert.ok(hit(p.clone().addScaledVector(up,.04),up.clone().negate(),.065),'腳下沒有橋面')
 for(const [x,z] of [[0,0],[.067,0],[-.067,0],[0,.067],[0,-.067]]){
  const foot=v(x,.022,z).applyQuaternion(g.frame()).add(p)
  const block=hit(foot,up,.32)
  assert.ok(!block,'碰到模型 '+block?.point.toArray())
 }
 const screen=p.clone().addScaledVector(up,.15).project(cam)
 assert.ok(Math.max(Math.abs(screen.x),Math.abs(screen.y),Math.abs(screen.z))<1)
 frames++
}
function cross(dir,side,hz){
 const stick=$('stick'),dest=dir===1?'pin':'room'
 const steer=(x,y)=>stick.onpointerdown({pointerId:5,clientX:54+34*x,clientY:innerHeight-64+34*y})
 if(typeof side==='number'&&side){
  steer(0,side)
  for(let n=0;n<hz*.2;n++)g.step(1/hz)
 }
 const t=g.time
 steer(dir,side==='diagonal'?dir:0)
 let midway=false
 for(let n=0;g.at!==dest;n++){
  assert.ok(n<4*hz,'無法走到'+[dest,side,hz,...g.pos.toArray(),...g.stick])
  g.step(1/hz);check()
  if(!atLanding(g)&&!midway){
   midway=true
   assert.ok(!g.command(dir===1?2:0))
   assert.equal(g.saved.at,g.at)
  }
 }
 stick.onlostpointercapture()
 assert.ok(midway&&atLanding(g))
 longest=Math.max(longest,g.time-t)
}
for(const [w,h,hz] of [[320,568,12],[390,844,30],[844,390,60]]){
 resize(w,h)
 for(const side of [0,1,-1,'diagonal']){
  start()
  press('進入模型')
  assert.ok(g.s.small)
  cross(1,side,hz)
  press('抽出窗榫',true)
  assert.equal(g.s.latch,0)
  press('抽出窗榫')
  assert.equal(g.s.latch,1)
  cross(-1,side,hz)
  press('回到房間')
  assert.deepEqual(g.s,{...s,latch:1})
 }
 transfer()
 for(const [at,small,latch] of [['room',1,1],['pin',1,0],['room',0,0]]){
  g.undo();g.step(.03)
  assert.equal(g.at,at)
  assert.deepEqual(g.s,{...s,small,latch})
  transfer()
 }
}
// 舊模型內只有 room，已抽榫的存檔不應因新增站位而重新鎖住。
for(const latch of [0,1]){
 start({...s,small:1,latch});transfer()
 assert.equal(g.at,'room')
 press('回到房間')
 assert.deepEqual(g.s,{...s,latch})
}
console.log('模型短橋雙向觸控、取消、讀檔及復原',{frames,rays,longest})

// 配重下降前後仍是同一條連線。面向雙穹室，直式觸控一筆進入房間。
resize(390,844)
for(const offset of [0,-.22,.22]){
 start({...s,house:2,rail:1,shutter:0})
 g.resetTo({...g.snapshot(),at:'bolt'})
 g.step(.03)
 await press('放下配重')
 const stick=$('stick')
 stick.onpointerdown({pointerId:5,clientX:54+34*offset,clientY:innerHeight-98})
 for(let j=0;j<75&&!((g.at==='room')&&atLanding(g));j++)g.step(1/30)
 stick.onlostpointercapture()
 assert.equal(g.at,'room')
 assert.ok(atLanding(g))
}

// 逆著金線回望，在圓座兩側沿邊轉向。肩線至鏡頭間不能留有橫梁。
for(const yaw of [0,Math.PI,Math.PI/2,-Math.PI/2]){
 for(const theta of [0,.6,2.54,Math.PI,-.6,-2.54]){
  g.resetTo({s,at:'bolt',count:20})
  g.pos.add(v(2.54*Math.cos(theta),0,2.54*Math.sin(theta)).applyQuaternion(g.frame()))
  g.manual=true;g.cy=g.yaw=yaw;g.cp=g.pitch=yaw===Math.PI?.77:.51
  for(let j=0;j<8;j++)g.step(.05)
  const meshes=[]
  g.city.root.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
  const head=g.pilot.root.position.clone().addScaledVector(cam.up,1.23)
  const ray=new T.Raycaster(cam.position,head.clone().sub(cam.position).normalize(),0,head.distanceTo(cam.position)-.03)
  ray.layers.enableAll()
  assert.ok(!ray.intersectObjects(meshes,false).length,'配重外緣遮擋 '+[yaw,theta])
 }
}

// 縮小之後，遮擋物可能是外屋的軌條。從圓座右沿檢查整個場景。
for(const z of [-.2,0,.25]){
 start({...s,small:1,latch:1})
 g.pos.add(v(.57,0,z).applyQuaternion(g.frame()))
 g.step(.04)
 const head=g.pilot.root.position.clone().addScaledVector(cam.up,.17)
 const ray=new T.Raycaster(cam.position,head.clone().sub(cam.position).normalize(),0,head.distanceTo(cam.position))
 ray.layers.enableAll()
 const meshes=[]
 g.city.root.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
 assert.equal(ray.intersectObjects(meshes,false).length,0,'模型入口遭軌條遮擋')
}
