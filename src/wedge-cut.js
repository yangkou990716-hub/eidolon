import {buildWedgeQuarryCut} from './wedgeQuarryCut.js'
import {v,clamp,PI,teal,brass,light,ink,ivory,gold} from './world.js'
export function buildCut({root,group,nodes,Batch}){
 const frame=group(root),d={stone:0x253646,deep:0x253646,split:0xb5a488,aged:0xd49742,rust:0xd49742,green:0x296165}
 const quarryCut=buildWedgeQuarryCut({root:frame,Batch});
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
 const terminals=[nodes.wedgeLower,nodes.wedgeUpper].map((n,k)=>{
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
 return {frame,quarryCut,terminals,d}
}
