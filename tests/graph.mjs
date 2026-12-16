import assert from 'node:assert/strict'
import {levels} from '../src/atlas.js'
import {solve,connections,walkable,change,open} from '../src/kinetics.js'
import {initial,search,bridges,options,area,path,poses,code,measure,vessels,names} from '../src/instrument.js'
import {normalize} from '../src/migration.js'
const map=new Map(),queue=[]
function add(s,at){
 const edges=bridges(s),reach=area(edges,at),id=code(s,reach)
 if(!map.has(id)){let node={s,at,edges,reach,parents:[]};map.set(id,node);queue.push(node)}
 return map.get(id)
}
let edges=0,positions=0,links=0,legacy=0
add(initial,'a')
for(const node of queue){
 const {s,at,edges:e,reach}=node
 const p=poses(s)
 for(let id of reach){
  positions++
  const walk=path(e,at,id)
  assert.equal(walk.at(-1),id)
  for(let i=1;i<walk.length;i++){assert(e.some(([a,b])=>[a,b].includes(walk[i-1])&&[a,b].includes(walk[i])));links++}
  const {siphon,...old}=s
  if(!siphon&&id!=='x'){
   const data=normalize({at:id,s:old})
   assert.deepEqual(data.s,s);legacy++
  }
  if(vessels.includes(id))continue
  for(let {next} of options(s,id))if(next){
   const dest=add(next,id)
   dest.parents.push(node);edges++
   for(const [a,b] of dest.edges)assert(dest.reach.has(a)===dest.reach.has(b))
  }
 }
}
const wins=new Set(queue.filter(n=>n.s.final&&n.reach.has('end'))),goals=wins.size
for(let w of wins)for(let par of w.parents)wins.add(par)
const main=search(initial,'a').list
console.log({states:queue.length,edges,goals,solvable:wins.size,positions,links,minimum:main.length,legacyWithoutSiphon:legacy})
assert.equal(wins.size,queue.length)
// Retain the complete III.2.1 graph as the subgraph with the shortcut shut.
const baseline=queue.filter(x=>!x.s.duet)
assert.deepEqual([baseline.length,baseline.reduce((n,x)=>n+x.parents.length,0),
 baseline.filter(n=>n.s.final&&n.reach.has('end')).length,main.length],[10033,24951,8,39])
assert.deepEqual([queue.length,edges,goals],[17289,42951,16])
let jars=new Map(),pours=0
jars.set(80,{...initial,water:2})
for(let s of jars.values())for(let j of vessels)for(let {next} of options(s,j))if(next){
 const k=next.v8*10+next.v5
 if(!jars.has(k))jars.set(k,next)
 pours++
}
for(let s of jars.values())assert(measure(s))
console.log({jars:jars.size,pours,minimum:measure(jars.get(80)).length})
let cases=0,changes=0
for(const level of levels){
 const result=solve(level,level.initial,0,level.goal,true)
 assert(result.answer)
 let s=level.initial,at=0
 for(let [i,d] of result.answer){
  assert(walkable(connections(level,s),at).has(i))
  at=i;s=change(level,s,i,d)
 }
 assert(open(level,connections(level,s),at))
 const q=[[level.initial,0]],seen=new Set()
 for(let [s,i] of q){
  let area=walkable(connections(level,s),i),k=s.join()+':'+Math.min(...area)
  if(seen.has(k))continue
  seen.add(k);cases++
  for(let j of area)for(let d of [-1,1]){
   let next=change(level,s,j,d)
   if(next){assert.deepEqual(change(level,next,j,-d),s);q.push([next,j]);changes++}
  }
 }
}
console.log({passages:levels.length,cases,changes})
if(process.argv.includes('--navigation')){
 const {plan,forecast,goal,hints,localModel}=await import('../src/navigation.js')
 const {book}=await import('../src/guide.js')
 let previews=0,routes=0,checks=0
 for(const {s,at,edges,reach} of queue){
  const g={s,at,p:poses(s),edges,visited:[...reach],prefs:{},pos:poses(s)[at]}
  const original=JSON.stringify(g)
  assert(names[goal(g).id])
  let m=localModel(g,2)
  assert.deepEqual(m.links,edges)
  assert.deepEqual(m.reach,reach)
  for(let a of reach){
   let r=plan(g,a);assert(r.ok);assert.deepEqual(r.route,path(edges,at,a));routes++
   for(let [idx,opt] of options(s,a).entries()){
    let f=forecast(s,a,idx)
    assert(book[a]&&book[a][2](s),a)
    if(!opt.next){assert(!f.next&&f.blocked&&f.blocked===opt.blocked);continue}
    assert(f.note&&f.short&&!f.note.includes('undefined'),a+' '+idx)
    for(const id of [...f.moving,...f.links.flat(),...f.added.flatMap(e=>e.slice(0,2)),...f.removed.flatMap(e=>e.slice(0,2))])assert(f.affected.includes(id)&&names[id]&&f.old[id]&&f.p[id])
    assert.deepEqual(f.next,opt.next);assert.deepEqual(f.p,poses(opt.next));assert.deepEqual(f.edges,bridges(opt.next));previews++
   }
  }
  assert.equal(JSON.stringify(g),original)
  if(checks++%101===0&&!s.final){const hint=hints(g);assert(reach.has(hint.id));assert(options(s,hint.id)[hint.index].next)}
 }
 console.log({previews,routes,states:checks})
}
