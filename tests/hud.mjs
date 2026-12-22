// Chapter III layout audit. Run npm run build first; no game/save files are modified.
import assert from 'node:assert/strict'
import {names,journeyStart,options,bridges,path,area,search,measure} from '../src/instrument.js'

// Keep one reachable world state per station, including the optional memory branches.
// A fixture approaches from its neighbouring station when the socket allows it.
function stations(){
 const result=new Map()
 function trace(list,seed={s:journeyStart,at:'a',count:0,visited:['a'],stack:[]}){
  let {s,at,count}=seed,visited=new Set(seed.visited),stack=seed.stack.slice()
  const collect=()=>{
   const edges=bridges(s)
   for(const id of area(edges,at)){
    const route=path(edges,at,id)
    const key=s.small&&id==='room'?'room-model':s.mirror&&id==='i'?'i-mirror':id
    if(result.has(key))continue
    // Prefer the actual arrival edge; otherwise make a short out-and-back approach.
    const via=route.at(-2)||edges.find(e=>e[0]===id)?.[1]||edges.find(e=>e[1]===id)?.[0]||id
    result.set(key,{key,at:id,start:via,s,count,visited:[...new Set([...visited,...route,via])],stack:stack.slice(-72)})
   }
  }
  collect()
  for(const [id,index] of list){
   const route=path(bridges(s),at,id);assert(route,'unreachable command: '+id)
   for(const x of route)visited.add(x)
   stack.push({s,at:id,count})
   const next=options(s,id)[index]?.next;assert(next,'invalid action at '+id)
   s=next;at=id;count++;collect()
  }
  return {s,at,count,visited:[...visited],stack}
 }
 trace(search(journeyStart,'a').list)
 if(!result.has('z'))trace(search(journeyStart,'a',(_,a)=>a.has('z')).list)
 const jar=trace(search(journeyStart,'a',(s,a)=>s.water===2&&a.has('y')).list)
 trace(measure(jar.s),jar)
 if(!result.has('i-mirror')){
  const i=result.get('i'),index=options(i.s,'i').findIndex(x=>x.next?.mirror)
  if(index>=0)trace([['i',index]],i)
 }
 for(const id of Object.keys(names))assert(result.has(id),'missing '+id)
 assert(result.has('room-model'))
 return [...result.values()]
}
const fixtures=stations()
if(process.argv.includes('--stations'))console.log(fixtures.map(x=>x.key+': '+names[x.at]).join('\n'))
