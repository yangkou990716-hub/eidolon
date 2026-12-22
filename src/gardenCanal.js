import {Batch,group,brass,gold,ivory,teal,light,red,PI} from './world.js'
import {inPool} from './garden.js'

// 兩段渡槽銜接同一條水脈。沒有水時只留空槽，錯位時在兩端顯出斷口。
export function westCanal(root){
 const route=group(root),blue=0x60e7ed
 function channel(x,z,dx,dz){
  const axis=group(route,x,20.24,z),length=Math.hypot(dx,dz)
  axis.rotation.y=Math.atan2(dx,dz)
  const cradle=new Batch(),filled=new Batch(),gap=new Batch()
  for(const d of [-1,1]){
   cradle.box(brass,d*.49,0,length/2,.072,.06,length-2.7)
   filled.box(gold,d*1.15,-.135,length/2,.079,.04,length-5.2)
   for(let j=0;j<4;j++)gap.box(red,d*.38,0,2.85+j*.64,.102,.06,.33)
  }
  for(let j=2.2;j<length-1.7;j+=1.9){
   for(const d of [-1,1]){
    filled.box(light,.13*d,.027,j,.102,.04,.39,-d*.83)
    cradle.box(teal,.13*d,0,j,.102,.05,.39,-d*.83)
   }
  }
  return {dry:cradle.bake(axis),wet:filled.bake(axis),gap:gap.bake(axis)}
 }
 const west=[channel(0,-86,-12,0),channel(-12,-86,-9,-2)]
 // 泉口與蓄水池共用水滴刻紋，兩片青銅葉片受壓後夾合。
 const seal=new Batch().rim(brass,0,0,0,1.75,.16,.07,32)
 for(let d of [-1,1])seal.box(ivory,d*.28,.02,0,.54,.06,.54,PI/4)
 seal.bake(route,-2.12,20.27,-86).scale.setScalar(.36)
 seal.bake(route,-21,20.25,-88)
 const leaves=[-1,1].map(d=>new Batch().rim(blue,0,0,0,1.43,.125,.068,18,d<0?PI:0,PI)
  .box(teal,d*1.26,.05,0,.36,.1,.36,PI/4).bake(route))
 return s=>{
  route.visible=s.pool!=null&&!inPool(s)&&!s.final&&!s.link&&s.lift===2
  if(!route.visible)return
  const aligned=!s.slide,wet=aligned&&!s.valve
  for(const piece of west){
   piece.dry.visible=aligned&&!wet&&!s.tank
   piece.wet.visible=wet
   piece.gap.visible=!aligned&&!s.valve&&!s.tank
  }
  leaves.forEach((leaf,i)=>{
   leaf.visible=wet||!!s.tank
   leaf.position.set(-21+(2*i-1)*.29*(1-Math.min(1,s.tank)),20.29,-88)
  })
 }
}
