// Build permanent openings in rotating frames, in the local coordinates of
// the mechanism. Clip triangles at build time; never cut the floor or hero.
// Keep the part outside the box at each plane and pass the rest to the next.
export function doorway(batch,min,max){
 const {p,n,c,i}=batch,out=[],lod=[]
 function split(a,b,axis,bound){
  const t=(bound-p[a*3+axis])/(p[b*3+axis]-p[a*3+axis])
  const v=p.length/3
  for(const attr of [p,n,c]){
   const size=attr===c?4:3
   for(let j=0;j<size;j++){
    const x=attr[a*size+j]
    attr.push(x+(attr[b*size+j]-x)*t)
   }
  }
  return v
 }
 function emit(poly){
  for(let j=2;j<poly.length;j++)out.push(poly[0],poly[j-1],poly[j])
 }
 const planes=min.flatMap((x,k)=>[[k,x,1],[k,max[k],-1]])
 let mark=0
 for(let j=0;j<i.length;j+=3){
  while(batch.fine[mark]===j){lod.push(out.length);mark++}
  let poly=[i[j],i[j+1],i[j+2]]
  if(planes.some(([k,h,d])=>poly.every(a=>(p[a*3+k]-h)*d<=0))){emit(poly);continue}
  for(const [k,h,d] of planes){
   if(!poly.length)break
   let inside=[],outside=[],a=poly.at(-1)
   for(const b of poly){
    const u=(p[a*3+k]-h)*d,v=(p[b*3+k]-h)*d
    if(u*v<0){
     const m=split(a,b,k,h)
     inside.push(m);outside.push(m)
    }
    if(v>=0)inside.push(b)
    if(v<=0)outside.push(b)
    a=b
   }
   emit(outside);poly=inside
  }
 }
 if(batch.fine[mark]===i.length)lod.push(out.length)
 batch.i=out;batch.fine=[]
 for(let j=0;j<lod.length;j+=2)if(lod[j+1]>lod[j])batch.fine.push(lod[j],lod[j+1])
 return batch
}

// The arch, the glass and the frame sit in different render layers, but
// need the same opening. Coordinates below are local to the rotating drum.
export function drumPortals(batch,z=0){
 for(const dock of [0,12]){
  doorway(batch,[0,5.42,dock-z-1.85],[17,10.58,dock-z+1.85])
  // Flare the skylight mouth around the round landing, not just its centre.
  if(!dock)doorway(batch,[9,5.42,-z-3.1],[16,10.58,-z+3.1])
 }
 return batch
}
