import {wedgeRadii,isWedge} from './wedge-zone-rules.js'
// Physics units are metres. Surface coordinates are independent of the camera.
// Shrink walkable boundaries and expand obstacles by the traveller's body.
const radius=.42, H=Math.PI/2
export const pierRadius=id=>id==='o'?3.38:wedgeRadii[id]||3.04
export const widthOf=kind=>kind==='model'?2.1:kind==='wedge'?1.9:kind==='stair'?4.33:kind==='aqua'?3.63:3.14
export const steps=28
export function profile(a,b,kind){
 const roll=a.r*H,co=Math.cos(roll),si=Math.sin(roll)
 const dx=(b.x-a.x)*co+(b.y-a.y)*si,dz=b.z-a.z
 const distance=Math.hypot(dx,dz),turn=a.id==='turn'||b.id==='turn'
 const inset=id=>isWedge(id)?pierRadius(id)-.28:id==='o'?6.98:turn?2.41:2.64
 const start=inset(a.id),stop=inset(b.id)
 return {a,b,kind,co,si,dx:dx/distance,dz:dz/distance,distance,start,stop,
  length:distance-start-stop,width:widthOf(kind),yaw:Math.atan2(dx,dz),
  rise:(b.y-a.y)*co-(b.x-a.x)*si}
}

// Fixtures are registered by the tile builder in each tile's local coordinates.
// The support plane, sockets and fixtures change together at the end of a turn.
export function ground(poses,edges,nodes,state){
 const floors={}
 for(const [id,p] of Object.entries(poses)){
  const co=Math.cos(p.r*H),si=Math.sin(p.r*H)
  // The moon orbits about world Y before rolling; the other tiles yaw locally.
  const yaw=H*p.a*(id==='g'||id==='n'&&p.r===2?-1:1)
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const solids=nodes[id].userData.solids.filter(o=>!o.active||o.active(state)).map(({x,z,r})=>
    ({x:c*x+s*z,z:c*z-s*x,rr:(r+radius)**2}))
  const tiny=state.small&&(id==='room'||id==='pin')
  floors[id]={p,co,si,tiny,solids:tiny?[]:solids,lanes:[],rr:tiny?.64**2:(pierRadius(id)-radius-.02)**2}
 }
 for(const [i,j,kind] of edges){
  const lane=profile(poses[i],poses[j],kind)
  if(lane.length<=0)continue
  floors[i].lanes.push(lane);floors[j].lanes.push(lane)
 }
 return floors
}
function blocked(f,q){
 const x=(q.x-f.p.x)*f.co+(q.y-f.p.y)*f.si,z=q.z-f.p.z
 return f.solids.some(o=>(x-o.x)**2+(z-o.z)**2<o.rr)
}
const epsilon=.0001
export function locate(floors,id,q){
 const f=floors[id],{p,co,si}=f
 const x=(q.x-p.x)*co+(q.y-p.y)*si,z=q.z-p.z
 const lift=(q.y-p.y)*co-(q.x-p.x)*si
 // 圓座側邊不可比短橋寬，否則貼邊直推會卡在接縫。
 if(f.tiny&&Math.abs(z)>widthOf('model')/2-radius-.05)return
 if(blocked(f,q))return
 if(Math.abs(lift)<epsilon&&x*x+z*z<=f.rr)return [q,id]
 for(const l of f.lanes){
  const {a,b,dx,dz,distance,start,length,width,rise}=l
  const u=(q.x-a.x)*co+(q.y-a.y)*si,w=q.z-a.z
  const along=u*dx+w*dz,side=Math.abs(w*dx-u*dz)
  if(along<0||along>distance||side>width/2-radius-.05)continue
  // After crossing the hinge the ratchet prevents a return to the near leaf.
  if(l.kind==='oneway'&&id===b.id&&along<=distance/2)continue
  const stair=l.kind==='stair'
  const height=stair?rise*Math.max(0,Math.min(1,(along-start)/length)):0
  const gap=(q.y-a.y)*co-(q.x-a.x)*si-height
  // A substep is at most 0.097 m. Only the actual staircase can change level.
  if(Math.abs(gap)>(stair?.10:epsilon))continue
  if(blocked(floors[id===a.id?b.id:a.id],q))continue
  q.x+=si*gap;q.y-=co*gap
  // 短橋中央不是存檔點。雙腳走進另一端的站位才切換操作與復原位置。
  if(l.kind==='model'){
   const other=id===a.id?b:a
   const gap=id===a.id?distance-along:along
   return [q,gap*gap+side*side<=floors[other.id].rr?other.id:id,l]
  }
  return [q,along>distance*.5?b.id:a.id,l]
 }
}

// Align the feet to individual visible treads while keeping input on a ramp.
export function tread(f,q){
 const l=f.lanes.find(e=>e.kind==='stair')
 if(!l)return
 const along=((q.x-l.a.x)*l.co+(q.y-l.a.y)*l.si)*l.dx+(q.z-l.a.z)*l.dz
 const t=(along-l.start)/l.length*steps
 if(t>0&&t<steps)return l.rise/steps*(.5-t+Math.floor(t))-.027
}
