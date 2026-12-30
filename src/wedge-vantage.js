// A curved inspection support between the LOWER and JAW docks, reusing
// their old valley. Design-local coordinates map rigidly to world X/Z.
const old=[162,-119],dest=[145,-137],start=[217,-146],end=[197,-132]
const norm=(x,z)=>{const r=Math.hypot(x,z);return [x/r,z/r]}
const a=norm(dest[0]-old[0],dest[1]-old[1]),b=norm(end[0]-start[0],end[1]-start[1])
const c=a[0]*b[0]+a[1]*b[1],s=a[0]*b[1]-a[1]*b[0]
export const fin={x:151.9,y:26.705,z:-130.89,w:2.80,h:4.99,d:2.52}
export const worldVantageAngle=Math.atan2(s,c)
export function viewXZ(x,z){
 const dx=x-old[0],dz=z-old[1]
 return [start[0]+c*dx-s*dz,start[1]+s*dx+c*dz]
}
const clamp=x=>Math.max(0,Math.min(2,x))
const local=(q=1)=>{
 const f=clamp(q)-1,t=f*.96
 // The inspection-only wing climbs higher over the old deck. Its larger
 // real lapse and end stop mark a view, not a second foot connection.
 return [153+3.8*Math.cos(t),22+1.6*Math.abs(Math.sin(t))+.67*Math.max(0,f)**2,-129+3.8*Math.sin(t)]
}
export function viewPose(q){
 const [x,y,z]=local(q),[X,Z]=viewXZ(x,z)
 return [X,y,Z]
}
export const viewReceiver=[end[0],25.50,end[1]]
function hitBox(A,B,d){
 let enter=0,exit=1
 const lo=[d.x-d.w*.5,d.y-d.h*.5,d.z-d.d*.5],hi=[d.x+d.w*.5,d.y+d.h*.5,d.z+d.d*.5]
 for(let axis=0;axis<3;axis++){
  const u=B[axis]-A[axis]
  if(Math.abs(u)<1e-10){if(A[axis]<lo[axis]||A[axis]>hi[axis])return null;continue}
  const p=(lo[axis]-A[axis])/u,q=(hi[axis]-A[axis])/u
  enter=Math.max(enter,Math.min(p,q));exit=Math.min(exit,Math.max(p,q))
  if(enter>exit)return null
 }
 return enter
}
export function viewRead(q=1){
 const [x,y,z]=local(q),[X,Y,Z]=[x,y+1.68,z]
 const hit=hitBox([X,Y,Z],[dest[0],25.50,dest[1]],fin)
 const [dx,dz]=norm(X-dest[0],Z-dest[1]),walkGap=Math.hypot(X-dest[0],Z-dest[1])
 const mouthDot=dx*.901+dz*.433
 const [eyeX,eyeZ]=viewXZ(X,Z)
 return {q,eye:[eyeX,Y,eyeZ],eyeHitsStone:hit,dockable:mouthDot>.997&&walkGap<12.3&&Math.abs(y-22)<1.40,
  walkGap,mouthDot,height:y}
}

export function viewRims(q){
 const [x,,z]=viewPose(q)
 return [['lower',start],['jaw',end]].map(([which,[u,w]])=>{
  const [dx,dz]=norm(u-x,w-z)
  return {which,x:dx*1.36,z:dz*1.36,yaw:Math.atan2(dx,dz),
   tangent:[dz,-dx],open:which==='lower'?q===1:q===0&&viewRead(q).dockable}
 })
}
