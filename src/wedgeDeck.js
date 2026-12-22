import {PI,TAU,slate,ink,teal,brass,gold,old,light} from './world.js'

// The graduations are inset around the walking pad. Four paired chevrons
// echo the plumb at the sill. The light centre line belongs to the road.
export function engrave(b,r){
 const outer=r-.23
 b.cyl(teal,0,.018,0,outer,.047,64)
  .rim(ink,0,.046,0,outer-.08,.24,.038,64)
  .rim(gold,0,.066,0,outer-.06,.04,.023,64)
  .rim(brass,0,.065,0,outer-.33,.062,.024,64)
 for(let j=0;j<64;j++){
  const a=TAU*j/64
  b.save(0,0,0,0,a)
   .box(j%4?old:light,0,.076,outer-.205,j%4?.026:.059,.018,j%4?.092:.18)
  if(!(j%4)&&r>2.25){
   for(const d of [-1,1])b.box(j%16?brass:gold,d*.078,.062,outer-.53,.043,.031,.27,-d*.58)
  }
  if(!(j%8)&&r>2.4){
   b.box(ink,0,.049,(outer+.77)/2,.13,.016,outer-1.51)
    .box(brass,0,.062,(outer+.77)/2,.026,.014,outer-1.51)
  }
  b.restore()
 }
 if(r>3.6){
  for(let i=0;i<3;i++){
   const radius=1.69+(r-2.62)*i*.5
   b.rim(brass,0,.053,0,radius,.038,.022,48)
   for(let j=0;j<4;j++){
    const a=(j+.5)*PI/2
    b.save(radius*Math.sin(a),0,radius*Math.cos(a),0,a)
     .box(ink,0,.066,0,.41,.033,.41,PI/4)
     .box(gold,0,.086,0,.29,.015,.29,PI/4)
     .box(teal,0,.098,0,.19,.021,.19,PI/4).restore()
   }
  }
 }
 for(let i=0;i<8;i++){
  b.save(0,0,0,0,i*PI/4)
   .box(brass,0,.132,.56,.034,.017,.59)
   .box(gold,0,.141,.49,.126,.015,.126,PI/4)
   .restore()
 }
}

// Keep all the additional stringers inside the same per-span mesh.
export function wedgeRail(b,length,width,rise,steps){
 const count=steps||Math.ceil(length/1.25)
 const run=length/count,h=rise/count
 for(const side of [-1,1]){
  const edge=side*(width/2-.12)
  for(let j=0;j<count;j++){
   const z=(j+.5)*run,y=(j+.5)*h
   b.box(slate,edge,y-.32,z,.26,.62,run+.006)
    .box(brass,edge,y-.071,z,.28,.088,run-.012)
    .box(teal,edge-side*.27,y-.018,z,.23,.085,run-.018)
    .box(gold,edge-side*.27,y+.033,z,.097,.022,.097,PI/4)
   if(!(j%4))b.box(old,edge,y-.55,z,.53,.73,.22)
   if(steps&&side===1){
    b.box(ink,0,y-.058,z,width-.57,.074,run-.016)
     .box(brass,0,y-.014,z,.164,.026,run)
     .box(light,0,y-.001,z,.091,.022,run+.005)
   }
  }
 }
}
