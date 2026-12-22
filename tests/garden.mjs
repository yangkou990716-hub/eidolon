import assert from 'node:assert/strict'
import {journeyStart,options,bridges,code,search,area,poses,path} from '../src/instrument.js'
import {gates,pools,gardenStart} from '../src/garden.js'

const shapes=new Set(),endings=new Set()
const start={...journeyStart,lift:2}
assert.equal(options({...start,pool:undefined},'s').length,0)
let s=options(start,'s')[0].next
for(let pool=1;pool<pools.length;pool++){
 assert.deepEqual(s,{...start,...gardenStart(pool)})
 const nodes=new Map(),wins=[]
 function visit(state,at){
  const reach=area(bridges(state),at),key=code(state,reach)
  if(!nodes.has(key)){
   const node={state,reach,incoming:[],distance:Infinity}
   nodes.set(key,node)
   if(state.bloom&&reach.has('s')){node.distance=0;wins.push(node)}
  }
  return nodes.get(key)
 }
 visit(s,'s')
 for(const node of nodes.values()){
  for(const id of node.reach)for(const {next} of options(node.state,id)){
   if(next.pool===pool)visit(next,id).incoming.push(node)
  }
 }
 for(const node of wins)for(const prev of node.incoming){
  if(prev.distance===Infinity){prev.distance=node.distance+1;wins.push(prev)}
 }
 assert.equal(nodes.size,wins.length,pools[pool]+' 有死路')
 assert(nodes.size>=30)
 const list=search(s,'s',u=>u.bloom).list,words=[],steps=[],errors=new Set()
 const tides=new Set()
 let at='s',longest=0,changed=false
 for(const [id,index] of list){
  const e=bridges(s),p=poses(s),via=path(e,at,id)
  let length=0
  for(let j=1;j<via.length;j++){
   const a=p[via[j-1]],b=p[via[j]]
   length+=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
  }
  longest=Math.max(longest,length)
  const commands=options(s,id),node=visit(s,id)
  if(pool===3&&id==='shade'){
   const high=s.rill>=2
   tides.add(high)
   assert.equal(commands[0].next.eddy,(s.eddy+(high?3:1))%4)
  }
  for(const alt of commands)if(visit(alt.next,id).distance>=node.distance)errors.add(id+alt.label)
  const {label,next}=commands[index]
  if(!next.bloom&&id!=='lotus'&&JSON.stringify(gates(s))!==JSON.stringify(gates(next)))changed=true
  if(pool===5&&id==='bank'&&!s.bud){
   assert.equal(poses(next).bank.r,2)
   assert(area(bridges(next),'bank').has('shade'))
   assert(!area(bridges(next),'bank').has('s'))
  }
  words.push(label);steps.push(id);s=next;at=id
 }
 if(pool===3)assert.deepEqual([...tides],[false,true])
 assert(changed&&steps.includes('bank')&&steps.includes('shade'),pools[pool])
 assert(errors.size>=2,pools[pool]+' 錯向不足')
 assert(longest/2<30)
 for(let j=3;j<words.length;j++)assert.notEqual(new Set(words.slice(j-3,j+1)).size,1)
 const shape=steps.map(id=>steps.indexOf(id)).join('')
 assert(!shapes.has(shape),pools[pool]);shapes.add(shape)
 endings.add(words.slice(-3).join())
 console.log(pools[pool],nodes.size,errors.size,longest.toFixed(1),words.join('→'))
 if(s.under){assert(area(bridges(s),at).has('lotus'));s=options(s,'lotus')[0].next;at='lotus'}
 assert(area(bridges(s),at).has('s'))
 s=options(s,'s')[0].next
}
assert.equal(endings.size,8)
assert(bridges(s).some(([a,b])=>a==='g'&&b==='s'))
