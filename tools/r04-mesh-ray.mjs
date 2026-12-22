// Pure QA triangle acceleration. World/material semantics remain Three's.
// No production hook and no code edits to the renderer or to the traversable world.
export function makeMeshRay(T){
 const cache=new WeakMap(),wall=new T.Ray(),scratch=new T.Vector3()
 function build(g){
  const index=g.index.array,pos=g.attributes.position
  const n=Math.floor(index.length/3),meta=new Float64Array(n*6)
  const min=new T.Vector3(),max=new T.Vector3()
  for(let i=0;i<n;i++){
   const a=index[i*3],b=index[i*3+1],c=index[i*3+2]
   for(let j=0;j<3;j++){
    const p=j===0?pos.getX(a):j===1?pos.getY(a):pos.getZ(a),q=j===0?pos.getX(b):j===1?pos.getY(b):pos.getZ(b),r=j===0?pos.getX(c):j===1?pos.getY(c):pos.getZ(c)
    meta[i*6+j]=Math.min(p,q,r);meta[i*6+3+j]=Math.max(p,q,r)
   }
  }
  function split(ids){
   min.set(Infinity,Infinity,Infinity);max.set(-Infinity,-Infinity,-Infinity)
   for(let i of ids){
    let j=i*6
    min.set(Math.min(min.x,meta[j]),Math.min(min.y,meta[j+1]),Math.min(min.z,meta[j+2]))
    max.set(Math.max(max.x,meta[j+3]),Math.max(max.y,meta[j+4]),Math.max(max.z,meta[j+5]))
   }
   const box=new T.Box3(min.clone(),max.clone())
   if(ids.length<=18)return {box,ids}
   const d=max.clone().sub(min),axis=d.x>=d.y&&d.x>=d.z?0:d.y>=d.z?1:2
   ids.sort((a,b)=>meta[a*6+axis]+meta[a*6+axis+3]-meta[b*6+axis]-meta[b*6+axis+3])
   const mid=ids.length>>1
   return {box,a:split(ids.slice(0,mid)),b:split(ids.slice(mid))}
  }
  return {index,pos,root:split(Array.from({length:n},(_,i)=>i))}
 }
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),E=new T.Vector3(),point=new T.Vector3(),inv=new T.Matrix4()
 return function meshRay(m,origin,dir,cap,side,{first=false}={}){
  const geom=m.geometry
  if(!cache.has(geom))cache.set(geom,build(geom))
  const {index,pos,root}=cache.get(geom)
  inv.copy(m.matrixWorld).invert()
  wall.origin.copy(origin).applyMatrix4(inv)
  E.copy(origin).addScaledVector(dir,cap).applyMatrix4(inv).sub(wall.origin)
  const limit=E.length()
  if(!(limit>0))return []
  wall.direction.copy(E).multiplyScalar(1/limit)
  const hit=[]
  let tlim=limit
  if(side===null)side=Array.isArray(m.material)?m.material[0].side:m.material?.side
  const stack=[root]
  while(stack.length){
   const n=stack.pop()
   if(!n.box.containsPoint(wall.origin)){
    const edge=wall.intersectBox(n.box,scratch)
    if(!edge||edge.distanceToSquared(wall.origin)>tlim*tlim+1e-10)continue
   }
   if(!n.ids){stack.push(n.a,n.b);continue}
   for(let i of n.ids){
    A.fromBufferAttribute(pos,index[i*3]);B.fromBufferAttribute(pos,index[i*3+1]);C.fromBufferAttribute(pos,index[i*3+2])
    const answer=side===T.BackSide?wall.intersectTriangle(C,B,A,true,point):wall.intersectTriangle(A,B,C,side!==T.DoubleSide,point)
    if(!answer)continue
    const d=answer.distanceTo(wall.origin)
    if(d<1e-8||d>tlim+1e-9)continue
    const wp=answer.clone().applyMatrix4(m.matrixWorld),distance=origin.distanceTo(wp)
    if(distance<.0001||distance>cap+.000001)continue
    if(first){tlim=d;hit.length=0}
    hit.push({distance,point:wp,triangle:i})
   }
  }
  return hit.sort((a,b)=>a.distance-b.distance)
 }
}
