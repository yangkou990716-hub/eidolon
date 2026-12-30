import {v,PI,clamp,brass,teal,gold} from './world.js'
import {doorway} from './portals.js'
import {keyPieces,openMouth,narrowThroat,belt} from './wedge-relay-physics.js'
import {wedgeRelayCheck} from './wedge-zone-rules.js'
const stone=0xb5a488, seam=0x253646,rust=0xd49742
export function buildWedgeRelay({Batch,group,nodes}){
 const keyRoot=group(nodes.wedgeLoad,-1.65,.10,-7.05)
 const cage=new Batch().box(seam,0,-.62,.22,1.66,1.14,1.34)
  .box(stone,0,-.09,.24,1.82,.25,1.49).box(rust,0,.03,.43,1.64,.062,.21)
 cage.bake(keyRoot)
 const receiver=group(keyRoot,0,.98,0)
 for(const [z,slots] of [[0,openMouth],[.56,narrowThroat]]){
  const B=new Batch().box(stone,0,0,0,1.06,1.18,.133).box(brass,0,0,.079,1.015,1.085,.042)
  for(const [x0,y0,x1,y1] of slots)doorway(B,[x0,y0,-.20],[x1,y1,.19])
  B.bake(receiver,0,0,z)
 }
 const spindle=group(receiver),pieces=new Batch()
 for(const {profile:[a,b,c,d],depth:[e,f],tag} of keyPieces)
  pieces.box(tag==='blade'?teal:gold,(a+c)*.5,(b+d)*.5,(e+f)*.5,c-a,d-b,f-e)
 pieces.bake(spindle)
 // The carriage repeats the silhouette of the key in the distant lock.
 // Clearances are above the cart, outside the walkable height envelope.
 const track=group(nodes.wedgeLoad,0,2.81,3.78),blade=group(track)
 const gauge=new Batch()
 for(const side of [-1,1]){
  gauge.box(seam,.9,.56,side*.56,.24,.82,.19)
   .box(brass,.9,.19,side*.56,.31,.12,.25)
   .box(stone,2.7,0,side*.52,.33,1.24,.47)
   .box(teal,2.7,.69,side*.52,.37,.19,.51)
   .box(brass,2.7,-.60,side*.52,.41,.14,.52)
 }
 gauge.box(stone,.9,.46,0,.42,.36,1.47)
  .box(brass,.9,.26,0,.44,.064,1.5)
  .box(seam,1.8,1.06,0,5.54,.28,1.78)
  .box(brass,1.8,.89,0,5.55,.08,1.79)
  .bake(track)
 const bit=new Batch()
 for(const {profile:[a,b,c,d],tag} of keyPieces)
  bit.box(tag==='blade'?teal:gold,0,b+d,a+c,.51,2*(d-b),2*(c-a))
 bit.box(brass,0,0,0,.54,.135,.135).bake(blade)
 const winch=group(nodes.wedgePocket,1.78,0,1.84)
 new Batch().box(seam,0,.27,0,1.06,.55,.99).box(stone,0,.75,0,.83,.94,.78)
  .box(brass,0,1.14,.43,.84,.13,.123).bake(winch)
 const oldLine=group(winch,0,1.35,0),doubled=group(winch,0,1.35,0)
 new Batch().rim(brass,0,0,.27,.39,.22,.22,22).bake(oldLine)
 new Batch().rim(brass,-.19,.02,.27,.29,.20,.16,22)
  .rim(brass,.19,.34,.27,.29,.20,.16,22).bake(doubled)
 const directRun=new Batch().box(0xd49742,.28,-.23,.39,.047,1,.05).bake(oldLine)
 const leftRun=new Batch().box(0xd49742,-.32,-.17,.41,.047,1,.05).bake(doubled)
 const rightRun=new Batch().box(0xd49742,.33,-.17,.41,.047,1,.05).bake(doubled)
 const tongue=new Batch().box(rust,0,0,0,.57,.26,.24).box(gold,0,.17,.028,.43,.11,.17)
  .box(teal,0,-.11,.085,.21,.13,.09).bake(winch,0,1.20,.59)
 // Once pinned, a visible descending copper stay feeds the old empty
 // arm. It stays put when the portable return rope gets re-reeved.
 const brace=group(nodes.wedgeLower,-2.1,-.78,2.12)
 const anchor=new Batch().box(stone,0,-.30,0,1.12,.71,.93)
  .box(brass,0,.06,0,.56,.28,.63).bake(brace)
 const wire=new Batch().cyl(brass,0,0,0,.094,1,9).bake(brace)
 const from=v(0,.11,.13),to=v(-8.72,5.3,26.3)
 wire.position.copy(from).lerp(to,.5)
 wire.quaternion.setFromUnitVectors(v(0,1,0),to.clone().sub(from).normalize())
 wire.scale.y=from.distanceTo(to)
 const stays=group(nodes.wedgeLower)
 const U=v(0,1,0)
 for(const flank of [-.83,.83]){
  const sample=u=>v(-20*u+.573*flank,-.26-.64*Math.sin(u*PI),14*u+.819*flank)
  for(let i=0;i<8;i++){
   const p=sample((i+.2)/8.4),q=sample((i+1.2)/8.4),d=q.clone().sub(p)
   const m=new Batch().cyl(i%2?brass:gold,0,0,0,.059,1,8).bake(stays)
   m.position.copy(p).lerp(q,.5);m.quaternion.setFromUnitVectors(U,d.clone().normalize());m.scale.y=d.length()
  }
 }
 function update(s,z=s){
  keyRoot.visible=!!z.study&&z.link&&!z.final&&!z.wedgeYoke
  const q=wedgeRelayCheck(z)
  winch.visible=keyRoot.visible&&q.entered
  brace.visible=keyRoot.visible&&z.wedgeRelayAnchored===1
  stays.visible=keyRoot.visible&&q.tension
  if(!keyRoot.visible)return
  track.visible=z.wedgeStage===2
  blade.position.x=1.8*((s.wedgeSocket||0)-2)
  const turn=s.wedgeKeyQuarter??1
  // A wrap from three to zero continues through one detent.
  const angle=z.wedgeKeyQuarter===3?4-turn/3:turn
  blade.rotation.x=-angle*PI/2
  spindle.rotation.z=angle*PI/2
  spindle.position.z=(s.wedgeKeyDone??0)*.675-.39
  if(!winch.visible)return
  oldLine.visible=!z.wedgeReeve;doubled.visible=!!z.wedgeReeve
  const u=clamp(s.wedgeTakeup||0,0,2),rig=belt(z.wedgeReeve?'wall':'apron',u<=1?.8+.1*u:.9+.099*(u-1))
  tongue.position.y=rig?.height??1.2
  for(const rope of [directRun,leftRun,rightRun])rope.scale.y=.73+(tongue.position.y-1.31)*.7
  tongue.position.z=q.path?.79:.59
 }
 return {update,keyRoot,spindle,winch,tongue,stays}
}
