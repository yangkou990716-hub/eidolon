import assert from 'node:assert/strict'
import {install,load,ready,$,emit,resize} from './runtime.mjs'
import {journeyStart,options,search} from '../src/instrument.js'
install()
const {ui}=await load('interface.js'),{g}=ui
const {cam,T,v}=await load('world.js')
await ready()
ui.start(true)
const view=$('view')
let s=journeyStart,checks=0
const docks=[]
for(const [id,k] of search(s,'a').list){
 const a=options(s,id)[k]
 if(id==='l'&&s.orbit===3)docks.push(s,a.next)
 s=a.next
}
assert.equal(docks.length,4)
// Look back over the return lane at minimum zoom. The old diamond crossed
// the traveller's shoulder and the camera ray, even at a legal position.
g.resetTo({s:docks.find(s=>s.link),at:'l',count:40})
g.intro=0;g.manual=true;g.cy=g.yaw=0;g.cp=g.pitch=.09;g.cz=g.zoom=6.2
g.pos.set(-25.99,0,-49.6)
assert(g.locate(g.pos.clone()))
for(let i=0;i<12;i++)g.step(.05)
const chest=g.foot.clone().addScaledVector(cam.up,.93)
const sight=new T.Raycaster(chest,cam.position.clone().sub(chest).normalize(),0,chest.distanceTo(cam.position))
sight.layers.enableAll()
const solids=g.city.nodes.l.children.filter(m=>m.isMesh&&m.visible)
assert(!sight.intersectObjects(solids,false).length,'clutch marker obscures return lane')
// Cross both seams of the inverted platform between the boat and the hub.
for(const dir of [-1,1])for(const offset of [0,1.09,-1.09,'diagonal']){
 g.pos.set(-24+dir*4,0,-50+(Number(offset)||0))
 g.speed=0
 const code=dir>0?'KeyD':'KeyA'
 emit('keydown',code)
 for(let i=0;i<48&&(g.pos.x+24)*dir>-4;i++){
  if(offset==='diagonal'&&[9,15].includes(i))emit(i===9?'keydown':'keyup','KeyS')
  g.step(.05)
  assert(g.locate(g.pos.clone())&&Math.abs(g.pos.y)<1e-6)
 }
 emit('keyup',code)
 assert((g.pos.x+24)*dir<=-4,'clutch traversal stalled: '+g.pos.toArray())
}
const key=k=>{emit('keydown',k);emit('keyup',k)}
for(const [type,w,h] of [['touch',390,844],['mouse',1366,768]]){
 resize(w,h)
 const send=(name,id,x,y)=>view['onpointer'+name]({pointerType:type,pointerId:id,clientX:x,clientY:y})
 const end=i=>{send('up',i,100,140);view.onlostpointercapture({pointerId:i})}
 for(const s of docks){
  g.resetTo({s,at:'l',count:10});g.intro=0;g.manual=true;g.survey=false
  g.time=(Math.PI*4-1-3*Math.PI/2)/.41-.05
  g.cy=g.yaw=1.5;g.cp=g.pitch=.37;g.cz=g.zoom=7;g.step(.05)
  // At maximum lift the deployed piston cap previously came up through
  // the underside of the clutch. Check solid geometry even if faded.
  const meshes=[]
  g.city.root.traverseVisible(m=>{if(m.isMesh&&m.geometry.attributes.tint&&m.layers.mask)meshes.push(m)})
  const up=v(0,1,0).applyQuaternion(g.frame())
  assert(up.y<-.99)
  const foot=v(-24,0,-51)
  assert(g.locate(foot.clone()))
  const ray=new T.Raycaster(foot.clone().addScaledVector(up,2.25),up.clone().negate(),0,2.47)
  ray.layers.enableAll()
  const hits=ray.intersectObjects(meshes,false)
  assert(hits.length&&hits[0].distance>=1.91,'clutch body blocked at '+hits[0]?.distance)
  for(const zoom of [6.2,16.8,33]){
   if(type==='mouse')view.onwheel({deltaY:(zoom-g.zoom)/.015})
   else{
    send('down',1,30,200);send('down',2,90,200)
    send('move',2,30+60*g.zoom/zoom,200);end(2);end(1)
   }
   assert(Math.abs(g.zoom-zoom)<.01)
   for(const [dx,dy] of [[115,-80],[150,140],[175,90],[-115,-180]]){
    const yaw=g.yaw
    send('down',1,100,200);send('move',1,100+dx,200+dy);end(1)
    assert.notEqual(g.yaw,yaw)
    for(let i=0;i<5;i++)g.step(.05)
    const subject=g.foot.clone().addScaledVector(up,.93)
    assert(cam.position.distanceTo(subject)>5)
    const screen=subject.project(cam)
    assert(Math.max(Math.abs(screen.x),Math.abs(screen.y))<1&&Math.abs(screen.z)<1)
    assert(g.locate(g.pos.clone()));checks++
   }
  }
  key('Space');assert(g.survey);g.step(.3);key('KeyR');assert(!g.survey)
  const start=g.pos.clone()
  if(type==='touch')g.stick=[.7,-.7]
  else {emit('keydown','KeyD');emit('keydown','KeyW')}
  for(let i=0;i<14;i++){g.step(.04);assert(g.locate(g.pos.clone()))}
  g.stick=[0,0];emit('keyup','KeyD');emit('keyup','KeyW')
  assert(g.pos.distanceTo(start)>.25)
 }
}
console.log('Inverted clutch, piston peak, touch/mouse camera checks',checks)
