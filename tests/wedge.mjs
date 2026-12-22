import assert from 'node:assert/strict'
import {area,journeyStart,search,path} from '../src/instrument.js'
import {wedgeFields,wedgeNames,wedgePoses} from '../src/wedge-zone-rules.js'
import {wedgeGraph as graph} from '../src/wedge.js'
import {basis,lane,transit} from '../src/wedge-crossed-leaves.js'
import {transfer} from '../src/wedge-optical-coupler.js'

const start={...journeyStart,...wedgeFields,link:1,return:1},entry='wedgeSill'
const done=(s,a)=>s.wedgeStage===10&&a.has('hub')
assert.equal(basis.length,24)
const seat=turns=>lane([...turns].reduce((x,a)=>transit(x,a).index,0),{shoulderReady:true})
assert.equal(seat('AB'),'肩側導棧')
assert.equal(seat('BA'),'低楔觀路')
assert.deepEqual([0,1].map(h=>[0,1,2].map(t=>transfer(h,t).port)),[[null,'低路抱閂',null],[null,null,'北肩抱閂']])
for(const change of [{link:0},{study:0},{sun:1},{final:1}])assert(!graph.bridges({...start,...change}).length)

const nodes=new Map(),wins=[],queue=[],stations=new Set()
function add(s,id){
 const a=area(graph.bridges(s),id),k=graph.code(s,a)
 if(!nodes.has(k)){
  const node={s,a,parents:[],moves:[]}
  nodes.set(k,node);queue.push(node)
  if(done(s,a))wins.push(node)
 }
 return nodes.get(k)
}
add(start,entry)
for(const u of queue){
 for(const id of u.a){
  stations.add(id)
  for(const action of graph.options(u.s,id))if(action.next){
   const v=add(action.next,id)
   v.parents.push(u)
   u.moves.push([v,action])
  }
 }
}
const solved=new Set(wins)
for(const v of solved)for(const p of v.parents)solved.add(p)
assert.equal(solved.size,nodes.size)
for(const id in wedgeNames)assert(stations.has(id),id)
console.log('可解',solved.size,'／',nodes.size,'站數',stations.size-1)

// Normalize the operated control by first use. Forward and reverse turns
// of the same axis share a number. Never rely on a tie break in BFS.
function shape(moves){
 const seen=new Map()
 return moves.map(({next,kind},i)=>{
  const before=i?moves[i-1].next:moves.start
  const key=kind.startsWith('wedge-leaf-')?kind.split('-')[2]:Object.keys(wedgeFields).find(k=>k!=='wedgeStage'&&before[k]!==next[k])
  assert(key)
  if(!seen.has(key))seen.set(key,seen.size)
  return seen.get(key)
 }).join('')
}
const shapes=new Map()
function checkShortest(s,at,goal,depth,name){
 const from=add(s,at),distance=new Map([[from,0]]),moves=[]
 moves.start=s
 function visit(u){
  const d=moves.length
  if(d===depth){
   if(!goal(u.s,u.a))return
   const k=shape(moves)
   assert(!shapes.has(k)||shapes.get(k)===name,[k,shapes.get(k),name].join(' '))
   shapes.set(k,name)
   return
  }
  for(const [v,act] of u.moves){
   if(distance.get(v)<d+1)continue
   distance.set(v,d+1)
   moves.push(act);visit(v);moves.pop()
  }
 }
 visit(from)
 assert([...shapes.values()].includes(name))
}

let s=start,at=entry,max=0
for(const [n,name] of [[1,'交軸'],[2,'低光'],[3,'穿榫'],[5,'雙閂換光'],[6,'折返索'],[7,'低嘴承重'],[9,'收索繞肋'],[10,'壁楔回程']]){
 const goal=n===10?done:u=>u.wedgeStage===n
 const {list}=search(s,at,goal,5000,graph)
 assert(list?.length,name)
 checkShortest(s,at,goal,list.length,name)
 const steps=[]
 for(const [id,k] of list){
  const p={}
  wedgePoses(s,(i,x,y,z)=>p[i]={x,y,z})
  let d=0,prev=p[at]
  for(const i of path(graph.bridges(s),at,id)){
   const q=p[i]
   d+=Math.hypot(q.x-prev.x,q.y-prev.y,q.z-prev.z);prev=q
  }
  max=Math.max(max,d)
  const a=graph.options(s,id)[k]
  steps.push(a.label);s=a.next;at=id
 }
 console.log(name,list.length,steps.join(' → '))
}
assert(done(s,area(graph.bridges(s),at)))
assert(max/4<30)
console.log('最長決策間路程',max.toFixed(1),'公尺')
