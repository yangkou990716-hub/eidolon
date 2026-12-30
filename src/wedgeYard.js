import {Batch,PI,TAU,ivory,pearl,slate,ink,teal,brass,gold,old,light} from './world.js'

// All heights here are normal to the inverted floor, relative to the sill.
// Below the apron, each bridge hands its load down a pair of raking struts.
function stay(b,a,c,w,col){
 const [x,y,z]=a,[X,Y,Z]=c,dx=X-x,dy=Y-y,dz=Z-z
 const len=Math.hypot(dx,dy,dz)
 b.box(col,(X+x)/2,(Y+y)/2,(Z+z)/2,w,w,len,Math.atan2(dx,dz),0,-Math.asin(dy/len))
}
function shaft(b,x,top,z,r,finish){
 b.save(x,top,z)
 const n=12
 b.cyl(finish,0,-20,0,r,40,n)
 for(let j=0;j<n;j++){
  const a=(j+.5)*TAU/n
  b.save(0,0,0,0,a)
  b.box(j%3?old:slate,0,-20,r*.963,r*.36,39,.12)
  for(let k=0;k<4;k++){
   const y=-5-k*10
   b.box(ink,0,y,r*.993,.16,8,.12)
   if(!(j%3))b.box(light,0,y,r*1.027,.06,6.7,.086)
   b.box(brass,0,y+3.55,r*1.033,.21,.21,.11,0,PI/4)
  }
  b.restore()
 }
 for(const h of [0,-1.02,-10,-20,-30]){
  b.cyl(slate,0,h,0,r*1.13,.74,24).cyl(brass,0,h+.33,0,r*1.15,.089,24)
   .cyl(brass,0,h-.37,0,r*1.12,.068,24)
 }
 b.cyl(ivory,0,.53,0,r*1.03,.33,24).cyl(teal,0,.74,0,r*.88,.11,24)
  .rim(gold,0,.84,0,r*.7,.062,.061,32)
 b.restore()
}
export function buildYard(sill){
 const foundations=new Batch()
 for(const [x,z,r] of [[0,0,2.2],[19,5,4.25],[22,-6,1.75],[-13,0,1.57],[-28,0,2.07]]){
  shaft(foundations,x,-1.87,z,r,ivory)
  for(const d of [-1,1])for(const f of [-1,1]){
   const end=[x+d*(r+3.55),-1.19,z+f*.88],heel=[x+d*r*.67,-10,z+f*.88]
   stay(foundations,heel,end,.55,slate)
   stay(foundations,[heel[0],-8,heel[2]],end,.18,brass)
   foundations.box(brass,...end,.62,.47,.84)
  }
 }
 for(let j=0;j<11;j++){
  const x=-26.4+2.4*j
  for(const z of [-.66,.66]){
   foundations.box(ink,x,-2.93,z,2.41,.22,.21)
   stay(foundations,[x-1.2,-2.9,z],[x,-.85,z],.16,brass)
   stay(foundations,[x+1.2,-2.9,z],[x,-.85,z],.16,old)
  }
 }
 foundations.bake(sill)
 // Cut terraces. Stagger joints and step the upper edge toward the shears.
 const bed=new Batch()
 for(let i=0;i<22;i++){
  const x=-22+i*2.4,z=-23-3*Math.sin(i*.74)
  const crown=-4+Math.floor(3*Math.sin(i*.48)+3*Math.cos(i*1.14))
  for(let j=0;j<9;j++){
   const h=crown-j*2.12
   bed.box([old,ivory,slate,old][(j+2*i)%4],x,h,z+j*.42,2.36,2.08,4.2,0,.021*Math.cos(i+j))
   if((i+j)%4===0)bed.box(brass,x,h+.86,z+2.16+j*.42,1.15,.13,.25)
  }
 }
 bed.bake(sill)
 // Recessed sheaves and twin cables, suspended below the edge of the
 // traversable apron. The outer counterweights never cross a deck.
 const bank=new Batch()
 for(const [x,y,z,r] of [[-16,12,-9,2.3],[-20,4,-14,1.9],[-11,6,-12,1.62],[12,11,-19,2.17],
  [18,16,-22,2.65],[26,8,-16,2.35],[-6,-5,9,2.01],[2,-3,12,1.48],[11,1,22,2.1],[20,-2,32,2.52]]){
  shaft(bank,x,y,z,r,pearl)
  bank.save(x,y-2.8,z+r*1.12)
  bank.hoop(brass,0,0,0,1.51,.17,0).hoop(slate,0,0,0,1.29,.18,0)
   .hoop(gold,0,0,.16,1.36,.036,0).save(0,0,.1,PI/2)
   .cyl(teal,0,0,0,.45,.68,24).cyl(gold,0,.35,0,.32,.08,24).restore()
  for(let j=0;j<8;j++)bank.box(brass,0,0,0,2.5,.067,.15,0,PI*j/8)
  for(const d of [-1,1]){
   bank.box(ink,1.53*d,-8,.12,.13,16,.15)
    .box(brass,1.53*d,-8,.21,.054,16,.05)
    .cyl(slate,1.53*d,-16,.13,.45,2.2,8)
    .cyl(brass,1.53*d,-15.2,.13,.49,.19,8)
  }
  bank.restore()
 }
 bank.bake(sill)
}
