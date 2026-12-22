import {wedgeYokePose} from './wedge-zone-rules.js'
import {v,ink,brass,teal,gold,PI} from './world.js'
export function buildWedgeYokeModel({root,Batch,group,nodes}){
 const yoke=group(root,128,22,-137),damper=new Batch()
 const metal=0x253646,stone=0x253646,bearing=0xe6d6b8
 damper.save(0,0,0,PI/2).cyl(ink,0,0,0,1.31,5.4,18).cyl(metal,0,2.04,0,1.47,.41,18)
  .rim(brass,0,2.28,0,1.27,.20,.12,24).rim(teal,0,-2.30,0,1.3,.17,.18,23).restore()
 for(const z of [-2.61,2.61])for(let k=0;k<12;k++){
  const th=k*Math.PI/6
  damper.box(gold,Math.cos(th)*1.12,Math.sin(th)*1.12,z,.16,.16,.13)
 }
 damper.bake(yoke)
 const arms=[]
 for(const z of [-1.97,1.97]){
  const slider=group(yoke,0,0,z)
  new Batch().box(stone,.5,0,0,1,.48,.47)
   .box(metal,.50,-.19,0,1,.12,.52).box(brass,.50,.24,0,1,.11,.21).bake(slider)
  arms.push(slider)
 }
 const plate=group(nodes.wedgeCurl),shoe=new Batch()
 for(const x of [-1.89,1.89])for(const z of [-1.97,1.97]){
  shoe.box(stone,x,-.45,z,.57,.72,.58)
   .box(bearing,x,-.15,z,.79,.12,.74)
 }
 shoe.box(ink,0,-.58,0,4.81,.66,4.58).box(metal,0,-.29,0,4.58,.21,4.37)
 shoe.bake(plate)
 function update(s){
  const shown=!!(s.study&&!s.final&&s.wedgeLoop>.001)
  yoke.visible=shown;plate.visible=shown
  if(!shown)return
  const [x,y,,f]=wedgeYokePose(s),a=f*Math.PI/2,dx=x-128+.63*Math.sin(a),dy=y-22-.63*Math.cos(a)
  for(const arm of arms){arm.rotation.z=Math.atan2(dy,dx);arm.scale.x=Math.hypot(dx,dy)}
 }
 return {update,arms,plate}
}
