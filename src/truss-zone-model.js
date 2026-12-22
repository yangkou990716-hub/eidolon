import {buildTrussQuarryCut} from './trussQuarryCut.js'
import {v,clamp,PI,teal,brass,light,ink,ivory,gold} from './world.js'
import {bearingForces,trussFootZones,trussKeelFork,trussForkOffer} from './truss-zone-rules.js'
// Second district art is geometry assembled around, never in, the actual
// guarded foot corridors below. This module is independent of the menu.
export function buildTrussZoneModel({root,Batch,group,nodes}){
 const frame=group(root),d={stone:0x535857,deep:0x333a3b,split:0x79807a,aged:0x9b875b,rust:0x986849,green:0x93a777}
 const quarryCut=buildTrussQuarryCut({root:frame,Batch});
 const blocks=new Batch()
 // Dressed rock cutaways have separate stepped faces, rebate beds and
 // bronze splices rather than a flat wall of repeated cubes.
 for(const [cx,cy,cz,span] of [[163,17,-126,9],[181,19,-128,12],[200,14,-136,10],[214,17,-151,12]]){
  for(let bin=0;bin<6;bin++){
   const depth=2.75+bin*.42
   for(let i=0;i<5;i++){
    const x=cx+i*span/5-span*.4,y=cy-bin*1.68,z=cz+(i%2?.55:-.27)
    blocks.box([d.deep,d.stone,d.split][(i+bin)%3],x,y,z,span/5-.044,1.64,depth,0,((i*7+bin)%3-1)*.027)
    if((bin+i)%3===0)blocks.box(d.aged,x,y+.72,z-depth*.51,.58,.19,.34)
   }
  }
 }
 // The wallward acoustic bypass ends on the same rock, but approaches its
 // layered seam above. Everything from x>=129.4 is below that r=1 floor.
 for(let rib=0;rib<6;rib++)for(let layer=0;layer<9;layer++){
  const X=132.1+layer*1.76,Y=51+rib*4.27,Z=-126-layer*3.33
  const stone=[d.deep,d.stone,d.split][(2*rib+layer)%3]
  blocks.box(stone,X,Y,Z,3.94+layer*.21,3.8,4.68,0,.09*Math.sin(rib+layer))
  if(!(layer%3))blocks.box(d.aged,X-1.96,Y,Z-.8,.32,2.6,.24)
 }
 // The quarry edge rises on the unused side of the court. It is a cut
 // stone horizon seen at a normal standing camera, not more walkable area.
 // The braced arm crosses x166,z-129. Keep the face behind the path
 // instead of treating a clear player-centre trace as shoulder clearance.
 for(let course=0;course<6;course++){
  const Y=22.9+course*1.63
  for(let joint=0;joint<5;joint++){
   const X=172.7+joint*2.02+(course%2?.29:0),Z=-132.45-.33*course
   if(course>3&&joint===0||course>4&&joint===4)continue
   const tone=[d.deep,d.stone,d.split][(joint+2*course)%3]
   blocks.box(tone,X,Y,Z,1.992,1.595,2.46+.15*course,0,.052*Math.sin(course+joint))
   if((joint+course)%4===0)blocks.box(d.rust,X,Y-.27,Z+1.28,.52,.225,.097)
  }
 }
 // Strengthening ribs and counterweight hangers have actual depth. The
 // suspended head is outside the compound foot intersection at all turns.
 for(const X of [176.1,181.9]){
  blocks.box(d.deep,X,29.9,-131.92,.58,5.51,1.36,0,0,.128)
   .box(d.rust,X,32.49,-131.26,1.02,.249,1.04)
  for(const dz of [0,.44])blocks.box(d.aged,X,29.96,-131.30+dz,.11,5.17,.09,0,0,.126)
 }
 blocks.box(d.split,178.9,33.16,-131.85,8.9,.67,1.16)
  .box(d.rust,178.9,32.82,-131.25,9.08,.125,.239)
 // The twin posts are at least 4.7m off both traversed diagonals. Their
 // dark joint/open throat makes the load court legible from its entrance
 // where looking along the low mouth no longer frames an empty sky.
 for(const X of [179.4,184.7]){
  // No hanging pilaster. Both pylons widen into the existing lower
  // stone bed and keep their true footing visible beneath the apron.
  blocks.box(d.deep,X,17.98,-129.02,2.80,4.54,2.51)
   .box(d.stone,X,20.83,-128.81,2.32,1.20,2.29)
   .box(d.split,X,21.55,-128.55,1.96,.37,1.89)
  for(let j=0;j<5;j++){
   const h=22.55+j*1.50
   blocks.box([d.deep,d.stone,d.split,d.stone,d.split][j],X,h,-128.25,1.38,1.46,1.44,0,0,j*.013)
   blocks.box(d.rust,X,h-.08,-127.48,.61,.22,.14)
  }
  blocks.box(d.aged,X,29.39,-128.04,1.86,.49,1.73)
   .box(d.rust,X,29.13,-127.30,1.03,.31,.21)
 }
 blocks.box(d.deep,182.05,30.0,-128.25,7.78,.85,1.56)
  .box(d.split,182.05,30.47,-128.28,8.00,.25,1.69)
  .box(brass,182.05,29.72,-127.43,5.48,.16,.12)
 for(const side of [-1,1]){
  const px=182.05+side*1.09
  blocks.box(teal,px,28.71,-127.51,.26,1.65,.23).box(d.aged,px,28.09,-127.36,.54,.45,.26)
  for(let k=0;k<5;k++)blocks.box(brass,px,29.23-k*.185,-127.35,.18,.035,.11)
 }
 blocks.bake(frame)
 // Load shoes and replaceable keys are visible at the two actual terminal
 // docks. Their supports anchor into the outside face; no new walkable
 // surface is implied by the bases far outside the round landing.
 const terminals=[nodes.trussLower,nodes.trussUpper].map((n,k)=>{
  const G=group(n),base=new Batch()
  const roofY=k?4.8:3.9,archZ=-5.33
  base.box(d.deep,0,-1.85,archZ,9.59,2.58,2.86)
  base.box(d.stone,0,-.81,archZ-.55,9.81,.83,2.08)
  for(const side of [-1,1]){
   const x=side*3.48
   base.box(d.stone,x,.8,archZ,1.87,4.8,1.85,0,0,-side*.105)
    .box(d.split,x*.9,roofY-.26,archZ+.65,.79,.48,.91)
    .box(d.rust,x,.37,archZ+1.00,.14,2.6,.28)
    .box(d.aged,x*.82,.37,archZ+1.07,.93,.12,.42)
   for(let i=0;i<5;i++){
    const yy=.21+i*.53
    base.cyl(i%2?brass:d.rust,x*.95,yy,archZ+.9,.079,.21,8)
    base.save(side*(2.7+.25*i),yy,archZ+.98,0,0,-side*.43).box(d.green,0,0,0,.18,.27,.072).restore()
   }
  }
  base.save(0,roofY-1.5,archZ+.34,PI/2).rim(d.split,0,0,0,3.37,.49,1.17,18,0,PI,.009)
   .rim(brass,0,-.66,0,3.26,.12,.14,16,0,PI,.004).restore()
  base.box(d.deep,0,roofY+.53,archZ,7.12,1.04,2.09).box(d.stone,0,roofY+.06,archZ,7.47,.32,2.22)
   .box(d.rust,0,roofY-.18,archZ+.94,6.37,.16,.21)
  base.box(ink,0,roofY-.71,archZ+1.14,2.13,.74,.25)
   .box(d.green,-.52,roofY-.71,archZ+1.28,.43,.28,.059,0,0,PI/4)
   .box(gold,.51,roofY-.72,archZ+1.29,.34,.29,.064)
  base.bake(G)
  const shoe=new Batch().box(d.rust,0,0,0,1.61,.26,.53).box(brass,0,.17,.04,1.47,.072,.44)
   .box(d.green,0,.26,.16,.33,.12,.15).bake(G,0,1.06,archZ+.81)
  return {G,shoe}
 })
 const beam=group(nodes.trussLoad,0,-.21,0),stiff=new Batch()
 // Opposing splice angles remain below the traversed top floor.
 for(const x of [-5.4,5.4]){
  stiff.box(d.deep,x,-1.1,0,1.32,2.55,2.09)
  stiff.box(d.stone,x,-.55,0,1.61,.41,2.48)
  stiff.box(d.rust,x,-.39,.52,1.54,.13,.32)
  for(const k of [-1,1])stiff.cyl(brass,x-.43*k,-.35,1,.107,.16,8)
 }
 stiff.box(teal,0,-1.45,0,11.96,.56,.77).box(d.aged,0,-1.16,0,11.84,.13,.92)
 for(const x of [-4.4,-2.2,0,2.2,4.4]){
  stiff.box(d.green,x,-.83,.27,.203,.61,.407,0,0,PI/4)
  stiff.box(d.rust,x,-1.66,.79,.21,.76,.21,0,.13,-.23)
 }
 stiff.bake(beam)
 const rail=group(nodes.trussLoad,0,0,3.78)
 const loadRail=new Batch()
 for(let i=-5;i<=5;i++){
  loadRail.box(d.stone,i*.83,.11,0,.62,.21,1.23)
  loadRail.box(brass,i*.83,.24,0,.85,.064,.117)
 }
 for(const z of [-.49,.49])loadRail.box(ink,0,.23,z,8.85,.175,.096)
 // Use the existing rail-stop footprint. A real pair of stacked shoes
 // sinks with the corresponding load; they are not extra walk obstacles.
 const railStops=[-4.68,4.68].map(x=>{
  // Keep the two original bearing axes and the complete wheel track.
  // The old exposed springs sat inside a legal shoulder-width circle.
  // A load girder stays below that circle and carries the same vertical
  // reaction transversely to a box beyond the true outer face.
  const outboard=2.76, support=loadRail,sign=Math.sign(x)
  const prism=(A,E,sw,ew,depth,col)=>{
   const dx=E[0]-A[0],dz=E[2]-A[2],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l,P=(a,w,y,side)=>[a[0]+nx*w*side,a[1]+y,a[2]+nz*w*side],
    q=[P(A,sw,0,-1),P(A,sw,0,1),P(A,sw*.8,-depth,1),P(A,sw*.8,-depth,-1)],r=[P(E,ew,0,-1),P(E,ew,0,1),P(E,ew*.8,-depth,1),P(E,ew*.8,-depth,-1)]
   for(let j=0;j<4;j++){const k=(j+1)%4;support.face(j===0?col:j===2?d.deep:d.stone,q[j],q[k],r[k],r[j])}
   support.face(d.split,...q.slice().reverse());support.face(d.split,...r)
  }
  // At the old stop station the rail still seats on a shoulder. Its top
  // stays below the existing rail, not at a new contact height for a wheel.
  prism([x+sign*.71,-.72,-3.78],[x,-.335,.10],.25,.34,.39,d.stone)
  prism([x,-.335,.08],[x,-.43,outboard+.16],.32,.39,.48,d.split)
  support.box(d.deep,x,-.29,outboard,.57,.29,1.23)
   .box(d.aged,x,-.11,outboard,.48,.087,1.24)
   .box(d.stone,x,-.033,outboard,.46,.095,1.21)
  // Flush transverse steel keys pin the cantilever to the inboard rail.
  for(const side of [-1,1])support.box(d.rust,x+side*.275,-.413,1.32,.075,.12,2.45)
  const A=group(rail,x,0,outboard);A.name=x<0?"truss-left-compression-stop":"truss-right-compression-stop"
  new Batch().box(d.deep,0,.16,0,.45,.31,1.24)
   .box(d.aged,0,.34,0,.45,.081,1.29)
   .box(d.rust,0,.23,-.64,.37,.24,.063)
   .box(ink,0,.23,.64,.37,.24,.063).bake(A)
  const cap=group(A)
  new Batch().box(d.stone,0,0,0,.45,.13,1.3)
   .box(teal,0,.058,0,.41,.07,1.24)
   .box(brass,0,.051,-.641,.32,.032,.031)
   .box(brass,0,.051,.641,.32,.032,.031).bake(cap)
  const spring=new Batch().box(d.rust,0,0,0,.32,.44,1.08)
  for(let j=0;j<4;j++)spring.box(j%2?brass:d.deep,0,(j-1.5)*.095,0,.42,.043,1.22)
  const bellows=spring.bake(A)
  return {cap,bellows}
 })
 loadRail.bake(rail)
 const cargo=group(rail)
 const cradle=new Batch().box(d.deep,0,.43,0,1.52,.26,1.04)
  .box(d.stone,0,.81,0,1.37,.57,.94).box(d.split,0,1.18,0,1.12,.14,.86)
  .box(teal,0,.85,.51,.58,.42,.16)
 for(const x of [-.58,.58])for(const z of [-.49,.49]){
  cradle.save(x,.309,z,PI/2).cyl(brass,0,0,0,.22,.17,11).restore()
 }
 cradle.hoop(brass,0,.86,.65,.173,.045,0).box(gold,0,.98,.64,.055,.1,.055,0,PI/4).bake(cargo)
 function meter(base,x){
  const o=group(base,x,1.25,1.72),a=new Batch().box(ink,0,0,0,.64,1.72,.22)
  for(let i=0;i<11;i++)a.box(i===5||i===8?d.rust:brass,-.21,.138*(i-5),.153,i%5?.087:.18,.033,.044)
  a.box(d.green,0,-.31,.099,.27,.72,.13).bake(o)
  const arm=new Batch().box(light,.03,0,.21,.38,.053,.08)
   .box(brass,-.09,0,.24,.13,.132,.041,0,PI/4).bake(o)
  return arm
 }
 // Recessed brass wheels, flush with the known foot plane. Cross and
 // open crossbar are carved shapes, else the two look like duplicate buttons.
 const plates=trussFootZones.map(({x,z,braced})=>{
  const P=group(nodes.trussLoad,x,0,z)
  new Batch().rim(d.deep,0,.006,0,.774,.184,.014,18)
   .rim(d.aged,0,.007,0,.729,.066,.013,18)
   .cyl(d.stone,0,-.21,0,.752,.40,18).bake(P)
  const pos=group(P,0,.003,0)
  const T=new Batch().cyl(braced?d.green:d.rust,0,0,0,.593,.014,16)
   .box(brass,0,.006,0,.96,.007,.083)
  if(braced)T.box(gold,0,.006,0,.085,.007,.93)
  else T.box(ink,0,.005,0,.22,.009,.26)
  T.bake(pos)
  // The visual extension is larger than the jaw travel, like a 3:1
  // mechanical witness. It's outside the normal actor corridor and supported
  // by the real plate bed; not an animated HUD.
  new Batch().box(d.aged,0,-.28,-.62,.31,.27,.86)
   .box(d.deep,0,-.36,-1.67,.45,.22,1.68).bake(P)
  return {pos,braced}
 })
 const fork=group(nodes.trussJaw,2.26,2.76,-1.64)
 new Batch().box(d.deep,0,-.21,.31,.29,.64,.72).box(ink,-.01,-.48,.33,.26,.43,.47)
  .box(brass,.009,.22,.14,.31,.15,.19).bake(fork)
 const toe=new Batch().box(d.rust,0,0,0,.22,.65,.21).box(light,0,.29,-.13,.18,.084,.07)
  .bake(fork,0,-.37,0)
 const gauges=[meter(nodes.trussLoad,-1.23),meter(nodes.trussLoad,1.23)]
 const uppers=[meter(nodes.trussAnchor,-1.23),meter(nodes.trussAnchor,1.23)]
 const jaw=group(nodes.trussAnchor,0,-.49,-.57)
 const lip=group(nodes.trussJaw,0,2.81,trussKeelFork.lipZ)
 const lowLip=new Batch().box(d.rust,0,.26,0,4.65,.52,trussKeelFork.lipDepth)
  .box(brass,0,.018,.16,4.17,.045,.20)
  // Tie the stone cheeks into the crown, not below the measured lip.
  // The right-hand walking diagonal sweeps underneath these two anchors.
  .box(d.stone,-2.08,.31,.02,.31,.50,.48).box(d.stone,2.08,.31,.02,.31,.50,.48)
 const faceZ=trussKeelFork.lipDepth*.5+.00001
 for(const x of [-trussKeelFork.side,trussKeelFork.side]){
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
 const K=trussKeelFork, keelFork=group(nodes.trussJaw,0,0,K.parkZ),cross=new Batch()
 keelFork.name='truss-real-underbeam-fork'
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
  const joint=group(nodes.trussJaw,side*K.side,2.87,-.70)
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
 const L=linkage(nodes.trussJaw,-1,3),H=linkage(nodes.trussAnchor,1,5)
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
  const visible=!!(s.study&&s.echoLatch&&s.water===2&&!s.final)
  frame.visible=beam.visible=rail.visible=jaw.visible=lip.visible=fork.visible=keelFork.visible=L.M.visible=L.handle.visible=H.M.visible=H.handle.visible=visible
  for(const {G} of terminals)G.visible=visible
  for(const {joint} of stops)joint.visible=visible
  if(!visible)return
  const q=bearingForces(s)
  const caught=id==='trussJaw'&&anim?.kind==='truss-lock'?(anim.ease||0):+(stable.trussKeel===1)
  const age=attempt?t-attempt.started:0
  const aLow=attempt?.at==='trussJaw',aHigh=attempt?.at==='trussAnchor'
  const pull=clamp(age/.13,0,1)*(1-clamp((age-.98)/.38,0,1))
  const localLow=caught||((aLow?pull:0)*.72),localHigh=id==='trussAnchor'&&anim?.kind==='truss-lock'?(anim.ease||0):stable.trussKeel===2?1:(aHigh?pull*.72:0)
  keelFork.position.z=K.parkZ+(K.dockZ-K.parkZ)*caught+(caught||!aLow?0:trussForkOffer(attempt?.issue,age))
  L.M.visible=L.handle.visible=s.echoShunt===1&&!s.echoFace
  H.M.visible=H.handle.visible=s.echoShunt===2&&s.echoFace===1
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
  jaw.position.y= -.52-.31*Math.max(0,(s.trussBrace||0)-1)+tug
  jaw.rotation.z= -q.wedgeAngle*PI/180
  lip.position.y=q.clearance
 }
 return {update,frame,quarryCut,cargo,gauges,uppers,lip,jaw,plates,toe,keelFork,railStops,stops,linkWitness,lowerLink:L,wallLink:H}
}
