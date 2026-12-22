import assert from 'node:assert/strict'
import {journeyStart,area,path,search,options,bridges,poses,code,names,modelAligned} from '../src/instrument.js'
import {halls,hallFields,hallStart} from '../src/shuangqiong.js'

const base=search(journeyStart,'a',(_,r)=>r.has('room')).list
let at='room',state=journeyStart
for(const [id,i] of base)state=options(state,id)[i].next
const shapes=new Set(),ends=new Set()
export const journeys=[]
function shortest(h){
 const target=h?s=>s.hall===h+1:(_,r)=>r.has('out')
 const {list}=search(state,at,target)
 assert.ok(list)
 let length=0,maximum=0
 const shape=[],steps=[],visits={},nodes=[]
 let prev='',repeats=0,shift=false
 for(const [id,k] of list){
  const p=poses(state),walk=path(bridges(state),at,id)
  assert.ok(walk)
  for(const stop of walk.slice(1)){
   const u=p[at],v=p[stop]
   const edge=state.small+[at,stop].sort().join('/')
   visits[edge]=(visits[edge]||0)+1
   assert.ok(visits[edge]<=2,edge)
   length+=Math.hypot(u.x-v.x,u.y-v.y,u.z-v.z)
   steps.push(names[stop]);shape.push(state.small?'小':'大')
   at=stop
  }
  const a=options(state,at)[k]
  assert.ok(a.next&&a.next.hall!==0||!h)
  nodes.push({state,id,k,walk})
  maximum=Math.max(maximum,length/4.56+walk.length*.2)
  length=0
  repeats=a.label===prev?repeats+1:1;prev=a.label
  assert.ok(repeats<=3,a.label)
  if(a.next.hall===h&&a.next.small===state.small){
   const route=s=>[0,1].map(small=>[...area(bridges({...s,small}),'room')].sort().join('/')).join(':')
   if(h&&route(state)!==route(a.next))shift=true
  }
  steps.push(a.label);shape.push(state.small!==a.next.small?'換':'按')
  state=a.next
 }
 if(h){
  assert.ok(shift,halls[h]+' 中途沒有改路')
  assert.ok(!ends.has(prev))
  ends.add(prev)
 }
 journeys.push(nodes)
 assert.ok(shape.includes('小')&&shape.includes('大'))
 assert.ok(!shapes.has(shape.join('')),halls[h])
 shapes.add(shape.join(''))
 assert.ok(maximum<=30)
 console.log(halls[h],list.length,'次，最長',maximum.toFixed(1),'秒　'+steps.join(' → '))
}
shortest(0)
const {hall,catch:pin,mark,lever,...old}=state
assert.ok(!options(old,'room').some(a=>a.next?.hall))
assert.deepEqual(path(bridges(old),'room','out'),['room','out'])
state=options(state,'room').find(a=>a.next?.hall===1).next
export const entry=state
export const samples=[]
for(let h=1;h<halls.length;h++){
 // 收回側廊會重置。不把這條路算進反向可解證明。
 const states=new Map(),wins=new Set()
 function add(s,id){
  const reach=area(bridges(s),id),key=code(s,reach)
  assert.ok(reach.has('room'))
  if(!states.has(key))states.set(key,{s,reach,incoming:[]})
  return states.get(key)
 }
 add(state,'room')
 for(const node of states.values()){
  const {s,reach}=node
  samples.push(s)
  for(const k of ['house','inside','rail','hook','shutter','latch'])assert.equal(s[k],entry[k])
  for(const id of reach){
   hallFields(s,id,modelAligned(s))
   for(const {next:n} of options(s,id)){
    if(!n||!n.hall)continue
    if(s.small!==n.small){
     assert.equal(id,'room')
     assert.deepEqual({...n,small:s.small},s)
    }
    if(n.hall===h+1){
     assert.equal(n.small,s.small)
     assert.deepEqual(poses(n)[id],h===7?poses(old).room:poses(s)[id],halls[h]+' 交接搬動了旅人')
     assert.ok(area(bridges(n),id).has('room'))
     if(h<4)for(const k of ['lever','catch','mark'])assert.equal(n[k],s[k])
     wins.add(node)
    }else add(n,id).incoming.push(node)
   }
  }
 }
 for(const node of wins)for(const prev of node.incoming)wins.add(prev)
 assert.equal(wins.size,states.size,halls[h])
 assert.ok(states.size>=30)
 console.log(halls[h],states.size,'個可達狀態')
 shortest(h)
}
assert.throws(()=>hallFields({...entry,lever:8},'room',true))
assert.throws(()=>hallFields(old,'seal',true))
assert.deepEqual(state,{...entry,...hallStart(8)})
assert.deepEqual(path(bridges(state),'room','out'),['room','out'])
console.log(samples.length+' 個側廊狀態，全數可解')

// 曲柄按鈕、讀數與真正能移動的方向必須相同，尤其是翻面和軌端。
const {railPull}=await import('../src/shuangqiongView.js')
const {readings,outcome}=await import('../src/guide.js')
for(const inside of [0,1])for(const hook of [0,1,2])for(const rail of [0,1,2]){
 const s={...entry,hall:0,inside,hook,rail,shutter:0}
 const next=options(s,'room')[0].next
 const pull=next?hook?'拉向第'+(next.rail+1)+'格':'原地轉動':'已到軌端'
 assert.equal(railPull(s),pull)
 if(hook)assert.ok(readings(s).house.includes(pull))
 for(const action of options(s,'key'))assert.equal(outcome(s,'key',action).short,railPull(action.next))
}
