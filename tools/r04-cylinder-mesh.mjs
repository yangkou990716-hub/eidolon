// World-space triangle/cylinder overlap, not camera or projected rectangles.
// Clip each triangle to the player's torso/head height slab, then compute the
// exact distance from the cylinder axis to that convex polygon's projection.
const EPS=1e-8, bin=1.5
const key=(x,y,z)=>x+','+y+','+z
const overlap=(a,b)=>a[0]<=b[3]&&a[1]<=b[4]&&a[2]<=b[5]&&a[3]>=b[0]&&a[4]>=b[1]&&a[5]>=b[2]
const buf=(lo,hi)=>[Math.floor(lo/bin),Math.floor(hi/bin)]
const minmax=pts=>[Math.min(pts[0],pts[3],pts[6]),Math.min(pts[1],pts[4],pts[7]),Math.min(pts[2],pts[5],pts[8]),Math.max(pts[0],pts[3],pts[6]),Math.max(pts[1],pts[4],pts[7]),Math.max(pts[2],pts[5],pts[8])]
const clip=(p,h,sign)=>{
 const q=[]
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],da=sign*(a[1]-h),db=sign*(b[1]-h)
  if(da>=-EPS)q.push(a)
  if((da< -EPS)!==(db< -EPS)){
   const t=(h-a[1])/(b[1]-a[1])
   q.push([a[0]+t*(b[0]-a[0]),h,a[2]+t*(b[2]-a[2])])
  }
 }
 return q
}
export function cylinderTriangle(xyz,source,co,si,low=.32,high=1.80){
 const [x,y,z]=source
 let pts=[]
 for(let i=0;i<9;i+=3){
  const dx=xyz[i]-x,dy=xyz[i+1]-y,dz=xyz[i+2]-z
  pts.push([co*dx+si*dy,-si*dx+co*dy,dz])
 }
 const lowY=Math.min(...pts.map(a=>a[1])),highY=Math.max(...pts.map(a=>a[1]))
 if(highY<low-EPS||lowY>high+EPS)return null
 if(lowY<low)pts=clip(pts,low,1)
 if(highY>high&&pts.length)pts=clip(pts,high,-1)
 if(!pts.length)return null
 let least=Infinity,q=null,s1=false,s2=false,area=0
 for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length],s=a[0]*b[2]-a[2]*b[0],dx=b[0]-a[0],dz=b[2]-a[2],len=dx*dx+dz*dz
  area+=s;s1||=s>EPS;s2||=s< -EPS
  const t=len>EPS?Math.max(0,Math.min(1,-(a[0]*dx+a[2]*dz)/len)):0
  const u=a[0]+t*dx,w=a[2]+t*dz,d=u*u+w*w
  if(d<least){least=d;q=[u,a[1]+t*(b[1]-a[1]),w]}
 }
 if(!(s1&&s2)&&Math.abs(area)>EPS){
  // The local axis is within the projected polygon; intersect the plane to
  // report a concrete point on the triangle (not merely its bounding box).
  const [a,b,c]=pts,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
  if(Math.abs(ny)>EPS)q=[0,(nx*a[0]+ny*a[1]+nz*a[2])/ny,0]
  least=0
 }
 return {distance:Math.sqrt(least),point:[x+co*q[0]-si*q[1],y+si*q[0]+co*q[1],z+q[2]],height:q[1]}
}
export function extent(p,co,si,r,low=.32,high=1.80){
 const [x,y,z]=p,a=x-si*low,b=x-si*high,c=y+co*low,d=y+co*high
 const dx=Math.abs(co)*r,dy=Math.abs(si)*r
 return [Math.min(a,b)-dx,Math.min(c,d)-dy,z-r,Math.max(a,b)+dx,Math.max(c,d)+dy,z+r]
}
export function indexTriangles(T,root,box,{exclude=()=>false,metadata=()=>({})}={}){
 const grid=new Map(),wide=[],items=[],meshes=[],margin=.001
 const B=new T.Box3(),point=new T.Vector3()
 root.updateWorldMatrix(true,true)
 const meshBounds=o=>{
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  B.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
  return [B.min.x,B.min.y,B.min.z,B.max.x,B.max.y,B.max.z]
 }
 root.traverseVisible(o=>{
  if(!o.isMesh||!o.layers.mask||!o.geometry?.attributes.tint||!o.geometry.index||exclude(o))return
  const wideBounds=meshBounds(o)
  if(!overlap(wideBounds,box))return
  const pos=o.geometry.attributes.position,ids=o.geometry.index.array,ref=meshes.length
  const row={name:o.name||null,objectId:o.id,triangles:ids.length/3,aabb:wideBounds,...metadata(o)}
  meshes.push(row)
  const world=new Float64Array(pos.count*3)
  for(let i=0;i<pos.count;i++){
   point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld)
   world[i*3]=point.x;world[i*3+1]=point.y;world[i*3+2]=point.z
  }
  for(let j=0;j<ids.length;j+=3){
   const a=3*ids[j],b=3*ids[j+1],c=3*ids[j+2],
    xyz=[world[a],world[a+1],world[a+2],world[b],world[b+1],world[b+2],world[c],world[c+1],world[c+2]],bound=minmax(xyz)
   if(!overlap(bound,box))continue
   const id=items.length
   items.push({xyz,bound,mesh:ref,triangle:j/3})
   const [x,X]=buf(Math.max(box[0],bound[0])-margin,Math.min(box[3],bound[3])+margin),
         [y,Y]=buf(Math.max(box[1],bound[1])-margin,Math.min(box[4],bound[4])+margin),
         [z,Z]=buf(Math.max(box[2],bound[2])-margin,Math.min(box[5],bound[5])+margin)
   if((X-x+1)*(Y-y+1)*(Z-z+1)>96){wide.push(id);continue}
   for(let i=x;i<=X;i++)for(let k=y;k<=Y;k++)for(let l=z;l<=Z;l++){
    const h=key(i,k,l)
    if(!grid.has(h))grid.set(h,[])
    grid.get(h).push(id)
   }
  }
 })
 const tags=new Uint32Array(items.length);let epoch=0,checks=0
 return {meshes:meshes.length,triangles:items.length,get checks(){return checks}, query(foot,co,si,r=.42,lo=.32,hi=1.8,all=false){
  epoch++
  const q=extent(foot,co,si,r,lo,hi),byMesh=new Map()
  const [x,X]=buf(q[0],q[3]),[y,Y]=buf(q[1],q[4]),[z,Z]=buf(q[2],q[5])
  const examine=id=>{
   if(tags[id]===epoch)return
   tags[id]=epoch
   const a=items[id]
   if(!overlap(a.bound,q))return
   checks++
   const hit=cylinderTriangle(a.xyz,foot,co,si,lo,hi)
   if(!hit||hit.distance>r+EPS)return
   const old=byMesh.get(a.mesh)
   if(!old||old.distance>hit.distance)byMesh.set(a.mesh,{...hit,mesh:meshes[a.mesh],triangle:a.triangle})
  }
  for(let i=x;i<=X;i++)for(let k=y;k<=Y;k++)for(let l=z;l<=Z;l++){
   const a=grid.get(key(i,k,l))
   if(a)for(let id of a)examine(id)
  }
  for(let id of wide)examine(id)
  const hits=[...byMesh.values()].sort((a,b)=>a.distance-b.distance)
  return all?hits:hits[0]??null
 }}
}
