import {T,cam,v} from './world.js'

// 看向來路時，淡出走廊可能偏向天窗。只查鏡頭到頭肩之間的實體，
// 保留腳下石臺和通路，不動遠端建築。
const body=[[0,.42],[0,.88],[-.34,1.09],[.34,1.09],[0,1.23],[-.21,1.57],[.21,1.57],[0,1.74]]
const axis=new T.Ray(),ray=new T.Raycaster(),target=v(),box=new T.Box3(),nearby=[],hits=[]
ray.layers.enableAll()
const buckets=new WeakMap(),local=new T.Ray(),inverse=new T.Matrix4()
const a=v(),b=v(),c=v(),hit=v()
// Batch 的同一個構件佔連續的三角形。以局部座標記錄兩層包圍盒，
// 屋子轉動、翻面或沿軌道移動都不需要重建，換細節層時跟著幾何換表。
function partitions(geo){
 if(buckets.has(geo))return buckets.get(geo)
 const groups=[],idx=geo.index.array,pos=geo.attributes.position
 let group
 for(let i=0;i<idx.length;i+=72){
  if(i%1152===0){
   group={bounds:new T.Box3(),parts:[]}
   groups.push(group)
  }
  const bounds=new T.Box3(),end=Math.min(idx.length,i+72)
  for(let j=i;j<end;j++)bounds.expandByPoint(a.fromBufferAttribute(pos,idx[j]))
  group.bounds.union(bounds)
  group.parts.push({bounds,i,end})
 }
 buckets.set(geo,groups)
 return groups
}
function blocks(m){
 const geo=m.geometry
 if(!geo.index||m.material.side!==T.FrontSide){
  hits.length=0
  m.raycast(ray,hits)
  return !!hits.length
 }
 inverse.copy(m.matrixWorld).invert()
 local.origin.copy(ray.ray.origin).applyMatrix4(inverse)
 local.direction.copy(target).applyMatrix4(inverse).sub(local.origin)
 const length=local.direction.lengthSq()
 local.direction.normalize()
 const idx=geo.index.array,pos=geo.attributes.position
 for(const group of partitions(geo)){
  if(!local.intersectsBox(group.bounds))continue
  for(const part of group.parts){
   if(!local.intersectsBox(part.bounds))continue
   for(let j=part.i;j<part.end;j+=3){
    a.fromBufferAttribute(pos,idx[j])
    b.fromBufferAttribute(pos,idx[j+1])
    c.fromBufferAttribute(pos,idx[j+2])
    if(local.intersectTriangle(a,b,c,true,hit)&&local.origin.distanceToSquared(hit)<=length)return true
   }
  }
 }
 return false
}

export function clearRoom(root,foot,model,hidden){
 const eye=cam.position
 axis.origin.copy(eye)
 axis.direction.copy(foot).addScaledVector(cam.up,1.08).sub(eye)
 const length=axis.direction.lengthSq()
 axis.direction.normalize()
 nearby.length=0
 root.traverseVisible(m=>{
  if(!m.isMesh||!m.userData.cut||m.userData.lane||!m.layers.mask)return
  const geo=m.geometry
  if(!geo.boundingBox)geo.computeBoundingBox()
  box.copy(geo.boundingBox).applyMatrix4(m.matrixWorld).expandByScalar(1)
  if(box.containsPoint(eye)||axis.intersectBox(box,target)&&eye.distanceToSquared(target)<=length)nearby.push(m)
 })
 for(const [x,y] of body){
  target.set(x,0,0).applyQuaternion(cam.quaternion).add(foot).addScaledVector(cam.up,y)
  ray.ray.origin.copy(eye)
  ray.ray.direction.copy(target).sub(eye)
  ray.far=ray.ray.direction.length()-.025
  ray.ray.direction.normalize()
  target.addScaledVector(ray.ray.direction,-.025)
  for(const m of nearby){
   if(!m.visible||!blocks(m))continue
   // 整座桌上模型一起退出視線，避免懸空的窗榫或橋臂。
   let part=m
   for(let p=m.parent;p&&p!==root;p=p.parent)if(p===model)part=model
   if(!part.visible)continue
   hidden.push(part)
   part.visible=false
  }
 }
}
