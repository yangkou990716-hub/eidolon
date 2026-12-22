import {flow} from './instrument.js'
import {watchGesture} from './signals.js'
import {doorway,drumPortals} from './portals.js'
// Regional masonry, suspended orchards, a barrel organ, glass vaults and the dawn sail.
// All positions are in the same coordinate system as the docking model.
import {T,v,group,Batch,halo,PI,H,TAU,clamp,sin,cos,smooth,mix,ivory,pearl,old,slate,ink,teal,brass,gold,light} from './world.js'
import {gear,arch} from './works.js'
const sides=[-1,1],jade=0x175656,bronze=0x734431,iron=0x292027,ox=0x24746a,plum=0x51354f,
  stone=0xd8a177,rust=0xa04428,sea=0x84c8c2,mint=0xade0d8,blue=0x60e7ed
let seed=71861
function r(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const choose=a=>a[Math.floor(r()*a.length)]
function stick(b,c,x,y,z,u,v,w,width,taper=.74){
 let h=Math.hypot(u-x,v-y,w-z),a=Math.atan2(u-x,w-z)
 b.save((x+u)*.5,(y+v)*.5,(z+w)*.5,Math.acos((v-y)/h),a).cyl(c,0,0,0,width,h,6,width*taper).restore()
}
// Tessellated petal clumps with upward-facing highlight facets.
function crown(b,x,y,z,R,palette){
 for(let j=0;j<19;j++){
  let t=j*2.39996,h=Math.sqrt(j/19),u=x+R*h*cos(t),w=z+R*h*sin(t),v=y+R*(.32-h*.44+r()*.28),d=R*(.25+r()*.29)
  let color=choose(palette)
  for(let a=0;a<6;a++){
   let A=t+a*PI/3,B=t+(a+1)*PI/3
   let U=[u+d*cos(A),v,w+d*sin(A)],V=[u+d*cos(B),v,w+d*sin(B)]
   b.face(color,[u,v+.57*d,w],V,U,[u,v+.57*d,w],.79+.21*r())
   b.face(color,[u,v-.64*d,w],U,V,[u,v-.64*d,w],.59+.19*r())
  }
  let fluff=b.i.length
  for(let a=0;a<7;a++){
   let t=r()*TAU,i=u+d*cos(t),k=w+d*sin(t),m=v+d*(r()-.4),q=d*(.08+r()*.27)
   b.face(choose(palette),[i-q,m,k],[i,m+q,k-q],[i+q,m+.3*q,k],[i,m-q,k+q])
  }
  b.fine.push(fluff,b.i.length)
 }
}
function tree(b,x,y,z,h,theme){
 const palette=[[0xdd5834,0xf77a36,0xffb340,0xf6a949,0xd24b20],[0x216450,0x289469,0x5eae60,0x9bbe4e,0x16624f],[0xf06986,0xff9186,0xffb4a2,0xffd6bf,0xdd3f62],[0xba4162,0xf68a67,0x80305a,0xd94664]][theme]
 b.save(x,y,z,0,r()*TAU)
 stick(b,0x614130,0,-.15,0,h*.08,h*.44,0,h*.074)
 for(let i=0;i<5;i++){
  let a=i*2.4,q=h*(i===4?.08:.21+r()*.19),u=q*cos(a),w=q*sin(a),v=h*(.6+r()*.25+(i===4?.26:0))
  stick(b,0x654035,.08*h,h*.41,0,u*.76,v*.71,w*.8,h*.041,.5)
  stick(b,0x673735,u*.76,v*.71,w*.8,u,v,w,h*.024,.38)
  // Outer branches of the amber courtyard trees split asymmetrically.
  // Keep the seeded sequence for the rest of the city unchanged.
  if(theme===0&&i<4){
   const split=a+sin(x+y+i*4.13)*.58+1.14,k=.13*h
   const j=u+k*cos(split),l=w+k*sin(split),tip=v-h*(.086+.064*cos(i*4.7+z))
   stick(b,0x654035,u*.84,v*.79,w*.84,j,tip,l,h*.017,.29)
   for(let n=0;n<3;n++){
    const r=k*(.78-.135*n),t=split+n*2.4
    b.ball(palette[(i*2+n)%palette.length],j+r*.53*cos(t),tip+.031*h*n,l+r*.53*sin(t),r,r*.48,r*.88,6)
   }
  }
  crown(b,u,v,w,h*(.23+r()*.11),palette)
 }
 for(let j=0;j<6;j++)stick(b,bronze,.018*h,.16*h,0,h*.18*sin(j),0,h*.18*cos(j),.045*h,.07)
 b.restore()
}
function garland(b,x,y,z,n){
 for(let i=0;i<n;i++){
  let a=i*.117+.27*sin(i*.47+x),h=y-.33*i,u=x+.22*sin(a*2.1)
  b.box(0x36472b,u,h,z,.073,.47,.06,0,.21*cos(a*2))
  for(let d of sides)b.box(choose([0x236151,0x4e843a,0x87b343,0x388354]),u+.13*d,h+.1*d,z+.02,.23,.52,.09,a,d*.76)
 }
}
function lightwell(b,x,z,R,h){
 b.save(x,0,z)
 for(let i=0;i<12;i++){
  b.save(0,0,0,0,TAU*i/12)
  b.box(i%3?iron:bronze,0,-13,R,2*R*.276,h,2)
  for(let y of [-29,-13,3,19])b.box(i%2?ox:bronze,0,y,R-1,2*R*.276,.85,.76).box(brass,0,y+.52,R-1.2,2*R*.276,.12,.56)
  b.box(ox,-.16*R,-10,R-1.22,.38,h,.42)
  b.box(light,-.16*R,-11,R-1.45,.092,28,.2)
  b.restore()
 }
 b.restore()
}
function lancet(b,x,y,z,w,h,colors){
 // A pointed window. The coloured voussoirs are double-sided.
 const pane=(a,b1,c,d,color)=>{b.face(color,a,b1,c,d);b.face(color,d,c,b1,a)}
 b.save(x,y,z)
 for(let i=-3;i<3;i++){
  let x=i*w/6,xx=(i+1)*w/6,top=q=>h*(1-.34*Math.pow(Math.abs(q/w*2),1.7))
  for(let j=0;j<6;j++){
   let pts=(q,k)=>[q,.03+top(q)*k/6,0]
   let a=pts(x,j),d=pts(xx,j),u=pts(x,j+1),v=pts(xx,j+1),m=[(x+xx)*.5,.25*(a[1]+d[1]+u[1]+v[1]),.06]
   let col=colors[(Math.abs(i*2+1)+j*2)%colors.length]
   pane(a,d,m,a,col);pane(d,v,m,d,choose(colors));pane(v,u,m,v,colors[(i+j+4)%colors.length]);pane(u,a,m,u,col)
   b.box(plum,(x+xx)*.5,(a[1]+d[1])*.5,.067,w/6+.02,.055,.12,0,Math.atan2(d[1]-a[1],xx-x))
  }
  b.box(i?plum:brass,x,top(x)/2,0,.097,top(x),.19)
  stick(b,gold,x,top(x),0,xx,top(xx),0,.105,1)
 }
 for(let d of sides)b.box(plum,d*w/2,h*.33,0,.31,h*.69,.52).box(brass,d*w/2,h*.33,.27,.058,h*.69,.08)
 b.hoop(brass,0,h*.61,.2,w*.313,.079,0,0,36)
 b.hoop(gold,0,h*.61,.2,w*.19,.047,0,0,28)
 for(let i=0;i<8;i++)b.save(0,h*.61,.2,0,0,i*PI/4).box(light,0,w*.188,0,.056,.24*w,.077).restore()
 b.restore()
}
export function living({root,nodes,events,drum,sail,hframe}){
 seed=71861
 function place(b,x,y,z,to=root,bg=true){
  let o=b.bake(to,x,y,z);o.userData.landmark=true;if(bg)o.layers.set(1);return o
 }
 // The court hangs on two immense braided weights. The first cable actually
 // carries the wall which reappears, turned, at the final landing.
 for(let d of sides){
  for(let j=0;j<3;j++){
   let b=new Batch(),x=d*(j===1?23:14),z=10-14*j
   b.save(0,0,0,0,0,j===1?PI:0)
   b.box(stone,0,-2,0,9,4,10).box(rust,0,-1.6,0,9.38,.6,10.4).box(pearl,0,-.4,0,10,.73,10.84)
   for(let k=0;k<4;k++){
    b.box(j%2?stone:old,0,-5-k*1.57,0,7-k*1.19,1.74,8-k*1.16)
    b.box(bronze,0,-5.7-k*1.57,0,7.3-k*1.19,.13,8.25-k*1.16)
   }
   b.cyl(brass,0,-12,0,.35,5,8,.72)
   tree(b,-d*1.4,0,0,j===1?11:7+j,0)
   for(let k=-3;k<4;k++)garland(b,-d*4.96,.08,k*1.31,7+Math.floor(r()*17))
   b.restore()
   // Lower the western hanging garden clear of the inverted arc-to-court crossing.
   place(b,x,j===1?11:d<0&&j===2?-17:-1+j,z,root,false)
   let weight=new Batch().box(bronze,0,0,0,3.2,11,3.2).box(rust,0,-.21,0,3.45,8,3.47)
   for(let z of [-1,1])weight.box(gold,0,-.2,z*1.77,.26,8,.16).cyl(brass,z*1.12,17,0,.11,34,8)
   for(let h of [-5,-3,3,5])weight.box(brass,0,h,0,3.73,.39,3.72)
   let a=place(weight,d*9.91,13,z-5)
   events.push(s=>a.position.y=11+9*j-7*s.claw+(j%2?-1:1)*5*s.roll+12*s.final)
  }
  let wall=new Batch()
  for(let j=0;j<6;j++){
   let h=12+j*2.7,z=-22+j*10
   wall.box(rust,0,h/2-21,z,5.6,h+36,8.69)
   for(let k=0;k<5;k++)wall.box(k===0?ivory:stone,-d*.21,h-2.47*k-2,z,6.52,.23,9)
   wall.save(0,h-4,z,0,H)
   for(let k=0;k<11;k++)wall.box(k%4?pearl:stone,4.6*cos(k*.19),4.6*sin(k*.19),0,.81,.94,3,0,k*.19)
   wall.restore()
  }
  place(wall,d*31,0,0)
 }
 // Deep organ pipes face the moon. Offset crank pins ride independent flywheels.
 for(let d of sides){
  let b=new Batch()
  for(let j=0;j<13;j++){
   let height=18+6*cos(j*.76),x=d*(33+6*cos(j*.46)),z=-30-3.43*j
   // These three real pipe ranks straddle the new hollow-shaft bridge at
   // z=-60, floor y=10. Drop the entire assemblies, not just their visual
   // caps or the camera-facing walls. The tallest rim is below the soffit.
   const ceiling=[7.15,6.50,7.38],high=Math.max(height-1.50,height-2+.545,-3+(17+j%4)*.5);
   const drop=d===1&&j>=8&&j<=10?Math.min(0,ceiling[j-8]-high):0;
   b.save(0,drop,0);
   b.cyl(j%2?bronze:ox,x,-13,z,1.62,2*height+23,10)
   for(let k=0;k<5;k++)b.cyl(k===4?gold:iron,x,height-2-8*k,z,1.83,1.09,12)
   b.box(light,x-d*1.57,-3,z,.12,17+j%4,.16)
   b.restore()
  }
  place(b,d>0?12:-18,0,0)
  for(let j=0;j<4;j++){
   let m=new Batch(),x=d*(20+j*5),z=-42-j*7
   m.cyl(iron,0,-8,0,2.9,22,12)
   for(let y of [-14,-5,1])m.cyl(ox,0,y,0,3.41,1.71,12).cyl(brass,0,y+.9,0,3.51,.23,12)
   m.cyl(bronze,0,8,0,1.36,16,8).cyl(iron,0,16,0,2.57,3,8)
   let a=place(m,x,-16,z)
   // The moving piston at (-25,-49) used to rise through the inverted
   // clutch. Its cap reaches 17.5 m above the pivot. Reserve 3.5 m for
   // the walking surface, the traveller and the camera at maximum lift.
   const pivot=d<0&&j===1?-31:-26
   events.push((s,t)=>a.position.y=pivot+6*cos(t*.41+j+H*s.orbit)+s.water*2)
  }
 }
 let pit=new Batch();lightwell(pit,0,-50,31,32);place(pit,0,-13,0)
 for(let i=0;i<3;i++){
  let b=new Batch(),R=24-6*i
  b.rim(i%2?bronze:ox,0,0,0,R,3.6,2.61,72)
  for(let j=0;j<52;j++)b.save(0,0,0,0,j*TAU/52).box(bronze,0,.36,R-3.71,1.27,2.34,2.27).box(j%4?brass:light,0,1.36,R-1,.45,.29,1.42).restore()
  let a=place(b,0,-11-i*3.6,-50)
  events.push((s,t)=>a.rotation.y=(i%2?-1:1)*(.047*t+s.wheel*.62+s.orbit*.44))
 }
 // Hanging orchards with split waterfalls, blossoms and exposed roots.
 for(let [x,y,z,h] of [[9,20,-94,9],[-6,20,-104,8],[-29,20,-94,7],[-29,21,-104,11],[-8,21,-80,6],[-31,20,-82,9],[-34,14,-92,7],[-19,14,-106,7],[-5,14,-93,6]]){
  let b=new Batch(),down=y<17
  b.save(0,0,0,0,0,down?PI:0)
  b.cyl(0x304644,0,-1.82,0,1.26,3.6,9,3.17).cyl(jade,0,-.38,0,3.21,.7,12)
  b.cyl(0x79a749,0,-.067,0,3.29,.26,12)
  tree(b,0,0,0,h,down?3:2)
  for(let i=0;i<12;i++){
   let t=i*TAU/12
   garland(b,3.12*cos(t),0,3.12*sin(t),6+Math.floor(r()*16))
   stick(b,bronze,2*cos(t),-1,2*sin(t),1.46*cos(t+1),-3-r()*5,1.46*sin(t+1),.149,.02)
  }
  b.restore();place(b,x,y,z,root,false)
 }
 for(let [x,z,dir] of [[-9,-118,1],[-31,-115,1],[15,-91,1],[-20,-78,-1],[-2,-106,-1],[-40,-103,-1]]){
  let b=new Batch(),ribs=new Batch()
  for(let i=0;i<16;i++){
   let x=(i-7.5)*.29
   b.box(choose([blue,mint,sea,sea,0x41b4bb]),x,-17,cos(i)*.12,.29,34,.14)
   for(let j=0;j<4;j++)ribs.box(mint,x,-j*6-r()*5,.28,.068,.64+r()*2,.11)
  }
  let a=place(b,x,dir>0?31:3,z),q=place(ribs,0,0,0,a)
  a.rotation.z=dir>0?0:PI;events.push((s,t)=>{q.position.y=-((t*5)%6);a.scale.x=.92+.06*sin(t+z)})
 }
 let petals=new Batch()
 for(let j=0;j<128;j++)petals.box(choose([0xffb69f,0xff7d83,pearl]),r()*38-34,8+r()*18,-80-r()*31,.16,.064,.11,j,j*1.832)
 let drift=place(petals,0,0,0)
 events.push((s,t)=>{drift.position.x=1.8*sin(t*.37);drift.position.y=1.7*cos(t*.5);drift.rotation.y=.02*sin(t*.326)})
 // Two nested choirs. The inner lights travel with the outer frame.
 const glass=[0x49d6d0,0x576cd2,0xd74680,0x7741a8,0xffbd5b,0xf78a58,0x56a8e9]
 for(let i=0;i<4;i++){
  // Bake the rotation before clipping so the frame and stained glass
  // share the same local sockets as the carriage turns.
  let b=new Batch().save(0,0,0,0,0,i*H+PI/4)
  for(let j=0;j<3;j++){
   let z=j*9+3
   b.save(0,11.74,z,-H,H)
   lancet(b,0,-4,0,7.3,8,glass);b.restore()
   b.box(plum,4.8,11.7,z,1.43,.92,9.26)
   b.box(gold,4.8,11.2,z,.15,.27,9.26)
  }
  b.restore()
  if(i===3){
   drumPortals(b)
   // The swinging counterweight's cabin sweeps past the lower side of
   // this lancet. In drum coordinates all old coat hits were at x=10.8–
   // 11.11, y=5.00–5.34, z=12.70–12.97. Continue the same opening
   // narrowly down to the moving cabin, rather than hiding the glazing.
   doorway(b,[9.38,3.58,11.48],[12.38,5.52,13.78])
  }
  place(b,0,0,0,drum)
 }
 for(let d of sides){
  for(let j=0;j<5;j++){
   let b=new Batch()
   lancet(b,0,0,0,10.4,24,glass)
   b.box(plum,5.83,8,0,1.62,47,3.3).box(brass,5.71,8,1.69,.36,47,.4)
   for(let k of [-6,0,15,20,24])b.box(plum,5.84,k,0,2.54,.79,3.7)
   // East lancet: local +X runs along world +Z. The inverted bridge
   // lies at local Y=21; the arch below it needs the same clearance.
   if(d===1&&j===1)doorway(b,[-.1,18.42,-2.2],[4.1,22.1,2.2])
   // The eastern end lancet is scenery, not the actual swinging garden
   // drum. Set the whole glazed frame back from the swept h landing.
   const setback=d===1&&j===0?9:0
   let a=place(b,-48+d*21,-7,-112+12*j-setback);a.rotation.y=-d*H
  }
 }
 for(let j=0;j<5;j++){
  let b=new Batch()
  b.save(0,0,0,H);b.rim(plum,0,0,0,22,.93,2.7,42,0,PI)
  b.rim(gold,0,0,0,21.04,.14,2.8,42,0,PI);b.restore()
  if(j===1)doorway(b,[-1.58,-24,-.6],[2.1,-19,4.6])
  // After the garden has turned, this static end of the nearby arcade
  // was still in the shoulder of the west-south walking rim. Relieve
  // only its lower east socket, following the existing cut-window rule.
  if(j===0)doorway(b,[-.20,-24,-1.6],[11.3,-18.26,1.6])
  let q=place(b,-48,13,-112+j*12);q.rotation.z=H
 }
 let veil=new Batch()
 for(let j=0;j<12;j++){
  veil.save(0,0,0,0,0,j*PI/6);lancet(veil,0,1.8,0,3.61,11,glass);veil.restore()
 }
 for(let j of [2.2,6,13,14.2])veil.hoop(brass,0,0,0,j,.22,0,0,64)
 place(veil,-48,6,-116)
 for(let d of sides){
  let b=new Batch()
  b.box(plum,0,0,0,.36,.29,31)
  for(let i=0;i<9;i++)b.box(gold,0,0,-14+i*3.53,.56,.57,.22)
  // The running guides mount on the outer crown. They do not ride
  // through the traveller on the 2nd inner turn or on the outward exit.
  let a=place(b,d*2.11,10.71,12,drum)
  a.name=d<0?'house-outboard-guide-left':'house-outboard-guide-right'
  events.push(s=>a.rotation.y=-d*.155*smooth(s.hook-1))
 }
 // Lantern ribs fold out along the same arcade the player glimpsed from below.
 for(let i=0;i<10;i++){
  let q=group(root,-39+4.18*i,0,-26)
  for(let d of sides){
   let b=new Batch()
   b.box(iron,0,-3.7,0,.21,7.4,.21).box(gold,0,-5.7,0,.43,1,.43)
   b.cyl(light,0,-6.26,0,.41,1.72,6,.65).cyl(rust,0,-7.34,0,.117,.81,7,.49)
   let a=place(b,0,0,d*3.11,q)
   halo(a,0,-6.11,0,5.96,0xff7022,.72)
   events.push((s,t)=>{a.rotation.x=d*((1-s.link)*1.41+.09*sin(t+i)+.86*s.final)})
  }
  events.push(s=>q.position.y=15*(1-s.link)+2*s.link)
 }
 // A pair of chain runs links the tower hoist to the bucket's escapement.
 // The tooth index follows both the falling tower and the gear setting.
 for(let [x,z,toX,toZ] of [[-40,-50,0,-74],[0,-74,24,-50]]){
  let b=new Batch(),len=Math.hypot(toX-x,toZ-z),yaw=Math.atan2(toX-x,toZ-z)
  for(let d of sides){
   b.box(bronze,d*.51,0,len/2,.21,.26,len)
   b.box(ox,d*.51,-.16,len/2,.11,.08,len)
  }
  let run=place(b,x,-6.35,z);run.rotation.y=yaw
  let teeth=new Batch()
  for(let j=0;j<len-1;j++)teeth.box(j%5?brass:light,0,0,j,1.2,.17,.21)
  let pull=place(teeth,0,0,0,run)
  events.push(s=>{run.visible=s.link>.001;run.scale.z=Math.max(.001,smooth(s.link));pull.position.z=(8.1+s.wheel+2-s.lift)%1;run.position.y=-10+3.65*s.link})
 }
 for(let d of sides){
  let b=new Batch()
  // Gold leaf shutter blades around the sun slide apart, opening a new view.
  for(let i=0;i<8;i++){
   b.save(0,0,0,0,0,d*(.1+i*.19))
   b.box(i%2?bronze:rust,0,4.5,0,1.24,7.78,.15,0,d*.17)
   b.box(gold,0,5.8,.13,.057,6.91,.1,0,d*.17)
   b.restore()
  }
  let blind=place(b,d*3,10,-46)
  events.push(s=>{blind.visible=s.final>.04;blind.position.x=d*(3+14*smooth((s.final-.38)/.62));blind.rotation.z=d*(.48+s.final*1.32);blind.scale.setScalar(.001+.91*smooth(s.final*3))})
 }
 // Dawn fans unfurl below the plane of gravity.
 for(let d of sides){
  let b=new Batch()
  for(let i=0;i<17;i++){
   b.save(0,0,0,0,0,d*(i*.075+.15))
   let h=19+i*.94
   b.box(i%3?pearl:stone,0,h/2,0,.41,h,.64).box(gold,.22,h/2,0,.17,h,.22)
   b.box(light,0,h,0,.58,1.95,.47,0,PI*.25)
   b.restore()
  }
  let a=place(b,d*6,1,-47)
  events.push((s,t)=>{a.visible=s.final>.01;a.scale.y=.04+.96*smooth(s.final);a.rotation.z=d*(PI+(1-s.final)*1.6)})
 }
}

// Twin-wick lanterns share a silhouette. Keep them on the rail posts, off
// the walking lanes. A quiet or muted journey retains every static cue.
export function lanterns(nodes){
 const flame=0xffab39,wick=light
 function lamp(parent,x,y,z){
  const pivot=group(parent,x,y,z)
  const shell=new Batch()
  shell.cyl(ink,0,0,0,.39,.17,8,.31)
   .cyl(brass,0,.12,0,.34,.08,8)
   .cyl(ink,0,.86,0,.48,.21,8,.19)
   .cyl(gold,0,.98,0,.16,.11,8,.08)
   .hoop(brass,0,1.14,0,.145,.031,0,0,12)
  const fire=new Batch()
  for(const d of sides){
   shell.box(brass,d*.32,.48,0,.038,.72,.062)
   fire.ball(flame,d*.151,.43,0,.143,.335,.15,10)
    .ball(wick,d*.151,.44,.064,.1,.245,.122,10)
  }
  shell.bake(pivot)
  const lens=fire.bake(pivot)
  const glow=halo(lens,0,.45,.14,3.5,flame,.83)
  return {pivot,lens,glow}
 }
 const home=lamp(nodes.a,2.43,1.045,0),east=lamp(nodes.out,1.72,1.045,-1.72)
 const echo=lamp(nodes.bolt,-2.6,1.9,-2.75)
 new Batch().cyl(brass,0,2.85,0,.035,3.15,8).cyl(gold,0,1.26,0,.076,.14,8).bake(echo.pivot)
 const dawn=lamp(nodes.end,2.43,1.045,0)
 // The keeper takes the left baluster's place. The pivot is the
 // shoulder. Keep the handle beneath the hand as the lantern is lifted.
 const keeper=group(nodes.end,-2.43,.11,0)
 keeper.rotation.y=.71
 const mantle=new Batch().cyl(ink,0,.55,0,.52,1,14,.27)
  .cyl(teal,0,.76,0,.49,.93,14,.27).cyl(gold,0,.3,0,.51,.047,12)
  .ball(teal,0,1.46,0,.36,.41,.34,14)
  .ball(ink,0,1.43,.195,.27,.284,.19,14)
  .cyl(flame,0,1.18,0,.34,.12,12)
 for(const d of sides)mantle.ball(wick,d*.081,1.43,.37,.021,.05,.02,8)
 mantle.bake(keeper)
 const arm=group(keeper,.23,1.1,0)
 new Batch().box(teal,.29,0,0,.6,.18,.21)
  .box(brass,.56,0,0,.09,.21,.23).ball(ink,.68,0,0,.124,.12,.12,8).bake(arm)
 const dusk=lamp(arm,.68,-.79,0)
 dusk.pivot.scale.setScalar(.63)
 // A blue linen bow on a repaired bronze plate. The same split tails
 // hang from the keeper's handle. No tag/marker or collision is added.
 const linen=0x237eae,edge=0x62bdce
 function knot(to,x,y,z,k){
  const b=new Batch()
  for(const sign of [-1,1]){
   b.save(sign*.12,.045,0,0,0,-sign*.54).hoop(linen,0,0,0,.135,.045,0,0,12).restore()
   b.save(sign*.062,-.035,0,0,0,sign*.24).box(linen,0,-.125,0,.091,.26,.049)
    .box(edge,-.024,-.115,.026,.011,.22,.012).restore()
  }
  b.ball(linen,0,.021,.025,.096,.088,.074,8)
  const m=b.bake(to,x,y,z);m.scale.setScalar(k);return m
 }
 knot(arm,.65,-.09,.1,.71)
 const mending=group(nodes.o,1.49,.145,-.59)
 mending.rotation.y=-.35
 const plate=new Batch().box(0x805039,0,.027,0,.76,.083,1.35)
  .box(0xbd8053,0,.08,-.035,.63,.043,1.16)
 for(const x of [-.236,.236])for(const z of [-.43,.43])plate.cyl(gold,x,.119,z,.050,.031,8)
 plate.bake(mending)
 // The pin and knot stand proud of the broad plate, readable edge-on.
 new Batch().box(brass,0,.18,-.34,.22,.25,.18).bake(mending)
 knot(mending,0,.36,-.24,1.22)
 let handLamp
 const steps=new Batch()
 for(let i=0;i<6;i++){
  const d=i%2?1:-1
  steps.save(.8+d*.21,.139,1.89-i*.75,0,-d*.17)
   .box(light,0,0,.16,.21,.015,.139)
   .box(gold,0,0,-.077,.278,.017,.265)
   .box(light,0,.01,-.124,.268,.01,.132).restore()
 }
 const tracks=steps.bake(nodes.b)
 const firstSteps=steps.bake(nodes.o,0,.018,.15)
 // Reflected light is broken into ripples on the wet underside and pool.
 const glints=new Batch()
 for(let i=0;i<12;i++){
  const w=.08+.22*Math.sin(i*.27)
  for(const d of sides)glints.box(i%4?wick:flame,d*.19+.046*sin(i*3),0,(i-5)*.104,w,.016,.075)
 }
 const water=new Batch().cyl(0x237c82,0,0,0,.76,.014,32)
 water.rim(0x8de8d9,0,.01,0,.72,.025,.017,32)
 const mirror=water.bake(nodes.k,1.05,.143,-.86)
 const reflection=glints.bake(mirror,0,.028,0)
 for(const d of sides)halo(mirror,d*.19,.05,0,1.32,flame,.9)
 const pool=glints.bake(nodes.e,.73,.246,-.33)
 const pipe=new Batch().rim(wick,0,0,0,1.64,.096,.04,48)
  .rim(wick,0,0,0,1.9,.073,.03,48).bake(nodes.j,0,.14,0)
 // Each crest coincides with one bell. Only the responding light moves.
 const pair=(t,period)=>t>0&&t<2*period?sin(t*PI/period)**2:0
 function shine(lamp,strength){
  lamp.lens.scale.setScalar(1+.38*strength)
  lamp.glow.material.opacity=.62+.38*strength
 }
 return g=>{
  const s=g.s,lit=g.s.water===2,age=g.reply?g.time-g.reply.at:Infinity
  const power=flow(s).power
  const pulse=g.prefs.reduce?0:pair(age-.165,.51)
  const cue=g.reply?.key
  firstSteps.visible=tracks.visible=!!(s.roll===2&&s.claw&&(!s.study||s.channel)&&!s.final&&!g.anim?.delta?.roll)
  mirror.visible=pool.visible=power
  const shimmer=cue==='mill'?pulse:0
  reflection.scale.setScalar(.74+.66*shimmer)
  pool.scale.setScalar(.74+.66*shimmer)
  pipe.visible=lit
  pipe.scale.setScalar(1+(g.reply?.key==='pipe'?pulse*.16:0))
  pool.position.z=-.33+(g.prefs.reduce?0:.075*sin(g.time*2.5))
  home.lens.visible=!!s.link
  echo.pivot.visible=east.lens.visible=!!s.shutter
  keeper.visible=dusk.lens.visible=dawn.lens.visible=!!s.final
  const gesture=watchGesture(g)
  // The start/end post is a fixture; the travelling light really belongs
  // to the protagonist's hand and follows the arm while walking or rolling.
  if(!handLamp&&g.pilot?.signalHand){
   handLamp=lamp(g.pilot.signalHand,0,0,0)
   handLamp.pivot.scale.setScalar(.43)
   handLamp.pivot.name='journey.handlantern'
  }
  if(handLamp){
   // Position the *handle* at the palm, not the base of the cage.
   handLamp.pivot.quaternion.copy(g.pilot.signalHand.quaternion).invert()
   const down=v(0,-1.14*.43,0).applyQuaternion(handLamp.pivot.quaternion)
   handLamp.pivot.position.set(down.x,-.42+down.y,down.z-.035)
   shine(handLamp,gesture.hand)
  }
  mending.visible=!!(s.roll||s.claw||g.anim?.kind==='hinge'&&g.anim.fraction>.5)
  const wave=gesture.keeper
  shine(home,cue==='home'?pulse:0)
  shine(east,cue==='window'?pulse:0)
  shine(echo,cue==='window'?pulse:0)
  shine(dusk,wave)
  shine(dawn,0)
  arm.rotation.z=.34+wave*.86
  dusk.pivot.rotation.z=-arm.rotation.z
  dusk.pivot.position.set(.68-.79*sin(arm.rotation.z),-.79*cos(arm.rotation.z),0)
 }
}
