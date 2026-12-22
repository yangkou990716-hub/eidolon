import assert from 'node:assert/strict'
import {area,path,search} from '../src/instrument.js'
import {aligned,basins,reached,remembered,rules,solve,start} from '../src/fog.js'

assert(basins.length>=8&&basins.length<=12)
assert.deepEqual(basins[0].controls,{})
const signatures=new Map()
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
 }
 if([...shortest].every(s=>/turn|flip/.test(s)))mixed++

 // Replay the real instrument.js result and count each undirected crossing.
 let s=start,at='S',seq='',longest=0
 const crossings=new Map(),labels=[]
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
  seq+='/'+action.kind
  labels.push(action.label)
  s=action.next
  at=id
 }
 assert(shortest.has(seq))
 assert(longest/4.56<=30)
 console.log(name+'（'+min+'）'+labels.join(' → '),'｜',queue.length,'個狀態，最長路段',longest,'公尺')
}
assert(mixed>=2)
console.log('水聲庫',total,'個狀態全可解，最短操作序列兩兩不同形。')
