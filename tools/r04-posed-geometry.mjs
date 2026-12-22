// Read-only CAD check against the posed animation model, not a body-radius
// drawing. Closed-volume samples use three skew independent ray directions.
import {makeMeshRay} from './r04-mesh-ray.mjs'
export function makePosedGeometry(T,v,g){
 const cast=makeMeshRay(T)
 const rays=[v(1,.019,.031).normalize(),v(.013,1,.037).normalize(),v(.023,.017,1).normalize()]
 const q=x=>+x.toFixed(6),P=v=>v.toArray().map(q)
 const below=x=>[x,...x.children.flatMap(below)]
const getmeshes=root=>below(root).filter(o=>o.isMesh&&o.visible&&o.geometry?.index)
function triangles(m,range=null){
 const ids=m.geometry.index.array,geo=m.geometry.attributes.position,verts=[]
 m.updateWorldMatrix(true,false)
 const from=new Map(),vtx=j=>{if(!from.has(j))from.set(j,v().fromBufferAttribute(geo,j).applyMatrix4(m.matrixWorld));return from.get(j)}
 for(let i=0;i<ids.length;i+=3){
  const vs=[vtx(ids[i]),vtx(ids[i+1]),vtx(ids[i+2])],bound=new T.Box3().setFromPoints(vs)
  if(!range||bound.intersectsBox(range))verts.push({vs,bound,i:i/3,m})
 }
 return verts
}
const bands=()=>{const a=g.pilot.root.children[0];return [a.children[0],a.children[1]]}
const meshSpace=(obj)=>{
 if(!obj.geometry.boundingBox)obj.geometry.computeBoundingBox()
 return obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld)
}
function edgeHit(a,b,other){
 const d=b.clone().sub(a),len=d.length()
 if(len<1e-8)return null
 const point=new T.Ray(a,d.multiplyScalar(1/len)).intersectTriangle(...other,false,v())
 return point&&point.distanceTo(a)<len-1e-6&&point.distanceTo(a)>1e-6?point:null
}
function trianglesHit(one,two){
 for(let j=0;j<3;j++){
  const a=edgeHit(one[j],one[(j+1)%3],two);if(a)return a
  const b=edgeHit(two[j],two[(j+1)%3],one);if(b)return b
 }
 return null
}
function meshProof(target){
 g.pilot.root.updateWorldMatrix(true,true);target.updateWorldMatrix(true,true)
 const enclosure=meshSpace(target),meshes=bands().flatMap((x,i)=>getmeshes(x).map(m=>({m,name:['coat','head'][i]})))
 const frame=g.frame().invert()
 const body=meshes.flatMap(({m,name})=>triangles(m).map(x=>({...x,name})))
 const bodyBounds=new T.Box3()
 for(const b of body)bodyBounds.union(b.bound)
 const join=triangles(target,bodyBounds.clone().expandByScalar(.07)),data={testedBodyTriangles:body.length,
  nearbyWorldTriangles:join.length,intersections:{coat:0,head:0},closedMeshVertices:{coat:0,head:0},nearVertexMinM:null,points:[],contained:[]}
 const stamp=new Set()
 for(const hero of body){
  for(const a of hero.vs){
   const label=hero.name+P(a).join(',')
   if(stamp.has(label))continue
   stamp.add(label)
   const local=a.clone().sub(g.foot).applyQuaternion(frame)
   if(local.y<.45)continue
   if(enclosure.containsPoint(a)){
    const limit=enclosure.getSize(v()).length()+.18
    const odd=rays.map(dir=>{
     let n=0,last=-Infinity
     for(const z of cast(target,a,dir,limit,T.DoubleSide))if(z.distance-last>.00012){n++;last=z.distance}
     return n
    })
    if(odd.every(n=>n%2)){
     data.closedMeshVertices[hero.name]++
     if(data.contained.length<10)data.contained.push({part:hero.name,point:P(a),relativeHeight:q(local.y),odd})
    }
   }
   for(const ot of join){
    if(!ot.bound.clone().expandByScalar(.071).containsPoint(a))continue
    const d=new T.Triangle(...ot.vs).closestPointToPoint(a,v()).distanceTo(a)
    if(data.nearVertexMinM==null||d<data.nearVertexMinM)data.nearVertexMinM=d
   }
  }
  for(const ot of join){
   if(!hero.bound.intersectsBox(ot.bound))continue
   const p=trianglesHit(hero.vs,ot.vs)
   if(!p)continue
   const h=p.clone().sub(g.foot).applyQuaternion(frame).y
   if(h<.45)continue
   data.intersections[hero.name]++
   if(data.points.length<12)data.points.push({part:hero.name,point:P(p),relativeHeight:q(h),worldTriangle:ot.i,bodyTriangle:hero.i})
  }
 }
 if(data.nearVertexMinM!=null)data.nearVertexMinM=q(data.nearVertexMinM)
 return data
}
 return {meshProof,bands}
}
