import {v} from './world.js'
import {drum,collarY,cordPolyline,canTake} from './return-drum.js'
const Y=v(0,1,0),stone=0x52534d,black=0x293031,bronze=0xb27a4b,bone=0xe8d2a2
export function makeReturnDrum({Batch,group,nodes}){
 const tile=nodes.echoFootSocket,root=group(tile),x=drum.centre[0],z=drum.centre[1]
 const barrel=group(root,x,0,z),sleeve=group(barrel,0,drum.centreHeight,0)
 new Batch().cyl(stone,0,.08,0,.222,.20,18)
  .cyl(black,0,.70,0,drum.spoolRadius,1.32,24)
  .cyl(bone,0,1.397,0,.218,.095,18)
  .hoop(bronze,0,.438,0,.203,.022,Math.PI/2,0,24)
  .hoop(bronze,0,1.128,0,.203,.022,Math.PI/2,0,24).bake(barrel)
 for(let i=0;i<2;i++){
  new Batch().hoop(i?bone:bronze,0,collarY[i],0,.234,.027,Math.PI/2,0,24)
   .box(i?bone:bronze,.19,collarY[i],0,.102,.062,.055).bake(barrel)
 }
 new Batch().cyl(bronze,0,0,0,.222,.097,24).box(bone,.19,0,0,.095,.050,.08).bake(sleeve)
 const rope=Array.from({length:37},()=>new Batch().cyl(bone,0,0,0,.024,1,8).bake(root))
 for(const m of rope){m.userData.instrument=true;m.name='return-cord-non-solid'}
 function line(o,start,end,show){
  o.visible=show
  if(!show)return
  const d=end.clone().sub(start),len=d.length()
  o.visible=len>1e-4
  if(!o.visible)return
  o.position.copy(start).lerp(end,.5);o.scale.y=len
  o.quaternion.setFromUnitVectors(Y,d.multiplyScalar(1/len))
 }
 function update(s,at,phase,hand){
  root.visible=canTake(s,'echoFootSocket')
  sleeve.position.y=phase?.y??drum.centreHeight
  sleeve.rotation.y=-(phase?.w??0)
  const live=root.visible&&at==='echoFootSocket'&&!!phase?.armed&&hand
  const curve=cordPolyline(phase?.w??0).map(p=>v(...p))
  for(let i=0;i<36;i++)line(rope[i],curve[i],curve[i+1],live)
  line(rope[36],curve.at(-1),live?root.worldToLocal(hand.clone()):v(),live)
 }
 return {root,barrel,sleeve,rope,update}
}
