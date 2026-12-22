import {Batch,group,brass,gold,ink,teal,ivory,light,H,PI,smooth,clamp} from './world.js'
import {currentCourt,courts,landing} from './xuanshi.js'

const cyan=0x60e7ed,unit=.69
const x=i=>(i%5-2)*unit,y=i=>(2-Math.floor(i/5))*unit

// The rack is fixed to the world, clear of the circular landing and lanes.
// One batch per engraving, shared moving pieces for the active rack only.
function engraving(b,parent){
 const plate=new Batch().box(ink,0,0,0,3.84,3.84,.22)
 for(let d of [-1,1]){
  plate.box(brass,1.82*d,0,.11,.11,3.75,.21).box(brass,0,1.82*d,.11,3.75,.11,.21)
  for(let k of [-1,1])plate.ball(light,1.82*d,1.82*k,.2,.085,.085,.085,8)
 }
 for(let i=-2.5;i<=2.5;i++){
  plate.box(teal,i*unit,0,.12,.031,3.45,.035).box(teal,0,i*unit,.12,3.45,.031,.035)
 }
 for(let i of b.walls){
  if(b.id==='fork'&&(i===1||i===11))continue
  plate.box(brass,x(i),y(i),.21,.61,.61,.2)
  plate.box(ivory,x(i),y(i),.32,.53,.53,.12)
 }
 const [face,white,bronze]=b.target
 plate.box(cyan,x(white),y(white),.16,.45,.45,.055,0,PI/4)
 plate.box(ink,x(white),y(white),.19,.31,.31,.04,0,PI/4)
 if(bronze!=null)plate.hoop(cyan,x(bronze),y(bronze),.18,.27,.038,0,0,20)
 if(b.shutter)for(const i of b.shutter)plate.hoop(cyan,x(i),y(i),.17,.33,.03,0,0,4)
 function chevron(u,v,dir){
  plate.save(u,v,.25,0,0,dir*H)
  for(let d of [-1,1])plate.box(cyan,d*.11,0,0,.33,.071,.072,0,d*PI/4)
  plate.restore()
 }
 chevron(Math.sin(face*H)*1.85,-Math.cos(face*H)*1.85,face)
 if(b.arrow)chevron(x(b.arrow[0]),y(b.arrow[0]),b.arrow[1])
 return plate.bake(parent)
}

export function buildCourts(root,nodes){
 const rack=group(root),plates=courts.map(b=>engraving(b,rack))
 const ball=color=>new Batch().ball(color,0,0,0,.26)
  .hoop(brass,0,0,0,.26,.028,0,0,18).bake(rack)
 const teeth=new Batch()
 for(const i of [1,11])teeth.box(teal,x(i),y(i),.22,.61,.61,.19).box(brass,x(i),y(i),.33,.46,.46,.08)
 const gate=teeth.bake(rack)
 const stone=ball(ivory),copper=ball(gold)
 const shutter=new Batch().box(teal,0,0,0,.57,.57,.31)
  .box(cyan,0,0,.16,.47,.47,.045).box(ink,0,0,.19,.32,.075,.03).bake(rack)
 rack.traverse(o=>{o.userData.instrument=true})
 return (s,id,anim)=>{
  const b=currentCourt(s)
  for(let i=1;i<courts.length;i++){
   // Extend the next landing before releasing its span. The last stays
   // in place while the traveller walks out to the lower gate.
   nodes[courts[i].id].visible=s.court!=null&&!s.link&&Math.abs(s.court-i)<=1
  }
  nodes.wing.visible=s.court===4&&!!(s.stop||anim?.next.stop)||s.court===5
  if(s.court===5)nodes.fork.visible=false
  nodes.lip.visible=s.court===2&&!!(s.stop||anim?.next.stop)||s.court===3
  if(s.court===3)nodes.reed.visible=false
  const near=id==='fork'&&b?.id==='wing'&&s.stop<5
  rack.visible=b?.id===id||near
  if(!rack.visible)return
  const [u,v,w]=near?courts[4].at:b.at
  // Offset above the arriving traveller's shoulder. This position stays
  // fixed through all four turns and is independent of camera bearing.
  const r=b.start[0]*H
  rack.position.set(u+2.6*Math.cos(r)-1.65*Math.sin(r),v+2.6*Math.sin(r)+1.65*Math.cos(r),w-4.6)
  if(s.court===4)rack.position.x=u-1.96
  plates.forEach((m,i)=>m.visible=s.court===i)
  const after=anim?landing(s,anim.index):s,t=anim?.fraction??0
  gate.visible=s.court===4&&s.stop<5
  gate.position.z=gate.visible&&after.stop>=5?-.64*smooth(t/.38):0
  const travel=clamp((t-.38)/.46)**2
  const move=(obj,a,b)=>{
   obj.position.set(x(a)+(x(b)-x(a))*travel,y(a)+(y(b)-y(a))*travel,.43)
  }
  move(stone,s.stone,after.stone)
  copper.visible=s.copper>=0
  if(copper.visible)move(copper,s.copper,after.copper)
  shutter.visible=!!b.shutter
  if(shutter.visible){
   const turning=s.stop!==after.stop
   const i=b.shutter[t<.23?s.stop:after.stop]
   shutter.position.set(x(i),y(i),.31-(turning ? .67*Math.sin(PI*clamp(t/.46)):0))
  }
  const retract=anim&&s.court!==anim.next.court?smooth((t-.86)/.14):0
  rack.scale.setScalar(1-.999*retract)
 }
}
