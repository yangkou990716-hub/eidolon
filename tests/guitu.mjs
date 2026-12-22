// Walk components are free. Keep all tied shortest paths and also every
// non-optimal action, including cancellations and incorrect replay orders.
import assert from 'node:assert/strict'
import {journeyStart,search,area,bridges,path,code,options,zones,names} from '../src/instrument.js'
import {homeFields} from '../src/guitu.js'
const start=journeyStart
const plan=search(start,'a',s=>!s.small&&s.latch&&s.house===3&&s.inside&&s.rail===2&&s.shutter)
let s=start,at='out'
for(const [id,k] of plan.list)s=options(s,id)[k].next
export const entry=s
const shapes=new Map()
const shape=path=>{
 const ids=[],verbs=[]
 const mark=(set,x)=>set.includes(x)?set.indexOf(x):set.push(x)-1
 return path.map(([id,action])=>mark(ids,id)+'.'+mark(verbs,action)).join('/')
}
export const sections=[],crossings=new Map()
for(let h=1;h<=8;h++){
 const done=u=>u.home>h||u.link
 const graph=new Map(),won=[],q=[],wrong=new Set()
 function add(u,id){
  const reach=area(bridges(u),id),key=code(u,reach)
  if(!graph.has(key)){
   const node={u,reach,prev:[],paths:[],depth:Infinity}
   graph.set(key,node);q.push(node)
   if(done(u))won.push(node)
  }
  return graph.get(key)
 }
 const root=add(s,at)
 root.depth=0;root.paths=[[]]
 for(const node of q){
  if(done(node.u))continue
  // Capture each walkable bridge, including alternate and mistaken routes.
  for(const [a,b] of bridges(node.u)){
   const key=[a,b].sort().join('/')
   if(zones[a]===4&&zones[b]===4&&node.reach.has(a)&&!crossings.has(key))
    crossings.set(key,{a,b,s:node.u})
  }
  // Record actual playback choices. Later exclude every optimal take.
  if(node.u.sounding&&node.u.tapes&&node.prev.some(prev=>prev.u.tapes===node.u.tapes&&!prev.u.sounding))
   wrong.add(node.u.tapes)
  for(const id of node.reach){
   if(zones[id]!==4)continue
   assert.equal(homeFields(node.u,id).length,5)
   for(const {label,next} of options(node.u,id,'echo')){
    if(!next)continue
    assert(!next.link||h===8)
    const n=add(next,id)
    n.prev.push(node)
    if(node.depth+1<=n.depth){
     n.depth=node.depth+1
     for(const path of node.paths)n.paths.push([...path,[id,label]])
    }
   }
  }
 }
 const can=new Set(won)
 for(const node of can)for(const prev of node.prev)can.add(prev)
 assert.equal(can.size,graph.size,'無法離開第 '+h+' 題')
 if(h>1)assert(graph.size-won.length>=30,'可達狀態不足 '+h)
 const paths=won.flatMap(n=>n.paths).filter(p=>p.length===won[0].depth)
 const {list}=search(s,at,done)
 assert.equal(list.length,won[0].depth)
 for(const p of paths){
  let current=s,station=at,changed=false
  for(const [j,[id,label]] of p.entries()){
   const edges=bridges(current)
   assert(path(edges,station,id),'走不到 '+id)
   const next=options(current,id).find(a=>a.label===label).next
   assert(p.slice(Math.max(0,j-3),j+1).filter(([,l])=>l===label).length<4,'連按 '+label)
   if(next.sounding)wrong.delete(next.tapes)
   const before=area(edges,id),after=area(bridges(next),id)
   if(j<p.length-1&&(before.size!==after.size||[...after].some(x=>!before.has(x))))changed=true
   current=next;station=id
  }
  assert(changed,'中段可達的站位不變  '+h)
  const key=shape(p)
  assert.equal(shapes.get(key)??h,h,'同形 '+key)
  shapes.set(key,h)
 }
 if(h>1)assert(wrong.size>=2,'錯誤路線不足 '+h)
 sections.push({s,at,list,paths})
 console.log(h,(graph.size-won.length)+' 態（不含出口）',paths.length+' 解',list.length+' 步',paths[0].map(([id,l])=>names[id]+'·'+l).join(' → '))
 for(const [id,k] of list){s=options(s,id)[k].next;at=id}
}
assert(search(s,at).list)
assert.throws(()=>homeFields({...s,tapes:8},'hub'))
assert.throws(()=>homeFields({...entry,writing:9},'out'))
assert.throws(()=>homeFields({},'raft'))
assert(!options(entry,'turn','echo').some(a=>a.next?.link))
