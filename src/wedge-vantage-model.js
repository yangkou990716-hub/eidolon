import {v,brass,gold,teal} from './world.js'
import {fin,viewXZ,viewPose,viewReceiver,worldVantageAngle,viewRims} from './wedge-vantage.js'
import {wedgeRelayCheck} from './wedge-zone-rules.js'
import {vaneSeated} from './wedge.js'
const released=(a,s)=>a.open&&(a.which==='lower'||vaneSeated(s))
const black=0x101b28, stone=0xb5a488,copper=0xd49742
export function buildVantageModel({Batch,group,root,nodes}){
 const p=group(root),[fx,fz]=viewXZ(fin.x,fin.z)
 const F=new Batch().box(black,0,0,0,fin.w,fin.h,fin.d)
 for(let i=0;i<3;i++)F.box(i%2?stone:copper,0,-1.73+i*1.55,fin.d*.5-.014,fin.w*.97,.09,.07)
 // The vane hangs from a transverse stone crown; its upright pillar
 // is offset away from both the old through-lane and the moving deck.
 F.box(stone,0,2.67,2.80,1.59,.68,7.26)
  .box(black,0,-4.93,6.21,1.87,16.0,1.78)
  .box(stone,0,-1.79,6.21,1.46,8.89,1.50)
  .box(black,0,-12.39,6.21,2.55,.69,2.37)
 const finMesh=F.bake(p,fx,fin.y,fz);finMesh.rotation.y=-worldVantageAngle
 finMesh.name='wedge-vantage-solid-vane'
 const collar=new Batch().rim(brass,0,0,0,.40,.18,.14,16)
  .box(teal,0,.18,0,.37,.26,.47)
  .cyl(copper,0,-.34,0,.079,.67,10)
  .box(stone,0,-.66,0,.31,.19,.33).bake(p,...viewReceiver)
 const rails=new Batch()
 const track=(a,b,colour)=>{
  const dg=v(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=dg.length()
  const yaw=-Math.atan2(dg.z,dg.x),pitch=Math.atan2(dg.y,Math.hypot(dg.x,dg.z))
  rails.box(colour,(a[0]+b[0])*.5,(a[1]+b[1])*.5-.32,(a[2]+b[2])*.5,L,.15,.18,yaw,pitch,0)
 }
 for(let i=0;i<16;i++){
  const a=viewPose(i/8),b=viewPose((i+1)/8);track(a,b,i%2?brass:copper)
  rails.box(stone,a[0],a[1]-.67,a[2],.25,.88,.93)
 }
 rails.bake(p)
 const handle=new Batch().box(black,0,-.36,0,1.63,.44,1.51)
  .box(gold,0,-.18,0,1.57,.117,1.42)
  .box(copper,0,-.48,0,1.02,.19,1.26).bake(nodes.wedgeSight)
 // These are real rim gates on the deck, not a fake bridge painted
 // into the wrong-end backdrop. At a valid dock the gate folds into a
 // mating shoe; when remote decking only looks nearby it stays upright.
 const rims=['lower','jaw'].map(which=>{
  const g=group(nodes.wedgeSight),hinge=group(g,0,.037,0)
  new Batch().box(stone,0,.058,0,1.28,.22,.27)
   .cyl(copper,-.49,.10,0,.103,.20,10).cyl(copper,.49,.10,0,.103,.20,10).bake(g)
  const barrier=new Batch().box(teal,-.43,.51,0,.152,1.02,.156)
   .box(teal,.43,.51,0,.152,1.02,.156).box(brass,0,.93,0,1.09,.179,.153)
   .box(stone,0,.47,.013,.89,.18,.125)
   .box(copper,-.21,.69,.021,.087,.45,.119,0,0,.49)
   .box(copper,.21,.69,.021,.087,.45,.119,0,0,-.49).bake(hinge)
  barrier.name='vantage-rim-'+which
  return {which,g,hinge,barrier,open:false}
 })
 for(const q of [0,1,2])for(const a of viewRims(q))for(const side of [-.38,.38])
  nodes.wedgeSight.userData.solids.push({x:a.x+a.tangent[0]*side,z:a.z+a.tangent[1]*side,r:.207,
   active:s=>(s.wedgeView??1)===q&&!released(a,s)&&wedgeRelayCheck(s).tension})
 function update(s,anim){
  p.visible=!!s.study&&s.link&&!s.final&&wedgeRelayCheck(s).tension&&!s.wedgeYoke
  const q=s.wedgeView??1
  viewRims(q).forEach((a,i)=>{
   const model=rims[i]
   model.open=p.visible&&released(a,s)&&anim?.kind!=='wedge-vantage'
   model.g.position.set(a.x,0,a.z);model.g.rotation.y=a.yaw
   model.hinge.rotation.x=model.open?Math.PI/2:0
   model.hinge.position.y=model.open?-.059:.037
  })
  return p.visible
 }
 return {update,finMesh,collar,handle,rims}
}
