// Geometry-only regional vocabulary; ground continues to define support.
// The inscribed 12-sided stone top stays outside the legal disk radius by
// at least .17m at the largest r; no painted shape means a fake floor.
export function regionalStyle(id){
 return id.startsWith('truss')?'wedge':''
}
export function regionalPier(b,r,style){
 if(style==='wedge'){
  // Stone voussoirs atop a single hewn collar: no gold star disk.
  b.cyl(0x3b403f,0,-.48,0,r+.025,.96,12,r-.24)
   .cyl(0x666760,0,-.055,0,r-.008,.112,12)
   .cyl(0x353933,0,-1.01,0,r-.47,.17,12,r-.55)
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6
   b.save(0,0,0,0,a)
    .box(i%2?0x898071:0x555a50,0,.007,r*.83,.54,.014,r*.23)
    .box(0x332c2a,0,-.56,r-.20,.66,.42,.23)
    .box(0xb87851,0,-.52,r-.072,.51,.06,.075)
    .restore()
  }
  for(let k=-2;k<=2;k++){
   const x=k*r*.284,z=Math.sqrt(r*r-x*x)*.87
   b.box(0x373936,x,.011,0,.066,.018,z*2)
   if(Math.abs(k)===1)b.box(0xb68658,x+.103,.02,0,.033,.022,z*.8)
  }
 }
 return b
}
export function regionalSpan(b,w,d,style){
 if(style==='wedge'){
  b.box(0x64645a,0,-.187,d*.5,w,.374,d)
   .box(0x333737,0,-.54,d*.5,w*.78,.31,d)
  for(let z=.31;z<d-.17;z+=.76){
   b.box(0x383b35,0,.008,z,w*.99,.016,.038)
   for(const k of [-1,1])b.box(0xb57851,k*(w*.5-.12),-.09,z,.17,.19,.29)
  }
 }
 return b
}
