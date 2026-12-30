import {v,clamp,PI,teal,brass,light,ink,ivory,gold} from './world.js'
import {wedgeFootZones,wedgeKeelFork} from './wedge-zone-rules.js'
export function buildBalance({nodes,group,Batch},d){
 const beam=group(nodes.wedgeLoad,0,-.21,0),stiff=new Batch()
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
 const rail=group(nodes.wedgeLoad,0,0,3.78)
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
  const A=group(rail,x,0,outboard);A.name=x<0?"wedge-left-compression-stop":"wedge-right-compression-stop"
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
 const plates=wedgeFootZones.map(({x,z,braced})=>{
  const P=group(nodes.wedgeLoad,x,0,z)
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
 const fork=group(nodes.wedgeJaw,2.26,2.76,-1.64)
 new Batch().box(d.deep,0,-.21,.31,.29,.64,.72).box(ink,-.01,-.48,.33,.26,.43,.47)
  .box(brass,.009,.22,.14,.31,.15,.19).bake(fork)
 const toe=new Batch().box(d.rust,0,0,0,.22,.65,.21).box(light,0,.29,-.13,.18,.084,.07)
  .bake(fork,0,-.37,0)
 const gauges=[meter(nodes.wedgeLoad,-1.23),meter(nodes.wedgeLoad,1.23)]
 return {beam,rail,cargo,plates,fork,gauges,railStops,toe,meter}
}
