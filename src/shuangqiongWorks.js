import {Batch,group,brass,gold,ivory,teal,ink,light,H,PI} from './world.js'
const water=0x60e7ed
// 黃銅的刻度在走道外，青色的活動件跟同一個機關值走。
export function mechanism(root,h,tiny,points){
 const b=new Batch(),moves=[]
 function moving(mesh,move){moves.push((a,b,c)=>move(mesh,a,b,c))}
 function wheel(x,y,z,r){
  return new Batch().hoop(brass,0,0,0,r,.12,0,0,24)
   .box(teal,0,0,0,r*2,.19,.23).box(teal,0,0,0,.19,r*2,.23)
   .ball(water,0,0,0,.29).bake(root,x,y,z)
 }
 function lintel(x,z,n){
  for(const d of [-1,1])b.cyl(ivory,x+d*2.2,1.6,z,.27,3.2,12,.2)
  b.hoop(brass,x,3.2,z,2.2,.19,0,0,24,PI)
   .box(ink,x,4.46,z,2,.84,.36)
  for(let j=0;j<n;j++)b.box(water,x+(j-(n-1)/2)*.57,4.46,z,.23,.55,.48)
 }
 if(h===1){
  if(tiny){
   b.box(teal,8,.31,3.48,4.6,.62,.56)
   for(let x of [6.5,8,9.5])b.box(brass,x,.68,3.48,.19,.15,.69)
   const stone=new Batch().box(ivory,0,0,0,1.3,.93,1.1)
    .box(water,0,0,0,.21,1,1.16).bake(root,0,1.18,3.71)
   moving(stone,(m,a)=>m.position.x=6.5+1.5*a)
  }else{
   lintel(9,-2.5,1)
   const beam=new Batch().box(ivory,0,0,0,8,.72,2.52)
    .box(teal,3.86,0,0,.43,.78,2.61).bake(root)
   moving(beam,(m,a)=>m.position.set(-.3+a*2.4,-1.2+.29*a,0))
  }
 }
 if(h<=2){
  const peg=new Batch().box(brass,0,-.42,0,1.4,.84,.98)
   .box(water,0,0,0,1.1,.12,.41).bake(root)
  if(tiny){
   const [x,z]=points.rim
   moving(peg,(m,a,b,c)=>m.position.set(x+(c-1)*1.56,.87,z-3.64))
  }else moving(peg,(m,a,b,c)=>m.position.set(4.5,-.97-(c-1)**2,2*(b-1)))
 }
 if(h===2){
  if(tiny){
   const wall=new Batch().box(ivory,-2,0,0,4,.42,3.12)
    .box(teal,-2,.02,0,3.62,.43,.48).bake(root,-2.92,-.35,0)
   moving(wall,(m,a)=>m.rotation.z=(a-1)*H)
   b.hoop(water,-9,.13,-8,1.56,.09)
  }else moving(wheel(9,1.24,-3.34,1.3),(m,a)=>m.rotation.z=a*H)
 }
 if(h===3){
  if(tiny){
   // 缺口朝向繞行的終點，讓三道陰刻從旅人肩後看得見。
   const screen=group(root,-5,0,-4)
   screen.rotation.y=-.95
   const panel=new Batch().box(teal,0,1.48,0,.46,2.96,3.94)
   for(const y of [.11,2.97])panel.box(brass,0,y,0,.55,.19,4.14)
   for(let i=-1;i<=1;i++)panel.box(ink,.24,1.7,i*.83,.07,2,.48)
    .box(water,.27,1.7,i*.83,.12,1.77,.31)
   panel.bake(screen)
   const cover=new Batch().box(brass,0,0,0,.16,2.44,3.47).bake(screen,.45,1.62,0)
   moving(cover,(m,a,b,c)=>m.position.y=b?1.62:1.62-c*1.45)
  }else{
   for(const [j,id] of ['leaf','spur','seal'].entries()){
    const [x,z]=points[id]
    b.save(x-2.56,0,z,0,H);lintel(0,0,j+1);b.restore()
   }
  }
 }
 if(h===4){
  if(tiny){
   moving(wheel(-7,1.12,10.65,1.02),(m,a,b)=>m.position.x=-8.5+b*1.5)
   moving(wheel(4,1,10.65,.89),(m,a,b,c)=>m.rotation.z=c*H)
  }
  else{
   for(const z of [-7,5])b.cyl(teal,-12.5,2,z,.21,6,12).ball(brass,-12.5,5,z,.46)
   const rope=new Batch().box(brass,0,0,0,.11,.11,12).bake(root,-12.5,5,-1)
   const block=new Batch().box(brass,0,3.2,0,.15,6.4,.15)
    .box(ivory,0,0,0,1.46,1.66,1.46).bake(root,-12.5,0,5)
   moving(rope,(m,a)=>m.position.y=3.6+.7*a)
   moving(block,(m,a,b,c)=>m.position.y=b===2&&c===1?1:-2+a)
  }
 }
 if(h===5){
  const x=tiny?-8:-6,z=tiny?-7:0
  b.cyl(teal,x,-1.81,z,3.4,.5,32).rim(brass,x,-1.45,z,3.42,.18,.36,32)
  const float=new Batch().cyl(water,0,0,0,3.25,.15,32)
   .rim(light,0,.08,0,2.85,.09,.1,32).bake(root,x,0,z)
  moving(float,(m,a,b,c)=>m.position.y=(tiny?a===1:a===2&&c===2&&b===1)?-.22:-1.43)
 }
 if(h===6){
  if(tiny){
   moving(wheel(8,1.4,-3.34,1.46),(m,a)=>m.rotation.z=a*PI/3)
   moving(wheel(-8,1,-3.34,.89),(m,a,c)=>m.position.x=-9+c)
  }else{
   const axle=group(root,9,-.64,0)
   b.cyl(teal,9,-1.86,0,1,2.4,12).rim(brass,9,-.51,0,4.18,.18,.26,36)
   for(let i=0;i<4;i++){
    b.save(9,0,0,0,i*H).box(ivory,0,-.34,4.15,.7,.31,.62)
     .box(i===0?water:brass,0,-.15,4.15,.44,.12,.44).restore()
   }
   new Batch().box(brass,0,0,3,1.37,.46,12).cyl(water,0,0,9,1,.68,12)
    .box(teal,0,0,6,2.7,.44,5.92).box(water,0,.25,5.8,.16,.08,5.6)
    .cyl(brass,0,0,-2.6,1,.51,12).bake(axle)
   moving(axle,(m,a,b,c)=>{
    m.rotation.y=(a+1+2*Math.max(0,c-2))*H
    m.position.x=11-b
   })
   moving(wheel(-12,1.12,-3.34,1.2),(m,a,b,c)=>m.rotation.z=c*H)
  }
 }
 if(h===7){
  for(const d of [-1,1]){
   if(!tiny){
    // 兩翼各有半穹。肋條和輪軸一同轉，留空正面的步行區。
    const rear=d===1?12.5:-2.5
    lintel(9*d,rear,d===1?2:1)
    const dome=group(root,9*d,3.24,rear)
    const shell=new Batch().hoop(ivory,0,0,0,2.64,.19,0,0,32,PI)
    for(let n=-3;n<=3;n++){
     shell.save(0,0,0,0,n*.34)
      .hoop(n?brass:light,0,0,0,2.58,.071,0,0,20,PI).restore()
    }
    shell.rim(teal,0,0,0,2.71,.32,.26,40).rim(brass,0,.16,0,2.8,.09,.14,40)
     .cyl(brass,0,3.1,0,.31,1.14,8,.04).ball(water,0,3.81,0,.24).bake(dome)
    moving(dome,(m,a)=>m.rotation.y=d*a*H)
    moving(wheel(9*d,2.74,rear+.86*d,1.37),(m,a)=>m.rotation.z=d*a*.62)
   }else{
    const wing=group(root,d*4,0,d*3)
    wing.rotation.y=Math.atan2(4,3)
    const leaves=new Batch()
    for(let j=0;j<5;j++)leaves.box(j===2?water:ivory,0,.35+j*.65,0,4,.51,.25)
    moving(leaves.bake(wing),(m,a,c)=>m.position.y=a===(d<0?1:2)||c&(d<0?1:2)?-3.75:0)
   }
  }
 }
 if(b.p.length)b.bake(root)
 return s=>{for(const move of moves)move(s.lever,s.catch,s.mark)}
}
