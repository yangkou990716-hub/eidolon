import {v,clamp,PI,teal,brass,light,ink,ivory,gold} from './world.js'
import {bearingForces,wedgeKeelFork,wedgeForkOffer} from './wedge-zone-rules.js'
import {buildCut} from './wedge-cut.js'
import {buildBalance} from './wedge-balance.js'
export function buildWedgeZoneModel(args){
 const {nodes,Batch,group}=args
 const {frame,quarryCut,terminals,d}=buildCut(args)
 const {beam,rail,cargo,plates,fork,gauges,railStops,toe,meter}=buildBalance(args,d)
 const uppers=[meter(nodes.wedgeAnchor,-1.23),meter(nodes.wedgeAnchor,1.23)]
 const jaw=group(nodes.wedgeAnchor,0,-.49,-.57)
 const lip=group(nodes.wedgeJaw,0,2.81,wedgeKeelFork.lipZ)
 const lowLip=new Batch().box(d.rust,0,.26,0,4.65,.52,wedgeKeelFork.lipDepth)
  .box(brass,0,.018,.16,4.17,.045,.20)
  // Tie the stone cheeks into the crown, not below the measured lip.
  // The right-hand walking diagonal sweeps underneath these two anchors.
  .box(d.stone,-2.08,.31,.02,.31,.50,.48).box(d.stone,2.08,.31,.02,.31,.50,.48)
 const faceZ=wedgeKeelFork.lipDepth*.5+.00001
 for(const x of [-wedgeKeelFork.side,wedgeKeelFork.side]){
  // Leave the actual dark contact face exposed against a pale, faceted
  // tongue. The U of the socket remains distinguishable without hue.
  lowLip.face(ink,[x-.245,.004,faceZ],[x+.245,.004,faceZ],[x+.245,.110,faceZ],[x-.245,.110,faceZ])
  lowLip.face(brass,[x-.24,.155,faceZ],[x+.24,.155,faceZ],[x+.24,.226,faceZ],[x-.24,.226,faceZ])
 }
 lowLip.bake(lip)
 new Batch().box(d.stone,0,0,0,3.47,.39,.97).cyl(d.rust,0,-.33,0,.43,.74,12)
  .cyl(brass,0,-.57,0,.54,.15,12).box(teal,0,-.74,0,2.45,.21,.33).bake(jaw)
 // Two tongues start outside the interference throat. The tips travel
 // through the real lip's cross-section only on a legal low lock.
 const K=wedgeKeelFork, keelFork=group(nodes.wedgeJaw,0,0,K.parkZ),cross=new Batch()
 keelFork.name='wedge-real-underbeam-fork'
 for(const sign of [-1,1]){
  const x=sign*K.side
  // Put the bulky heel below the crown. From the usual player eye,
  // the pale solid tongue is exposed all the way from heel to lip, rather
  // than merely painted where the heel would hide it. The leading plane
  // and Y crown are unchanged; length behind the tip is not extra reach.
  cross.box(d.rust,x,K.crown-.275,.085,.275,.30,.42)
   .box(brass,x,K.crown-.078,.071,.244,.156,.405)
   .box(ivory,x,K.crown-.062,-.134,.210,.116,.021)
   .box(ivory,x,K.crown-.035,.068,.207,.062,.381)
   .box(ink,x,K.crown-.067,.247,.083,.055,.045)
 }
 cross.box(d.deep,0,K.crown-.37,.22,2.04,.178,.31)
  .box(teal,0,K.crown-.35,.42,.33,.129,.152).bake(keelFork)
 const stops=[-1,1].map((side,i)=>{
  const joint=group(nodes.wedgeJaw,side*K.side,2.87,-.70)
  new Batch().box(ink,0,.09,0,.42,.48,.21).cyl(d.rust,0,0,.12,.168,.11,10).bake(joint)
  const dog=new Batch().box(d.rust,0,-.214,-.04,.24,.43,.17)
   .box(brass,0,-.36,-.091,.19,.088,.066)
   // The lever continues upward mechanically: a dropped dog stands tall;
   // a free dog leaves the silhouette clear. No text or color required.
   .box(d.aged,0,.355,-.025,.118,.71,.14)
   .box(brass,0,.696,-.02,.286,.185,.133)
   .box(teal,0,.783,.01,.211,.115,.104,0,0,.32).bake(joint)
  return {joint,dog,side,i}
 })
 // Bolt together the near handle and actual remote jaw. Each line has
 // rod end-points that are recalculated from live receiver travel. No
 // projected pointer, camera hint, or second copy of the jaw.
 const up=v(0,1,0)
 function linkage(node,side,segments){
  const M=group(node),parts=[],joints=[]
  for(let i=0;i<segments;i++){
   parts.push(new Batch().cyl(i%2?d.aged:brass,0,0,0,.057,1,8)
    .cyl(d.rust,0,.364,0,.081,.115,8).bake(M))
   joints.push(new Batch().ball(d.aged,0,0,0,.09,.09,.09,9).bake(M))
  }
  const handle=group(node,side*1.93,1.235,-.828)
  new Batch().box(d.rust,side*.055,0,0,.22,.133,.21)
   .box(brass,side*.09,.205,0,.085,.428,.093)
   .box(gold,side*.095,.424,0,.18,.096,.148).bake(handle)
  return {M,parts,joints,handle}
 }
 // The same five rope marks run past two sight windows. At the wall
 // the loaded side changes, so the witness notch is on the other side.
 const brakes=[nodes.wedgeJaw,nodes.wedgeWall].map((node,i)=>{
  const mount=group(node,i?2.19:0,i?1.56:3.93,i?1.85:-1.43)
  if(i)mount.rotation.y=.82
  const dial=new Batch().hoop(teal,0,0,0,.68,.16,0)
   .hoop(brass,0,0,.04,.52,.049,0).box(ink,0,-.81,0,.32,.89,.31)
  for(let j=-2;j<=2;j++){
   const a=.72*j
   dial.box(j===(i?-1:1)?light:brass,.63*Math.sin(a),.63*Math.cos(a),.12,
    j===(i?-1:1)?.155:.068,.22,.08,0,-a)
  }
  dial.bake(mount)
  const pin=group(mount)
  new Batch().box(gold,0,.26,.14,.097,.68,.11)
   .box(ivory,0,.47,.19,.18,.18,.08,0,PI/4)
   .hoop(brass,0,0,.21,.14,.071,0).bake(pin)
  return pin
 })
 const cheeks=[-1,1].map(side=>{
  const cheek=group(lip,side*.89,.38,.32)
  new Batch().box(teal,0,.26,0,.19,.69,.15).box(gold,0,.56,0,.25,.09,.18).bake(cheek)
  return cheek
 })
 const L=linkage(nodes.wedgeJaw,-1,3),H=linkage(nodes.wedgeAnchor,1,5)
 let witness=null
 function linkWitness(parts){witness=parts}
 function tie(link,points){
  for(let i=0;i<link.parts.length;i++){
   const a=v(...points[i]),b=v(...points[i+1]),vec=b.clone().sub(a)
   const m=link.parts[i]
   m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(up,vec.clone().normalize());m.scale.y=vec.length()
   link.joints[i].position.copy(a)
  }
 }
 function update(s,id,anim,stable=s,t=0,attempt=null){
  const visible=!!(s.study&&s.link&&!s.final)
  frame.visible=beam.visible=rail.visible=jaw.visible=lip.visible=fork.visible=keelFork.visible=L.M.visible=L.handle.visible=H.M.visible=H.handle.visible=visible
  for(const {G} of terminals)G.visible=visible
  for(const {joint} of stops)joint.visible=visible
  if(!visible)return
  const q=bearingForces(s)
  for(const pin of brakes)pin.rotation.z=.72*(2-(s.wedgeReins||0))
  cheeks.forEach((piece,i)=>piece.rotation.z=(i?1:-1)*q.wedgeAngle*PI/180)
  const caught=id==='wedgeLower'&&anim?.kind==='wedge-lock'?(anim.ease||0):+(stable.wedgeKeel===1)
  const age=attempt?t-attempt.started:0
  const aLow=attempt?.at==='wedgeJaw',aHigh=attempt?.at==='wedgeAnchor'
  const pull=clamp(age/.13,0,1)*(1-clamp((age-.98)/.38,0,1))
  const localLow=caught||((aLow?pull:0)*.72),localHigh=id==='wedgeAnchor'&&anim?.kind==='wedge-lock'?(anim.ease||0):stable.wedgeKeel===2?1:(aHigh?pull*.72:0)
  keelFork.position.z=K.parkZ+(K.dockZ-K.parkZ)*caught+(caught||!aLow?0:wedgeForkOffer(attempt?.issue,age))
  L.M.visible=L.handle.visible=!s.wedgeYoke
  H.M.visible=H.handle.visible=s.wedgeYoke===1
  L.handle.rotation.x=.65*localLow
  H.handle.rotation.x=.65*localHigh
  if(witness){
   witness.low.loose.rotation.x=.32*localLow
   witness.high.loose.rotation.x=.32*localHigh
  }
  const LH=L.handle.position.y+.424*Math.cos(L.handle.rotation.x)
  const LZ=L.handle.position.z+.424*Math.sin(L.handle.rotation.x)
  tie(L,[[-2.025,LH,LZ],[-2.025,2.67,LZ],[-K.side,2.67,keelFork.position.z+.10],[-K.side,K.crown-.087,keelFork.position.z+.10]])
  const HH=H.handle.position.y+.424*Math.cos(H.handle.rotation.x)
  const HZ=H.handle.position.z+.424*Math.sin(H.handle.rotation.x)
  const tug=aHigh?pull*(attempt.issue==='gap'?.095:.052):0
  tie(H,[[2.025,HH,HZ],[2.025,2.65,HZ],[5.31,2.65,-.55],[5.31,-.84,-.55],[2.45,-.84,-.56],[0,-.67+tug,-.57]])
  for(const {dog,side,i} of stops){
   const load=i===0?q.left:q.right,locks=i===0?(load<4.4||load>5.55):load>5.65
   dog.rotation.z=side*(locks?0:.83)
   if(locks&&attempt?.issue==='loads')dog.rotation.z+=side*.12*Math.sin(age*54)*Math.max(0,1-age/.66)
  }
  for(const pad of plates)pad.pos.position.y=pad.braced===+(q.springTravel>0)?0:.003
  toe.position.y=-.37+q.springTravel*3.1
  terminals[0].shoe.position.y=1.06+Math.min(1,Math.max(0,(q.clearance-2.52)*2.4))
  terminals[1].shoe.position.y=1.06+Math.min(1,Math.max(0,(q.wallGrip-2.35)*.65))
  cargo.position.x=clamp(q.cargo,-3.6,3.6)
  const values=[q.left,q.right]
  for(let i=0;i<2;i++){
   const y=clamp((values[i]-4.6)*.49,-.65,.65)
   gauges[i].position.y=uppers[i].position.y=y
   const h=.68-.28*clamp((values[i]-3.70)/2.85,0,1)
   railStops[i].cap.position.y=h
   railStops[i].bellows.position.y=(h+.36)*.5
   railStops[i].bellows.scale.y=(h-.36)/.44
  }
  jaw.position.y= -.52-.31*Math.max(0,(s.wedgeBrace||0)-1)+tug
  jaw.rotation.z= -q.wedgeAngle*PI/180
  lip.position.y=q.clearance
 }
 return {update,frame,quarryCut,cargo,gauges,uppers,lip,jaw,plates,toe,keelFork,railStops,stops,linkWitness,lowerLink:L,wallLink:H}
}
