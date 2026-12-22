// Geometry containment at the optical centre, not a ray from the traveller to the camera.
import * as T from '../src/three.module.min.js'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const v=()=>new T.Vector3(),cache=new WeakMap(),local=v(),inv=new T.Matrix4()
const directions=[[1,.283,.517],[-.319,1,.239],[.193,-.391,1]].map(a=>v().fromArray(a).normalize())
const ray=new T.Ray(),a=v(),b=v(),c=v(),hit=v(),n=v(),u=v()
function chunks(g){
 if(cache.has(g))return cache.get(g)
 const p=g.attributes.position,index=g.index,count=index?index.count:p.count
 const id=i=>index?index.getX(i):i,arr=[]
 for(let i=0;i<count;i+=96){
  const end=Math.min(i+96,count),box=new T.Box3()
  for(let j=i;j<end;j++)box.expandByPoint(a.fromBufferAttribute(p,id(j)))
  arr.push({i,end,box})
 }
 const data={p,id,arr};cache.set(g,data);return data
}
export function contains(m,pt){
 const g=m.geometry
 if(!g.boundingBox)g.computeBoundingBox()
 local.copy(pt).applyMatrix4(inv.copy(m.matrixWorld).invert())
 if(!g.boundingBox.containsPoint(local))return false
 const {p,id,arr}=chunks(g)
 for(const dir of directions){
  ray.set(local,dir)
  let winding=0
  for(const {i,end,box} of arr){
   if(!ray.intersectsBox(box))continue
   for(let j=i;j+2<end;j+=3){
    a.fromBufferAttribute(p,id(j));b.fromBufferAttribute(p,id(j+1));c.fromBufferAttribute(p,id(j+2))
    if(!ray.intersectTriangle(a,b,c,false,hit)||hit.distanceToSquared(local)<1e-10)continue
    winding+=Math.sign(n.subVectors(b,a).cross(u.subVectors(c,a)).dot(dir))
   }
  }
  // Three independent signed exit counts, not odd/even across overlapping batched solids.
  if(winding<=0)return false
 }
 return true
}
export function eyeInside(root,pt){
 let result=null
 root.traverseVisible(m=>{
  if(!m.isMesh||!m.layers.mask||!m.geometry.attributes.tint||!contains(m,pt))return
  const cut=!!m.userData.cut
  if(!result||!cut)result={cut,mesh:m.name||m.parent?.name||'未命名結構',meshId:m.id}
 })
 return result
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const mesh=new T.Mesh(new T.BoxGeometry(2,3,4))
 mesh.position.set(1,2,3);mesh.rotateZ(.47);mesh.scale.set(1,.5,2);mesh.updateMatrixWorld()
 assert(contains(mesh,mesh.position));assert(!contains(mesh,v().set(8,2,3)))
 assert(!contains(mesh,v().set(.95,1.07,3))) // inside world AABB, outside rotated box
 const tri=new T.Mesh(new T.PlaneGeometry(10,10))
 assert(!contains(tri,v().set(0,0,1))) // sightline across plane is not containment
 console.log('鏡頭包含判定：內／外、旋轉縮放、僅視線隔牆通過')
}

