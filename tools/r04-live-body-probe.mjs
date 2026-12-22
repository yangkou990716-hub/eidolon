// Native, world-only safety probe for other regional route drivers. Keep this
// separate from camera framing or the game support and movement definitions.
import {makeMeshRay} from './r04-mesh-ray.mjs'
export function liveBodyProbe(T,v,g,scene,{eligible,spacing=.24,includeAnimation=()=>false}){
 const ray=makeMeshRay(T),worldBox=new T.Box3(),bodyBox=new T.Box3()
 const Y=v(0,1,0),dirs=[v(1,.019,.031).normalize(),v(.013,1,.037).normalize(),v(.023,.017,1).normalize()]
 const report={spacing,probeWidth:.4,heights:[.52,.88,1.24,1.62],stableSamples:0,animationSamples:0,obstructions:[],surfaceSamples:[]}
 let previous=null,previousFrame=null
 function comesFrom(object,target){for(let n=object;n;n=n.parent)if(n===target)return true;return false}
 function id(o){return {name:o.name||null,triangles:o.geometry.index.count/3,bounds:[worldBox.min.toArray(),worldBox.max.toArray()]}}
 return {report,take(t,force=false){
  const animated=!!g.anim
  if(!eligible(g)||animated&&!includeAnimation(g))return
  const rot=g.frame(),motion=previousFrame?previousFrame.angleTo(rot):Infinity
  if(!force&&previous&&previous.distanceTo(g.foot)<spacing&&(!animated||motion<.10))return
  previous=g.foot.clone();previousFrame=rot.clone()
  if(animated)report.animationSamples++;else report.stableSamples++
  scene.updateMatrixWorld()
  const up=Y.clone().applyQuaternion(rot),right=v(1,0,0).applyQuaternion(rot),ahead=v(0,0,1).applyQuaternion(rot)
  const foot=g.foot.clone(),heights=report.heights
  bodyBox.setFromPoints(heights.map(h=>foot.clone().addScaledVector(up,h))).expandByScalar(.401)
  scene.traverseVisible(o=>{
   if(!o.isMesh||!o.layers.mask||!o.geometry?.attributes.tint||!o.geometry.index||
      comesFrom(o,g.pilot.root)||comesFrom(o,g.city.echoVigil?.parts.person))return
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   worldBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
   if(!worldBox.intersectsBox(bodyBox))return
   const range=worldBox.getSize(v()).length()+.2,from=[],surface=[]
   for(let h of heights){
    const c=foot.clone().addScaledVector(up,h)
    for(let side of [0,.31,-.31]){
     const p=c.clone().addScaledVector(right,side)
     if(!worldBox.containsPoint(p))continue
     const count=dirs.map(dir=>{
      let hits=ray(o,p,dir,range,T.DoubleSide),n=0,last=-Infinity
      for(let hit of hits)if(hit.distance-last>.00012){n++;last=hit.distance}
      return n
     })
     if(count.every(n=>n%2))from.push({h,side,odd:count})
    }
    for(let axis of [right,ahead,right.clone().add(ahead).normalize(),right.clone().sub(ahead).normalize()]){
     const hit=ray(o,c.clone().addScaledVector(axis,-.4),axis,.8,T.DoubleSide,{first:true})[0]
     if(hit)surface.push({h,x:hit.point.toArray()})
    }
   }
   if(from.length)report.obstructions.push({t,animation:g.anim?.kind??null,station:g.at,foot:foot.toArray(),object:id(o),from})
   if(surface.length)report.surfaceSamples.push({t,station:g.at,foot:foot.toArray(),object:id(o),surface})
  })
 }}
}
