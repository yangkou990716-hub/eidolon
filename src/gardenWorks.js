import {Batch,group,ivory,light,teal,brass,H,PI,TAU} from './world.js'
import {gates} from './garden.js'

// 岸外的傳動件在水線上下各有半身。從泉眼看正面，從影岸看背面。
export function waterworks(water,nodes){
 const blue=0x60e7ed
 const axis=group(water),parts=[]
 function add(batch,drive){
  const body=group(axis)
  batch.bake(body)
  parts.push({body,drive})
 }
 const step=new Batch()
 for(let j=0;j<4;j++){
  step.box(ivory,(j-1.5)*.59,j*.44,0,.59,.39,.82)
  step.box(blue,(j-1.5)*.59,j*.44+.2,0,.59,.04,.75)
 }
 add(step,(m,s)=>m.position.y=s.rill*.75-1.12)
 const flume=new Batch().box(teal,0,0,0,3.3,.34,.9).box(blue,0,.18,0,3.3,.06,.54)
 for(const d of [-1,1])flume.box(brass,0,.25,d*.4,3.4,.25,.13)
 add(flume,(m,s)=>m.rotation.z=(s.eddy-2)*.57)
 const rotor=new Batch().hoop(brass,0,0,0,1.54,.11,0,0,24)
 for(let i=0;i<6;i++)rotor.save(0,0,0,0,0,i*PI/3)
  .box(teal,0,.8,0,.21,1.4,.26).box(ivory,.27,1.14,0,.73,.27,.29,0,.64).restore()
 rotor.ball(blue,0,0,0,.39)
 add(rotor,(m,s)=>{
  m.rotation.z=s.eddy*H
  m.rotation.y=PI*Math.max(0,Math.min(1,s.rill-1))
 })
 const lock=new Batch()
 for(let d of [-1,1]){
  lock.box(brass,d*.64,0,0,.19,3.4,.35)
  lock.box(teal,d*.45,d*.84,0,.16,1.6,.34)
  lock.box(ivory,0,d*1.64,0,1.68,.27,.55)
 }
 lock.box(blue,0,.84,0,.63,.9,.35)
 add(lock,(m,s)=>m.rotation.z=s.bud*PI)
 const petals=new Batch()
 for(let i=0;i<5;i++)petals.save(0,0,0,0,0,i*TAU/5)
  .ball(i?teal:ivory,0,.97,0,.48,1,.24,10).box(brass,0,.86,.21,.08,1.2,.1).restore()
 petals.ball(light,0,0,0,.35)
 add(petals,(m,s)=>m.rotation.z=s.eddy*H)
 const echo=new Batch()
 for(let d of [-1,1])echo.hoop(brass,0,d*.79,0,.79,.095,0,0,24).ball(blue,0,d,0,.28)
 add(echo,(m,s)=>m.rotation.z=s.eddy*H)
 const weir=new Batch().cyl(teal,0,-.32,0,.91,.82,12,1.44).cyl(blue,0,.12,0,1.32,.08,12)
 for(let d of [-1,1])weir.box(blue,d*1.42,-.64,0,.1,1.6,.44)
 add(weir,(m,s)=>m.rotation.z=s.rill*.26)
 const moon=new Batch()
 moon.hoop(ivory,0,0,0,1.46,.16,0,0,24,PI)
 moon.hoop(blue,0,0,0,1.1,.09,0,0,24,PI)
 add(moon,(m,s,lower)=>m.rotation.z=H*(lower?s.eddy:-s.rill))
 const lower=parts.map(({body})=>{const other=body.clone();axis.add(other);return other})
 const stem=new Batch()
 for(let d of [-1,1]){
  stem.cyl(brass,0,d*3.1,0,.12,6.2,10)
  stem.cyl(teal,0,d*2.63,0,1.57,.35,12)
  stem.cyl(blue,0,d*2.84,0,1.45,.08,12)
 }
 stem.bake(axis)
 const low=new Batch().rim(blue,0,0,0,1.87,.19,.16,24).bake(axis)
 const high=low.clone();axis.add(high)
 return (s,display)=>{
  const {lotus,bank,shade}=nodes
  const dir=nodes.s.position.clone().sub(lotus.position)
  dir.y=0;dir.normalize()
  // 放在沒有出橋的一側，留出橋寬和斜行空間。
  const cross=n=>(n.position.x-lotus.position.x)*dir.z-(n.position.z-lotus.position.z)*dir.x
  const sign=Math.sign(cross(bank)+cross(shade))||1
  axis.position.set(lotus.position.x-5.4*dir.z*sign,17,lotus.position.z+5.4*dir.x*sign)
  if(display.pool===3)axis.position.addScaledVector(dir,2.4)
  axis.rotation.y=Math.atan2(dir.x,dir.z)
  const state=gates(display)
  low.position.y=-2.36;high.position.y=2.36
  low.visible=state.low;high.visible=state.high
  for(let [i,{body,drive}] of parts.entries()){
   body.visible=lower[i].visible=display.pool===i+1
   if(!body.visible)continue
   for(const m of [body,lower[i]]){
    const reflected=m!==body
    m.position.y=m.rotation.z=0;drive(m,s,reflected)
    m.position.y=(4.45+m.position.y)*(reflected?-1:1)
    if(reflected)m.rotation.z=PI-m.rotation.z
   }
  }
 }
}
