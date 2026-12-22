import {mechanism} from './shuangqiongWorks.js'
import {Batch,group,v,teal,ivory,brass,gold,light,red,smooth} from './world.js'
import {activeHall,layout,extension} from './shuangqiong.js'
import {modelScale} from './instrument.js'
import {widthOf,pierRadius} from './support.js'

const water=0x60e7ed
// 共用實屋的局部座標。只建當前需要的石臺與橋，不重建天文臺。
function buildFloor(root,s,tiny){
 const plan=layout(s,tiny),floor=group(root)
 const b=new Batch()
 for(const [id,[x,z]] of Object.entries(plan.points)){
  if(!tiny&&id==='room')continue
  const r=pierRadius(id)
  b.save(x,0,z).cyl(ivory,0,-.24,0,r,.48,32)
   .rim(brass,0,-.4,0,r+.03,.12,.21,32).cyl(teal,0,-.78,0,1.7,.61,16,2.8)
   .rim(brass,0,.012,0,2.36,.064,.024,32)
   .rim(id==='room'?gold:water,0,.023,0,1.14,.11,.04,24)
  for(let n=0;n<24;n++)b.save(0,0,0,0,n*Math.PI/12)
   .box(n%6?brass:gold,0,.019,2.61,n%6?.054:.14,.04,n%6?.21:.42).restore()
  if(!tiny){
   b.cyl(teal,0,-1.85,0,.7,1.66,12,1.85)
    .rim(brass,0,-1.21,0,1.89,.11,.19,24)
    .cyl(brass,0,-2.98,0,.12,.86,12,.76)
   for(let j=0;j<8;j++)b.save(0,0,0,0,j*Math.PI/4)
    .box(brass,0,-1.95,1.25,.105,2.1,.1,0,0,.61).restore()
  }
  if(id==='seal')b.box(teal,0,.021,0,1.18,.04,1.18,Math.PI/4)
   .box(water,0,.05,0,.79,.025,.79,Math.PI/4)
  b.restore()
 }
 if(b.p.length)b.bake(floor)
 const decks=plan.links.map(([i,j])=>{
  const [x,z]=plan.points[i],[u,w]=plan.points[j],d=Math.hypot(u-x,w-z)
  const g=group(floor,(x+u)/2,0,(w+z)/2)
  g.rotation.y=Math.atan2(u-x,w-z)
  const width=widthOf('gallery'),len=d-4.72
  const deck=new Batch().box(ivory,0,-.2,0,width,.4,len)
   .box(gold,0,.036,0,.14,.04,d-2.2)
  for(const sign of [-1,1]){
   deck.box(brass,sign*(width/2-.05),-.11,0,.12,.22,len)
   deck.box(teal,sign*.92,-.47,0,.31,.2,len)
  }
  const joints=Math.ceil(len/1.24)
  for(let n=1;n<joints;n++)for(const d of [-1,1])
   deck.box(brass,d*.81,.013,len*(n/joints-.5),1.32,.012,.035)
  const gap=new Batch()
  for(let k=0;k<6;k++)gap.box(red,0,.06,(k-2.5)*len/6,.11,.044,len/11)
  return [deck.bake(g),gap.bake(g)]
 })
 const adjust=mechanism(floor,s.hall,tiny,plan.points)
 return {floor,show(s,motion){
  adjust(motion)
  layout(s,tiny).links.forEach(([,id,on],i)=>{
   const [span,breaks]=decks[i]
   span.visible=on;breaks.visible=!on
  })
 }}
}
export function buildHalls(room,model){
 const outer=group(room),inner=group(model,0,.63,0)
 inner.scale.setScalar(modelScale)
 const original=model.children.filter(o=>o!==inner)
 const lamps=room.children[1]
 const cache=new Map()
 // 向屋背推出原座，避開固定鼓架。原座收回原來的軌端，不更動繞索。
 // 支架只從腳下承托模型，避免在圓座上方穿過旅人。
 const spindle=new Batch().cyl(teal,0,-1.92,0,1.3,2.6,20,2.41)
  .cyl(brass,0,-3.4,0,1.51,.36,20).cyl(teal,0,-5.54,0,.18,4,16,1.13)
  .box(brass,0,-1.02,-2.4,.52,.41,4.6).cyl(teal,0,-.1,-4.5,.36,2.2,12,.58)
 for(const r of [5.4,6.12]){
  spindle.rim(brass,0,-2.5,0,r,.15,.14)
 }
 for(let n=0;n<24;n++){
  spindle.save(0,-2.5,0,0,n*Math.PI/12)
   .box(n%6?brass:light,0,0,5.76,n%6?.08:.25,.21,.77).restore()
 }
 spindle.bake(outer)
 new Batch().cyl(teal,0,-.4,0,1.44,.6,24)
  .rim(brass,0,-.12,0,1.44,.068,.16,32).bake(inner,0,-2.3).scale.setScalar(6)
 let current
 function update(s,anim,display){
  const d=extension(s)
  room.position.y=-d
  const state=anim&&anim.fraction>.5?anim.next:display
  const on=activeHall(state)
  outer.visible=inner.visible=on
  lamps.visible=!on
  if(!on){for(const obj of original.slice(0,-1))obj.visible=true;model.position.set(-2.85,1.13,-2.85);return}
  if(!cache.has(state.hall)){
   const pair=[buildFloor(outer,state,0),buildFloor(inner,state,1)]
   for(const part of pair)part.floor.traverse(m=>{m.userData.instrument=true})
   cache.set(state.hall,pair)
  }
  if(current)for(const part of current)part.floor.visible=false
  current=cache.get(state.hall)
  for(const part of current){part.floor.visible=true;part.show(state,s.hall===state.hall?s:state)}
  model.visible=true;model.position.set(0,1.13,-4.5)
  for(const obj of original)obj.visible=false
 }
 function focus(g,cam,s,up){
  if(!activeHall(g.s))return false
  const k=s.small,body=g.pilot.root,p=g.p.room
  const offset=g.pos.clone().sub(v(p.x,p.y,p.z))
  const origin=inner.getWorldPosition(v())
  const foot=origin.clone().addScaledVector(offset,modelScale)
  body.scale.setScalar(1-(1-modelScale)*k)
  body.position.lerp(foot,k)
  if(!k)return true
  const frame=g.frame(),target=foot.clone().addScaledVector(up,.12)
  const delta=v(0,1.79,1.44).multiplyScalar(cam.aspect<1?1.42:1).applyQuaternion(frame)
  const t=g.prefs.reduce?+(k>.5):smooth(k)
  cam.position.lerp(target.clone().add(delta),t)
  cam.up.copy(up);cam.lookAt(g.pos.clone().lerp(target,t));cam.updateMatrixWorld()
  return true
 }
 return {update,focus,outer,inner}
}
