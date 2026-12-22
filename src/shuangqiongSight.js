import {T,cam,v} from './world.js'

// 看向來路時，淡出走廊可能偏向天窗。只查鏡頭到頭肩之間的實體，
// 保留腳下石臺和通路，不動遠端建築。
const body=[[0,.42],[0,.88],[-.34,1.09],[.34,1.09],[0,1.23],[-.21,1.57],[.21,1.57],[0,1.74]]
const axis=new T.Ray(),ray=new T.Raycaster(),target=v(),box=new T.Box3(),nearby=[],hits=[]
ray.layers.enableAll()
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
  for(const m of nearby){
   if(!m.visible)continue
   hits.length=0
   if(ray.layers.test(m.layers))m.raycast(ray,hits)
   if(!hits.length)continue
   // 整座桌上模型一起退出視線，避免懸空的窗榫或橋臂。
   let part=m
   for(let p=m.parent;p&&p!==root;p=p.parent)if(p===model)part=model
   if(!part.visible)continue
   hidden.push(part)
   part.visible=false
  }
 }
}
