import assert from 'node:assert/strict'
import {area,path,search} from '../src/instrument.js'
import {aligned,basins,reached,remembered,rules,solve,start} from '../src/fog.js'
import {FogWalk} from '../src/fogWalk.js'
import {locate} from '../src/support.js'

assert(basins.length>=8&&basins.length<=12)
assert.deepEqual(basins[0].controls,{B:'f'})
const signatures=new Map(),endings=new Map(),shapes=new Map()
let total=0,mixed=0
for(const basin of basins){
 const {name,lanes,poses}=basin,graph=rules(basin)
 const {bridges,options}=graph
 assert(lanes.length<32)
 for(const {a,b} of lanes){
  assert.equal(Math.hypot(poses[a].x-poses[b].x,poses[a].z-poses[b].z),8)
 }
 const solution=solve(basin).list
 assert(solution?.length,name)
 // Keep the original option indices when disabling the bell.
 const silent={...graph,options:(s,i)=>options(s,i).map(a=>a.kind==='bell'?{next:null}:a)}
 assert.equal(search(start,'S',reached,90000,silent).list,undefined,name)

 // Independently enumerate whole walking components. Keep every shortest
 // verb string reaching a component, even when different stations tie.
 const all=new Map(),queue=[]
 function visit(s,at,d){
  const near=area(bridges(s),at)
  const key=JSON.stringify([s.r,s.f,s.heard,[...near].sort()])
  if(!all.has(key)){
   const node={s,near,d,parents:[],strings:new Set()}
   all.set(key,node)
   queue.push(node)
  }
  return all.get(key)
 }
 visit(start,'S',0).strings.add('')
 for(const node of queue){
  const {s,near,d}=node
  for(const id of near){
   const actions=options(s,id),pulse=actions[0]
   assert.deepEqual(options(pulse.next,id)[0].next,pulse.next)
   assert(area(bridges(pulse.next),id).has(pulse.echo))
   for(const {kind,next} of actions){
    if(kind!=='bell')assert.equal(next.heard,s.heard)
    for(const [j,lane] of lanes.entries()){
     const open=bridges(next).some(([a,b])=>a===lane.a&&b===lane.b)
     assert.equal(open,aligned(next,lane)&&remembered(next,j))
    }
    const child=visit(next,id,d+1)
    child.parents.push(node)
    if(child.d===d+1)for(const seq of node.strings)child.strings.add(seq+'/'+kind)
   }
  }
 }
 if(basin!==basins[0])assert(queue.length>=30,name+' 不足三十態')
 total+=queue.length
 const goals=queue.filter(n=>n.near.has('Z'))
 const canFinish=new Set(goals)
 for(const n of canFinish)for(const parent of n.parents)canFinish.add(parent)
 assert.equal(canFinish.size,queue.length,name+' 有無法回復的狀態')
 const min=Math.min(...goals.map(n=>n.d))
 assert.equal(solution.length,min)
 const shortest=new Set(goals.filter(n=>n.d===min).flatMap(n=>[...n.strings]))
 for(const seq of shortest){
  assert(seq.startsWith('/bell'))
  assert(!signatures.has(seq),name+' 與 '+signatures.get(seq)+' 同形 '+seq)
  signatures.set(seq,name)
  const verbs=seq.slice(1).split('/'),last=verbs.slice(-2).join('/')
  const shape=verbs.map(v=>verbs.indexOf(v)).join(',')
  for(const [seen,key] of [[endings,last],[shapes,shape]]){
   assert(!seen.has(key)||seen.get(key)===name,name+' 與 '+seen.get(key)+' 重複 '+key)
   seen.set(key,name)
  }
  for(let i=3;i<verbs.length;i++)assert(new Set(verbs.slice(i-3,i+1)).size>1)
 }
 if([...shortest].every(s=>/turn|flip/.test(s)))mixed++

 // Replay the real instrument.js result and count each undirected crossing.
 let s=start,at='S',seq='',longest=0
 const crossings=new Map(),labels=[],operated=new Set()
 let changed=false
 for(const [id,k] of [...solution,['Z',null]]){
  const walk=path(bridges(s),at,id)
  assert(walk,name+' 無法走到 '+id)
  longest=Math.max(longest,(walk.length-1)*8)
  for(let j=1;j<walk.length;j++){
   const key=[walk[j-1],walk[j]].sort().join('')
   crossings.set(key,(crossings.get(key)||0)+1)
   assert(crossings.get(key)<=2,name+' 重走 '+key)
  }
  if(k===null)break
  const action=options(s,id)[k]
  const before=area(bridges(s),id),after=area(bridges(action.next),id)
  if(seq&&labels.length<min-1&&[...before,...after].some(i=>before.has(i)!==after.has(i)))changed=true
  operated.add(id)
  seq+='/'+action.kind
  labels.push(action.label)
  s=action.next
  at=id
 }
 assert(shortest.has(seq))
 assert(operated.size>=2)
 if(basin!==basins[0])assert(changed,name+' 中途未換路')
 assert(longest/4.56<=30)
 console.log(name+'（'+min+'）'+labels.join(' → '),'｜',queue.length,'個狀態，最長路段',longest,'公尺')
}
assert(mixed>=2)
console.log('水聲庫',total,'個狀態全可解，最短操作序列兩兩不同形。')

let longestWalk=0
for(const hz of [12,30,60])for(const basin of basins){
 const g=new FogWalk(basin)
 for(const [id,k] of [...solve(basin).list,['Z',null]]){
  g.step(12) // Even after waiting, every remembered route must support the body.
  assert.equal(g.remaining,0)
  const way=path(g.graph.bridges(g.s),g.at,id)
  let elapsed=0
  for(const next of way.slice(1)){
   const p=basin.poses[next]
   while(Math.hypot(p.x-g.pos.x,p.z-g.pos.z)>.001){
    const dx=p.x-g.pos.x,dz=p.z-g.pos.z
    const dt=Math.min(1/hz,Math.hypot(dx,dz)/4.56)
    g.step(dt,dx*1000,dz*1000)
    elapsed+=dt
    assert(elapsed<30,basin.name+' 受阻 '+next)
    assert(locate(g.floors,g.at,{...g.pos}))
    if(!g.landed)assert.equal(g.actions.length,1)
   }
   assert.equal(g.at,next)
  }
  longestWalk=Math.max(elapsed,longestWalk)
  if(k===null)break
  const before=[g.s,g.at,g.pos],a=g.act(k)
  assert(a)
  if(k===0){
   g.step(2.9)
   const length=g.history.length
   g.act(0)
   assert.equal(g.history.length,length)
   g.step(.2)
   assert(g.remaining>0)
  }
  g.undo()
  assert.deepEqual([g.s,g.at,g.pos],before)
  assert.deepEqual(g.act(k),a)
 }
 assert(g.done)
}
const edge=new FogWalk(basins[0])
for(let j=0;j<30;j++)edge.step(.1,0,-1)
assert.equal(edge.at,'S') // Unknown span
edge.act(0)
for(let j=0;j<30;j++)edge.step(.1,0,-1)
assert.equal(edge.at,'A') // Disconnected span
assert(!edge.done)
const bend=new FogWalk(basins[0])
bend.act(0)
for(let j=0;j<10;j++)bend.step(.1,0,-1)
assert(!bend.landed)
const standing=bend.pos
bend.step(60)
assert.deepEqual(bend.pos,standing)
assert(locate(bend.floors,bend.at,{...standing}))
for(let j=0;j<30;j++)bend.step(.1,0,-1)
for(let j=0;j<30;j++)bend.step(.1,1,0)
assert.equal(bend.at,'B')
assert(!bend.done)
bend.act(1)
bend.act(0)
for(let j=0;j<30;j++)bend.step(.1,0,-1)
for(let j=0;j<30;j++)bend.step(.1,-1,0)
assert(bend.done)
console.log('12、30、60 Hz 全部走通，決策間最長',longestWalk.toFixed(2),'秒')

// A pulse from the lip can still refresh the view but the distant span
// only answers a traveller standing on the matching bank.
for(const basin of basins){
 const graph=rules(basin)
 for(const [i,l] of basin.lanes.entries())if(l.voice){
  const ring=landed=>graph.options(start,l.voice,landed)[0]
  assert(!remembered(ring(false).next,i))
  assert(remembered(ring(true).next,i))
  assert.equal(ring(true).answer,l.b)
 }
}

// In 回汀, choosing either bank first is legal. No single bank can
// supply both spans, and knowing both spans still leaves a fork to set.
const fork=rules(basins[5])
for(const [first,last] of [['X','Y'],['Y','X']]){
 const avoid={...fork,options:(s,id)=>fork.options(s,id).map(a=>
  id===last&&a.kind==='bell'?{next:null}:a)}
 assert(!search(start,'S',reached,90000,avoid).list)
 const visit=search(start,'S',(_,near)=>near.has(first),90000,avoid).list
 let s=start
 for(const [id,k] of visit)s=fork.options(s,id)[k].next
 const one=fork.options(s,first)[0]
 assert.equal(one.answer,first==='X'?'D':'Z')
 assert(search(one.next,first,reached,90000,fork).list)
}
const both=basins[5].lanes.reduce((mask,_,i)=>mask|1<<i,0)
for(const f of [0,1])for(const r of [0,1,2,3]){
 const route=area(fork.bridges({heard:both,r,f}),'A')
 assert.equal(route.has('Z'),!f&&r===3)
}

// In 借岸, the lit detour physically reaches the foot of the exit.
// Lifting the last span at the nearest hinge also cuts off the approach.
function follow(basin,steps){
 const graph=rules(basin)
 let s=start,at='S'
 const near=()=>area(graph.bridges(s),at)
 for(const [id,key] of steps.split(' ')){
  assert(near().has(id),basin.name+' 走不到 '+id)
  at=id
  s=graph.options(s,id)[Number(key)].next
 }
 return near()
}
const below=follow(basins[1],'S0 A1 A0')
assert(below.has('D')&&!below.has('Z'))
const raised=follow(basins[1],'S0 A1 A0 C1 C0')
assert(raised.has('A')&&!raised.has('D')&&!raised.has('Z'))
// In 偏岸, the east hinge changes the opposite bank, not the adjacent gap.
const east=follow(basins[2],'S0 A1 A0')
assert(east.has('E')&&!east.has('B'))
const west=follow(basins[2],'S0 A1 A0 E1 E0')
assert(west.has('B')&&!west.has('D')&&!west.has('Z'))
