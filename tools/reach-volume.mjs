// Auditable III measurement. Ground/locate are the game's real support and
// fixture-radius rules. This deliberately excludes scenery, open air, transit
// while the mechanism is moving, and the outside of every footprint.
import {readFileSync,writeFileSync} from 'node:fs'
import {install,load,ready} from '../tests/runtime.mjs'
const EPS=1e-6
const canonical=(x)=>Math.round(x*1e5)/1e5
const signature=(...v)=>JSON.stringify(v)
const plainFloor=f=>[
 f.p.x,f.p.y,f.p.z,f.p.r,...f.solids.flatMap(o=>[canonical(o.x),canonical(o.z),canonical(o.rr)])
]
const candidates=(lo,hi,c)=>[Math.floor(lo/c-.5),Math.ceil(hi/c-.5)]
const xyz=(p,co,si,x,up,z)=>[p.x+x*co-up*si,p.y+x*si+up*co,p.z+z]
const put=(a,j,d)=>{let x=a.get(j);if(!x)a.set(j,x=new Set());x.add(d)}
function zone(map,id){return String(map[id]??'unknown')}

// Retain the real graph path to the first occurrence of every station.
// The engine uses 64 station ids in each encoded state; include the
// actual component set so future expansions cannot collide in the audit.
export function* reachable(rule,origin=rule.journeyStart,limit=160000,{operationStations=null}={}){
 let frontier=[{s:origin,at:'a',parent:null,n:0}],seen=new Set(),qsize=0,sideDone=false
 for(let state of frontier){
  const edges=rule.bridges(state.s),reach=rule.area(edges,state.at)
  const key=rule.code(state.s,reach)+'|'+[...reach].sort().join(',')
  if(seen.has(key))continue
  if(++qsize>limit)throw Error('State ceiling '+limit+' hit, result would be partial')
  seen.add(key)
  yield {...state,edges,reach}
  // The jug subgraph only changes the cups and tower connection. Follow
  // its actual seven-pour witness once instead of multiplying the whole
  // main gate graph by purely local water volumes.
  if(!sideDone&&reach.has('y')&&state.s.water===2&&rule.measure){
   const path=rule.measure(state.s)
   if(path?.length){
    sideDone=true
    let current=state
    for(let [id,index] of path){
     const old=rule.bridges(current.s)
     if(!rule.area(old,current.at).has(id))throw Error('Unreachable side puzzle action '+id)
     const next=rule.options(current.s,id)[index]?.next
     if(!next)throw Error('Illegal side puzzle action '+id)
     current={s:next,at:id,index,parent:current,n:current.n+1}
     const edges=rule.bridges(next)
     yield {...current,edges,reach:rule.area(edges,id)}
    }
   }
  }
  for(let id of reach)if(!rule.vessels.includes(id)&&(!operationStations||operationStations.has(id))){
   const access=id==='turn'?'echo':'sight'
   rule.options(state.s,id,access).forEach((option,index)=>{
    if(option.next)frontier.push({s:option.next,at:id,index,parent:state,n:state.n+1,access})
   })
  }
 }
}
// Every later region in a witness is derived by replaying ordinary legal
// movement and commands. A visited-looking snapshot, guessed coordinates,
// or setting a puzzle flag cannot create countable geometry.
export function* replayWitnesses(rule,manifest){
 if(manifest?.version!==1||!Array.isArray(manifest.routes)||manifest.routes.length>250)throw Error('Not a witnessed-route list')
 const stops=new Map([['start',{s:rule.journeyStart,at:'a',parent:null,n:0}]])
 const withReach=frame=>{
  let edges=rule.bridges(frame.s)
  return {...frame,edges,reach:rule.area(edges,frame.at)}
 }
 const first=stops.get('start')
 yield withReach(first)
 for(const route of manifest.routes){
  if(typeof route?.id!=='string'||!route.id||stops.has(route.id)||!Array.isArray(route.steps)||route.steps.length>2000)
   throw Error('Invalid or duplicate route id')
  let frame=stops.get(route.from??'start')
  if(!frame)throw Error('Route '+route.id+' does not begin at an already witnessed stop')
  for(const [i,step] of route.steps.entries()){
   if(!Array.isArray(step)||step.length<1||step.length>3)throw Error('Invalid step in '+route.id)
   let [at,index,access='']=step
   if(typeof at!=='string'||!Object.hasOwn(rule.names,at)||!withReach(frame).reach.has(at))
    throw Error(route.id+': cannot walk '+frame.at+' → '+at)
   if(step.length===1){
    // A pure walk records the actual target, not a new mechanism state.
    frame={...frame,at,walk:true,pathFrom:frame.at,parent:frame}
   }else{
    if(!Number.isSafeInteger(index)||index<0||!['','sight','echo'].includes(access))throw Error(route.id+': invalid command')
    const next=rule.options(frame.s,at,access)[index]?.next
    if(!next)throw Error(route.id+': blocked command '+at+'/'+index)
    frame={s:next,at,index,access,n:frame.n+1,parent:frame}
   }
   yield {...withReach(frame),route:route.id,routeEnd:i===route.steps.length-1}
  }
  stops.set(route.id,frame)
 }
}
export function collectSupports({states,rule,ground,nodes}){
 const shapes=new Map(),paths={},zones=rule.zones
 let visited=0,traces={}
 const store=(key,v,regions)=>{
  if(!shapes.has(key))shapes.set(key,{...v,regions:new Set()})
  let row=shapes.get(key)
  for(let i of regions)row.regions.add(i)
 }
 for(let {s,at,reach,edges,parent,index,n,access,walk,pathFrom} of states){
  visited++
  const poses=rule.poses(s)
  const floors=ground(poses,edges,nodes,s)
  for(let id of reach){
   let f=floors[id];if(!f)continue
   if(!Object.hasOwn(paths,id)){
    const p=rule.path(edges,at,id)||[]
    paths[id]={minCommands:n,path:p}
    let k={at,parent,index,access,walk,pathFrom},trace=[]
    while(k.parent){trace.push(k.walk?[k.at]:[k.at,k.index,k.access||'']);k=k.parent}
    traces[id]=trace.reverse()
   }
   store(signature('pier',f.rr,plainFloor(f)),{type:'pier',f,cellid:id,floors},[zone(zones,id)])
   for(let lane of f.lanes){
    const a=floors[lane.a.id],b=floors[lane.b.id]
    // The same edge is registered by both endpoint surfaces.
    if(lane.a.id!==id||!reach.has(lane.b.id))continue
    store(signature('lane',lane.kind,lane.width,lane.start,lane.stop,plainFloor(a),plainFloor(b)),
      {type:'lane',f:a,b,lane,cellid:id,floors},[zone(zones,lane.a.id),zone(zones,lane.b.id)])
   }
  }
 }
 return {shapes:[...shapes.values()],visited,paths,traces}
}
const bad=(f,x,y,z,margin)=>{
 const u=(x-f.p.x)*f.co+(y-f.p.y)*f.si,w=z-f.p.z
 return f.solids.some(o=>Math.hypot(u-o.x,w-o.z)<Math.sqrt(o.rr)+margin)
}
export function sampleReach({collected,locate,voxel=.5,avatarHeight=1.7,solidAt}){
 if(!(voxel>=.2&&voxel<=1&&avatarHeight>=1&&avatarHeight<=2.2))throw Error('Invalid measurement scale')
 const all=new Set(),regionSets=new Map(),layers=new Map()
 let sampled=0,approvedShapes=0,solidRejected=0
 const margin=voxel*Math.SQRT2*.5,half=voxel*.5
 for(let q of collected.shapes){
  const {type,f,b,lane}=q,{p,co,si}=f
  let path=[],maxEnd=0,radius
  if(type==='pier'){
   radius=Math.sqrt(f.rr)
   for(let x of [-radius,radius])for(let h of [0,avatarHeight])for(let z of [-radius,radius])path.push(xyz(p,co,si,x,h,z))
  }else{
   radius=lane.width*.5-.47
   maxEnd=lane.rise
   for(let a of [0,lane.distance])for(let w of [-radius,radius])for(let h of [Math.min(0,maxEnd),Math.max(0,maxEnd)+avatarHeight])path.push(xyz(p,lane.co,lane.si,a*lane.dx-w*lane.dz,h,a*lane.dz+w*lane.dx))
  }
  if(radius<=margin)continue
  const [x,y,z]=[0,1,2].map(i=>candidates(Math.min(...path.map(t=>t[i])),Math.max(...path.map(t=>t[i])),voxel))
  let count=0
  for(let i=x[0];i<=x[1];i++)for(let j=y[0];j<=y[1];j++)for(let k=z[0];k<=z[1];k++){
   const X=(i+.5)*voxel,Y=(j+.5)*voxel,Z=(k+.5)*voxel
   const u=(X-p.x)*co+(Y-p.y)*si,w=Z-p.z,lift=(Y-p.y)*co-(X-p.x)*si
   let rise=0,stepGuard=0
   if(type==='pier'){
    if(Math.hypot(u,w)>radius-margin)continue
   }else{
    const a=u*lane.dx+w*lane.dz
    if(a<margin||a>lane.distance-margin||Math.abs(w*lane.dx-u*lane.dz)>radius-margin)continue
    if(lane.kind==='stair'){
     rise=maxEnd*Math.max(0,Math.min(1,(a-lane.start)/lane.length))
     stepGuard=Math.abs(maxEnd)*(.5/28+margin/lane.length)+.027
    }
   }
   const h=lift-rise
   if(h<half+stepGuard-EPS||h>avatarHeight-half-stepGuard+EPS)continue
   const foot={x:X+h*si,y:Y-h*co,z:Z}
   // Physical fixtures expand by the same actor radius as input control.
   // Check both sides of a real lane and verify the actual engine can
   // locate the projected foot; table geometry is never deemed support.
   if(bad(f,foot.x,foot.y,foot.z,margin)||b&&bad(b,foot.x,foot.y,foot.z,margin))continue
   if(!locate(q.floors,q.cellid,{...foot}))continue
   sampled++
   if(solidAt&&solidAt(X,Y,Z,half,q)){solidRejected++;continue}
   const key=i+','+j+','+k
   count++;all.add(key)
   put(layers,Math.floor(Y/5)*5,key)
   for(let r of q.regions)put(regionSets,r,key)
  }
  if(count)approvedShapes++
 }
 const volume=n=>+(n*voxel**3).toFixed(4)
 return {voxel,avatarHeight,volume:volume(all.size),uniqueVoxels:all.size,sampled,membership:'同尺度體素中心，實際支撐＋角色半徑＋格邊保守內縮／獨立高度層，跨狀態與區域聯集去重',
  check:solidAt?'碰撞規則與所提供的三維淨空提供器':'遊戲腳面／圓形障礙淨空；引擎無獨立頭部碰撞，不宣稱已驗所有美術天花板',
  solidRejected,approvedShapes,
  layers:Object.fromEntries([...layers].sort(([a],[b])=>a-b).map(([lo,s])=>[lo+'…'+(lo+5),{voxels:s.size,m3:volume(s.size)}])),
  regions:Object.fromEntries([...regionSets].sort(([a],[b])=>a.localeCompare(b)).map(([r,s])=>[r,{voxels:s.size,m3:volume(s.size)}]))}
}
if(import.meta.url===new URL(process.argv[1]||'', 'file:'+process.cwd()+'/').href){
 const rule=await load('instrument.js'),{ground,locate}=await load('support.js')
 install(390,844)
 const {Passage}=await load('passage.js')
 await ready()
 const g=new Passage()
 const argv=process.argv.slice(2),flag=name=>argv.includes(name)?argv[argv.indexOf(name)+1]:null
 const out=argv[0]&&!argv[0].startsWith('--')?argv[0]:null,witness=flag('--witness'),baselineIds=flag('--core-operations')
 const manifest=witness?JSON.parse(readFileSync(witness,'utf8')):null
 const core=baselineIds?new Set(Object.keys(JSON.parse(readFileSync(baselineIds,'utf8')).paths)):null
 function* states(){
  if(!manifest||!argv.includes('--witness-only'))yield* reachable(rule,rule.journeyStart,160000,{operationStations:core})
  if(manifest)yield* replayWitnesses(rule,manifest)
 }
 const {shapes,visited,paths,traces}=collectSupports({states:states(),rule,ground,nodes:g.city.nodes})
 const collected={shapes}
 const rows=[.5,.4,.65].map(voxel=>sampleReach({collected,locate,voxel}))
 const result={source:'EIDOLON III 真起點 journeyStart / a；腳面支撐與遊戲碰撞、穩定機關狀態',
  coverage:manifest?(argv.includes('--witness-only')?'只計可重播見證下界':'枚舉指定核心＋擴充路徑見證，同一聯集下界'):'既有規則枚舉及獨立倒水見證',
  states:visited,shapeCount:shapes.length,stations:Object.keys(paths).length,paths,traces,rows}
 if(out)writeFileSync(out,JSON.stringify(result,null,2))
 console.log(JSON.stringify({states:visited,shapes:shapes.length,stations:Object.keys(paths).length,rows:rows.map(({voxel,volume,uniqueVoxels,approvedShapes})=>({voxel,volume,uniqueVoxels,approvedShapes}))},null,2))
}
