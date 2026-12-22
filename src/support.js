import {trussRadii} from './truss-zone-rules.js'
// Physics units are metres. Surface coordinates are independent of the camera.
// Shrink walkable boundaries and expand obstacles by the traveller's body.
const radius=.42, H=Math.PI/2
export const pierRadius=id=>id==='o'?3.38:(trussRadii[id]??3.04)
export const widthOf=kind=>kind==='stair'?4.33:kind==='aqua'?3.63:3.14
export const steps=28
export function profile(a,b,kind){
 const roll=a.r*H,co=Math.cos(roll),si=Math.sin(roll)
 const dx=(b.x-a.x)*co+(b.y-a.y)*si,dz=b.z-a.z
 const distance=Math.hypot(dx,dz),turn=a.id==='turn'||b.id==='turn'
 const inset=id=>id==='o'?6.98:turn?2.41:trussRadii[id]?trussRadii[id]-.40:2.64
 const start=inset(a.id),stop=inset(b.id),rise=(b.y-a.y)*co-(b.x-a.x)*si
 const count=kind==='stair'&&a.id.startsWith('echo')?Math.ceil(Math.abs(rise)/.206):steps
 return {a,b,kind,co,si,dx:dx/distance,dz:dz/distance,distance,start,stop,
  length:distance-start-stop,width:widthOf(kind),yaw:Math.atan2(dx,dz),
  rise,count}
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
  floors[id]={p,co,si,solids,lanes:[],rr:(pierRadius(id)-radius-.02)**2}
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
 if(blocked(f,q))return
 if(Math.abs(lift)<epsilon&&x*x+z*z<=f.rr)return [q,id]
 for(const l of f.lanes){
  const {a,b,dx,dz,distance,start,length,width,rise}=l
  const u=(q.x-a.x)*co+(q.y-a.y)*si,w=q.z-a.z
  const along=u*dx+w*dz,side=Math.abs(w*dx-u*dz)
  if(along<0||along>distance||side>width/2-radius-.05)continue
  const stair=l.kind==='stair'
  const height=stair?rise*Math.max(0,Math.min(1,(along-start)/length)):0
  const gap=(q.y-a.y)*co-(q.x-a.x)*si-height
  // A substep is at most 0.097 m. Only the actual staircase can change level.
  if(Math.abs(gap)>(stair?.10:epsilon))continue
  if(blocked(floors[id===a.id?b.id:a.id],q))continue
  q.x+=si*gap;q.y-=co*gap
  return [q,along>distance*.5?b.id:a.id]
 }
}

// A same-floor console approach must use the same expanded obstacle
// footprints as walking. A dotted graph route only promises station reach,
// not a straight line through this cargo. Report real walking waypoints.
export function localPierApproach(floors,id,from,avoid=[]){
 const f=floors[id],p=f?.p
 if(!p||Math.abs(f.si)>.0001||Math.abs(f.co-1)>.0001||Math.abs(from.y-p.y)>.0001)return null
 const start=[from.x-p.x,from.z-p.z],finish=[0,0],nodes=[start,finish]
 const rad=Math.sqrt(f.rr),obstacles=[...f.solids,...avoid]
 const q=a=>({x:p.x+a[0],y:p.y,z:p.z+a[1]})
 const same=a=>locate(floors,id,q(a))?.[1]===id
 const disk=a=>a[0]*a[0]+a[1]*a[1]<=f.rr
 const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 if(!same(start)||!same(finish))return null
 const clear=(a,b)=>{
  const x=b[0]-a[0],z=b[1]-a[1],den=x*x+z*z
  if(den<=1e-8)return true
  for(const o of obstacles){
   const towards=(o.x-a[0])*x+(o.z-a[1])*z
   // Existing saved shoes may already be beside a gauge. An auto-only
   // clearance envelope cannot imprison them: first move away from it.
   if(o.autoOnly&&a===start&&towards<=0&&(a[0]-o.x)**2+(a[1]-o.z)**2<o.rr)continue
   const t=Math.max(0,Math.min(1,towards/den))
   if((a[0]+x*t-o.x)**2+(a[1]+z*t-o.z)**2<o.rr+1e-7)return false
  }
  if(disk(a)&&disk(b))return true // Convex disc & already tested circles.
  const steps=Math.ceil(Math.sqrt(den)/.06)
  for(let i=1;i<steps;i++)if(!same([a[0]+x*i/steps,a[1]+z*i/steps]))return false
  return true
 }
 if(clear(start,finish))return []
 const add=a=>{if(disk(a)&&same(a)&&!nodes.some(b=>d(a,b)<.025))nodes.push(a)}
 for(let i=0;i<28;i++){
  const phi=2*Math.PI*i/28,c=Math.cos(phi),s=Math.sin(phi),edge=rad-.08
  add([c*edge,s*edge])
  for(const o of obstacles){
   const r=Math.sqrt(o.rr)+.17
   add([o.x+c*r,o.z+s*r])
  }
 }
 const cost=nodes.map((_,i)=>i===0?0:Infinity),prior=nodes.map(()=>-1),done=new Set()
 for(let walk=0;walk<nodes.length;walk++){
  let u=-1;for(let i=0;i<nodes.length;i++)if(!done.has(i)&&Number.isFinite(cost[i])&&(u<0||cost[i]<cost[u]))u=i
  if(u<0)return null
  if(u===1){
   const result=[]
   for(let i=prior[u];i>0;i=prior[i])result.push(q(nodes[i]))
   return result.reverse()
  }
  done.add(u)
  for(let i=1;i<nodes.length;i++){
   if(done.has(i))continue
   const length=cost[u]+d(nodes[u],nodes[i])
   if(length<cost[i]&&clear(nodes[u],nodes[i])){cost[i]=length;prior[i]=u}
  }
 }
 return null
}
// Align the feet to individual visible treads while keeping input on a ramp.
export function tread(f,q){
 const l=f.lanes.find(e=>e.kind==='stair')
 if(!l)return
 const u=(q.x-l.a.x)*l.co+(q.y-l.a.y)*l.si,w=q.z-l.a.z
 if(Math.abs(w*l.dx-u*l.dz)>l.width/2-radius-.05)return
 const along=u*l.dx+w*l.dz
 const t=(along-l.start)/l.length*l.count
 if(t>0&&t<l.count)return l.rise/l.count*(.5-t+Math.floor(t))-.027
}
