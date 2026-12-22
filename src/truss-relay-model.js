import {v,PI,clamp,brass,teal,gold} from './world.js'
import {doorway} from './portals.js'
import {keyPieces,openMouth,narrowThroat,belt} from './truss-relay-physics.js'
import {trussRelayCheck} from './truss-zone-rules.js'
const stone=0x747970, seam=0x3e4240,rust=0x9b6550
export function buildTrussRelay({Batch,group,nodes}){
 const keyRoot=group(nodes.trussLoad,.72,.10,-7.05)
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
 const winch=group(nodes.trussPocket,-1.79,0,1.92)
 new Batch().box(seam,0,.27,0,1.06,.55,.99).box(stone,0,.75,0,.83,.94,.78)
  .box(brass,0,1.14,.43,.84,.13,.123).bake(winch)
 const oldLine=group(winch,0,1.35,0),doubled=group(winch,0,1.35,0)
 new Batch().rim(brass,0,0,.27,.39,.22,.22,22).bake(oldLine)
 new Batch().rim(brass,-.19,.02,.27,.29,.20,.16,22)
  .rim(brass,.19,.34,.27,.29,.20,.16,22).bake(doubled)
 const directRun=new Batch().box(0xdaac74,.28,-.23,.39,.047,1,.05).bake(oldLine)
 const leftRun=new Batch().box(0xdaac74,-.32,-.17,.41,.047,1,.05).bake(doubled)
 const rightRun=new Batch().box(0xdaac74,.33,-.17,.41,.047,1,.05).bake(doubled)
 const tongue=new Batch().box(rust,0,0,0,.57,.26,.24).box(gold,0,.17,.028,.43,.11,.17)
  .box(teal,0,-.11,.085,.21,.13,.09).bake(winch,0,1.20,.59)
 // Once pinned, a visible descending copper stay feeds the old empty
 // arm. It stays put when the portable return rope gets re-reeved.
 const brace=group(nodes.trussLower,-2.1,-.78,2.12)
 const anchor=new Batch().box(stone,0,-.30,0,1.12,.71,.93)
  .box(brass,0,.06,0,.56,.28,.63).bake(brace)
 const wire=new Batch().cyl(brass,0,0,0,.094,1,9).bake(brace)
 const from=v(0,.11,.13),to=v(-8.72,5.3,26.3)
 wire.position.copy(from).lerp(to,.5)
 wire.quaternion.setFromUnitVectors(v(0,1,0),to.clone().sub(from).normalize())
 wire.scale.y=from.distanceTo(to)
 const stays=group(nodes.trussLower)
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
  keyRoot.visible=!!z.study&&z.echoLatch&&!z.final&&z.echoShunt===1
  const q=trussRelayCheck(z)
  winch.visible=keyRoot.visible&&q.entered
  brace.visible=keyRoot.visible&&z.trussWarrant===226&&z.trussRelayAnchored===1
  stays.visible=keyRoot.visible&&q.tension
  if(!keyRoot.visible)return
  spindle.rotation.z=(s.trussKeyQuarter??1)*PI/2
  spindle.position.z=(s.trussKeyDone??0)*.675-.39
  if(!winch.visible)return
  oldLine.visible=!z.trussReeve;doubled.visible=!!z.trussReeve
  const u=clamp(s.trussTakeup||0,0,2),rig=belt(z.trussReeve?'wall':'apron',u<=1?.8+.1*u:.9+.099*(u-1))
  tongue.position.y=rig?.height??1.2
  for(const rope of [directRun,leftRun,rightRun])rope.scale.y=.73+(tongue.position.y-1.31)*.7
  tongue.position.z=q.path?.79:.59
 }
 return {update,keyRoot,spindle,winch,tongue,stays}
}
