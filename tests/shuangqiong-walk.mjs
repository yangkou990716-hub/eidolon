import assert from 'node:assert/strict'
import {journeys,samples,entry} from './shuangqiong.mjs'
import {area,bridges,modelScale,options} from '../src/instrument.js'
import {widthOf} from '../src/support.js'
import {install,load,ready,resize,$} from './runtime.mjs'
install()
const {ui}=await load('interface.js'),{g}=ui
const {T,v,cam}=await load('world.js')
await ready()
ui.start(true)
const center=id=>{const {x,y,z}=g.p[id];return v(x,y,z)}
const point=(x,z)=>v(x,0,z).applyQuaternion(g.frame())
let cases=0,frames=0,longest=0,rays=0
const seen=new Set()
for(const s of samples)for(const [i,j,kind] of bridges(s)){
 if(!area(bridges(s),"room").has(i))continue
 const key=[s.hall,s.small,i,j].join('/')
 if(seen.has(key))continue
 seen.add(key)
 g.resetTo({s,at:i});g.step(.04)
 const scale=s.small?modelScale:1
 const {inner}=g.city.workshop.halls
 const origin=s.small?inner.getWorldPosition(v()):center('room')
 const meshes=[]
 // 全景也要檢查。先依包圍盒排除不可能碰到本段的遠景。
 const bounds=new T.Box3().setFromPoints([i,j].map(id=>center(id).sub(center('room'))
  .multiplyScalar(scale).add(origin))).expandByScalar(3*scale)
 g.city.root.traverseVisible(o=>{
  if(!o.isMesh)return
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  if(bounds.intersectsBox(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)))meshes.push(o)
 })
 const up=v(0,1,0).applyQuaternion(g.frame())
 const ray=new T.Raycaster();ray.layers.enableAll()
 function supported(){
  const foot=g.pos.clone().sub(center('room')).multiplyScalar(scale).add(origin)
  ray.set(foot.clone().addScaledVector(up,.26*scale),up.clone().negate())
  ray.far=.29*scale
  assert.ok(ray.intersectObjects(meshes,false).length,'腳下懸空 '+[key,...foot.toArray()])
  ray.set(foot.clone().addScaledVector(up,.26*scale),up)
  ray.far=1.61*scale
  assert.equal(ray.intersectObjects(meshes,false).length,0,'碰到機關 '+[key,...foot.toArray()])
  rays+=2
 }
 for(const [from,to] of [[i,j],[j,i]]){
  const edge=widthOf(kind)/2-.48
  for(const [start,end] of [[0,0],[edge,edge],[-edge,-edge],[edge,-edge],[-edge,edge]]){
   g.at=from;g.speed=0;g.cy=0
   const dir=center(to).sub(center(from)).applyQuaternion(g.frame().invert()).normalize()
   const side=point(-dir.z,dir.x)
   g.pos.copy(center(from)).addScaledVector(side,start)
   const dest=center(to).addScaledVector(side,end)
   const vec=dest.clone().sub(g.pos).applyQuaternion(g.frame().invert()).normalize()
   g.stick=[vec.x,vec.z]
   for(let n=0;dest.distanceTo(g.pos)>.085;n++){
    assert.ok(n<300,'走不過 '+[key,from,start,end])
    g.walk(1/60)
    assert.ok(g.locate(g.pos.clone()))
    if(n%5===0)supported()
    frames++
   }
   assert.equal(g.at,to)
   cases++
  }
 }
 g.stick=[0,0]
}
console.log({cases,frames,rays})

// 走完整條路，每道題都在模型內匯出再匯入，最後逐步復原回東窗。
const initial={...entry,hall:0}
g.saved={at:'room',s:initial,count:24,stack:[],visited:['a','n','room']}
ui.start()
function run(k){
 assert.ok(g.command(k))
 for(let j=0;g.anim||g.pending;j++){
  assert.ok(j<240)
  g.step(1/30)
 }
 g.step(.04)
}
function transfer(){
 const expected=structuredClone([g.snapshot(),g.stack])
 ui.menu('transfer')
 $('menu').children.find(b=>b.textContent==='讀入並取代進度').click()
 assert.ok(!ui.paused)
 assert.deepEqual([g.snapshot(),g.stack],expected)
 g.step(.04)
}
run(options(initial,'room').findIndex(a=>a.next?.hall===1))
for(const [h,nodes] of journeys.entries()){
 if(!h)continue
 resize(...(h%2?[390,844]:[844,390]))
 let saved=false
 for(const {state,id,k,walk} of nodes){
  assert.deepEqual(g.s,state)
  const begin=g.time
  g.route=walk.slice(1)
  while(g.route.length){
   g.step(1/30)
   assert.ok(g.time-begin<30)
   assert.ok(g.locate(g.pos.clone()))
   const pt=g.pilot.root.position.clone().addScaledVector(cam.up,g.s.small?.1:.84).project(cam)
   assert.ok(Math.max(Math.abs(pt.x),Math.abs(pt.y),Math.abs(pt.z))<1,[h,id,...pt.toArray()])
  }
  longest=Math.max(longest,g.time-begin)
  assert.equal(g.at,id)
  if(g.s.small&&id!=='room'&&!saved){transfer();saved=true}
  ui.refresh()
  const {boxes,svg}=ui.paint()
  assert.doesNotMatch(svg,/undefined|NaN|Infinity/)
  assert.ok(boxes.some(([name,x,y,w,d])=>name==='act'+k&&x>=0&&y>=0&&w>=44&&d>=44&&x+w<=innerWidth&&y+d<=innerHeight))
  run(k)
 }
 assert.ok(saved)
}
transfer()
assert.equal(g.s.hall,8)
assert.equal(g.at,'room')
const stack=structuredClone(g.stack)
for(const snap of stack.reverse()){
 g.undo()
 assert.deepEqual(g.snapshot(),snap)
}
assert.deepEqual(g.s,initial)
console.log('七廊全程，最長步行',longest.toFixed(2),'秒，復原',stack.length,'步')

// 兩輪之間的青索與實橋平行。曲柄端不動，另一端跟著車架。
const {rope}=g.city.workshop.observatory
const first={...entry,hall:0,house:1,rail:0,inside:1,shutter:0,latch:0}
for(const hook of [0,1,2]){
 g.resetTo({at:'key',s:{...first,hook}});g.step(.05)
 assert(rope.key.visible&&rope.shoe.visible)
 assert.deepEqual(rope.belts.map(m=>m.visible),[0,1,2].map(k=>hook===k))
 const a=rope.key.getWorldPosition(v()),b=rope.shoe.getWorldPosition(v())
 assert(a.clone().add(v(0,0,6.86)).distanceTo(b)<1e-6)
 assert(a.y-g.p.key.y>2)
}
for(const rail of [0,1,2]){
 g.resetTo({at:'room',s:{...first,rail,hook:2}});g.step(.05)
 assert.equal(rope.key.visible,!rail)
 assert.equal(rope.slider.getWorldPosition(v()).z,g.p.room.z)
}
for(const s of [entry,{...first,small:1},{...first,house:0,inside:0,hook:0}]){
 g.resetTo({at:'room',s});g.step(.05)
 for(const m of [rope.key,rope.shoe,rope.slider,rope.track])assert(!m.visible)
}

// #39 從天窗貼著負 Z 側進屋，回望天窗。門框本來有淡出旗標，
// 仍然會蓋住整個人，所以直接測鏡頭到身體，不以旗標判定。
const arrival={...first,house:0,inside:0,hook:0}
const viewRay=new T.Raycaster()
viewRay.layers.enableAll()
let sightlines=0
for(const size of [[390,844],[844,390],[1366,768]]){
 resize(...size)
 g.resetTo({at:'room',s:arrival});g.intro=0;g.manual=true
 for(const [x,z,yaw,pitch] of [
  ...[4.5,4,3.5,3,2].map(x=>[x,-1.08,-1.57,.32]),
  [2.5,0,-1.57,.51],[1.35,-1.66,-2.16,.32],[-1.6,-1.4,2.62,.32],[0,0,1.57,.51]
 ]){
  g.pos.copy(center('room')).add(v(x,0,z))
  g.cy=g.yaw=yaw;g.cp=g.pitch=pitch
  for(let i=0;i<4;i++)g.step(.05)
  assert.ok(g.locate(g.pos.clone()))
  assert.ok(g.city.nodes.room.children[0].visible)
  assert.ok(g.city.links.get('door-room-span').visible)
  const visible=[]
  g.city.root.traverseVisible(m=>{if(m.isMesh)visible.push(m)})
  for(const [dx,h] of [[0,.42],[-.34,1.09],[.34,1.09],[0,1.23],[0,1.74]]){
   const target=v(dx,0,0).applyQuaternion(cam.quaternion).add(g.foot).addScaledVector(cam.up,h)
   viewRay.far=target.distanceTo(cam.position)-.03
   viewRay.set(cam.position,target.sub(cam.position).normalize())
   const block=viewRay.intersectObjects(visible,false)[0]
   assert.ok(!block,'雙穹室遮擋 '+[...size,x,z,yaw,pitch,dx,h,block?.point.toArray()])
   sightlines++
  }
 }
 g.cy=g.yaw=0;g.cp=g.pitch=.51;g.step(.05)
 assert.ok(g.city.workshop.model.visible&&g.city.nodes.room.children[1].visible)
}
console.log('雙穹室視線',sightlines)

// 不開星圖，從到站到入模只看一般操作畫面。橋一接通應改指目的地。
resize(390,844)
for(const [s,expect] of [
 [arrival,/曲柄在西牆外側，第1格/],
 [{...first,hook:0},/可走到 · 壁上曲柄/],
 [first,/配重在地底外側，第2格/],
 [{...first,house:2,rail:1},/可走到 · 天井配重/],
 [{...entry,hall:0,latch:0},/窗榫在模型裡的東窗背面/]
]){
 g.resetTo({at:'room',s});g.step(.05)
 ui.refresh();ui.pins()
 assert.match(ui.paint().svg,expect)
}
