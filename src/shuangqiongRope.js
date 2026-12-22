import {Batch,group,brass,ink,teal,ivory,H,PI,smooth} from './world.js'
import {activeHall} from './shuangqiong.js'
const water=0x60e7ed

// 曲柄在西牆，雙穹室只有朝外停在第一格才和它相接。
// 兩座輪架沿橋同一側，避開半徑 3.04 的圓座和金線。
export function rigging(nodes,drum,carriage){
 const key=group(nodes.key,2.46,.64,2.57)
 const shoe=group(carriage,2.46,.64,-2.57)
 for(const anchor of [key,shoe]){
  const d=anchor===key?-1:1
  new Batch().box(brass,0,-.89,d*.65,.28,.19,1.62)
   .cyl(teal,0,-.49,0,.14,.83,10)
   .cyl(ink,0,0,0,.426,.18,18)
   .hoop(brass,0,.11,0,.41,.061,H,0,20)
   .cyl(water,0,.13,0,.17,.13,10).bake(anchor)
 }
 const handle=new Batch().box(brass,.24,.23,0,.72,.11,.12)
  .cyl(water,.54,.38,0,.086,.34,8).bake(key)
 const length=12-2*2.57
 const belts=[]
 for(const mode of [0,1,2]){
  const belt=new Batch()
  for(const d of [-1,1]){
   if(!mode){
    for(const z of [.61,length-.61])belt.box(brass,.42*d,0,z,.09,.09,1.22)
   }else{
    const span=mode===2?-.84*d:0
    belt.box(water,.42*d+span/2,.057*d,length/2,.077,.077,
     Math.hypot(span,length),Math.atan2(span,length))
   }
  }
  belts.push(belt.bake(key))
 }
 // 三道白石卡槽固定在長軌，青色滑塊和實屋共用車架。
 const stops=new Batch()
 for(const z of [0,12,24]){
  stops.box(ivory,2.41,10.69,z,.69,.29,1.16)
  for(const d of [-1,1])stops.box(brass,2.41,10.55,z+.49*d,.76,.18,.13)
 }
 const track=stops.bake(drum)
 const slider=new Batch().cyl(brass,2.41,2.4,0,.39,.24,12)
  .cyl(teal,2.41,2.56,0,.28,.11,12)
  .hoop(water,2.41,2.63,0,.21,.043,H,0,14)
  .cyl(ivory,2.41,2.65,0,.096,.11,8)
  .box(brass,2.41,1.61,0,.2,1.31,.27)
  .box(teal,2.41,.89,-1.26,.2,.21,2.78).bake(carriage)
 function update(s,id,anim,display){
  const near=!s.small&&!activeHall(s)&&(id==='room'||id==='key'||id==='bolt')
  track.visible=slider.visible=!!(near&&(s.hook||s.house===1))
  shoe.visible=track.visible
  key.visible=near&&s.house===1&&s.inside===1&&!s.rail
  if(!key.visible)return
  handle.rotation.y=-PI*.77*s.hook
  const switching=anim?.kind==='screw'
  const f=switching?anim.fraction:0
  const mode=f>.5?anim.next.hook:display.hook
  for(const [k,m] of belts.entries()){
   m.visible=k===mode
   if(m.visible)m.scale.z=switching ? .015+.985*smooth(Math.abs(f*2-1)):1
  }
 }
 return {update,key,shoe,track,slider,belts}
}
