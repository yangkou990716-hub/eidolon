import {starStart} from '../src/xingshi.js'
import assert from 'node:assert/strict'
import {journeyStart,initial,options,area,bridges,code,search,poses,path,vessels} from '../src/instrument.js'

// Check every walking component, including optional routes. A reverse flood
// from the sun detects a stranded player after a legal but unhelpful turn.
const queue=[],visited=new Map(),wins=[]
function add(s,at){
 const reach=area(bridges(s),at),key=code(s,reach)
 let node=visited.get(key)
 if(!node){
  node={s,reach,incoming:[]}
  visited.set(key,node);queue.push(node)
  if(s.final&&reach.has('end'))wins.push(node)
 }
 return node
}
add(journeyStart,'a')
let edges=0
for(const node of queue){
 const {s,reach}=node
 for(const id of reach){
  if(vessels.includes(id))continue
  const access=id==='turn'?'echo':'sight'
  for(const a of options(s,id,access)){
   if(!a.next)continue
   add(a.next,id).incoming.push(node);edges++
  }
 }
}
const reachable=new Set(wins)
for(const node of reachable)for(const prev of node.incoming)reachable.add(prev)
console.log({states:queue.length,edges,goals:wins.length,solvable:reachable.size})
if(queue.length!==reachable.size)console.log(queue.find(x=>!reachable.has(x)).s)
assert.equal(queue.length,reachable.size)

function route(origin){
 let s=origin,at='a',metres=0,legs=0,repeats=0
 const seen=new Set(),list=search(s,at).list
 for(const [id,k] of list){
  const p=poses(s),via=path(bridges(s),at,id)
  for(let j=1;j<via.length;j++){
   const a=p[via[j-1]],b=p[via[j]],edge=[a.id,b.id].sort().join('-')
   metres+=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);legs++
   if(seen.has(edge))repeats++
   seen.add(edge)
  }
  s=options(s,id)[k].next;at=id
 }
 assert(s.final)
 return {metres,legs,repeats,actions:list.length}
}
// Keep the shortcut comparison on the same itinerary, then walk the
// additional observatory circuit independently in xingshi.mjs.
const court={...journeyStart}
for(const k in starStart)delete court[k]
const classic=route(initial),current=route(court),expanded=route(journeyStart)
console.log({expanded})
assert.equal(expanded.actions,current.actions+38-1)
console.log({classic,current})
assert(current.metres<classic.metres&&current.repeats<classic.repeats)
