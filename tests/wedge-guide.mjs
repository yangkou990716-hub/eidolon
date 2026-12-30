import assert from 'node:assert/strict'
import {journeyStart,area,path} from '../src/instrument.js'
import {isWedge} from '../src/wedge-zone-rules.js'
import {wedgeGraph as graph} from '../src/wedge.js'
import {wedgeHint} from '../src/wedgeHints.js'
import {wedgeRead} from '../src/wedgeGuide.js'

const queue=[[{...journeyStart,link:1},'wedgeSill']],states=new Set()
let total=0
for(const [s,at] of queue){
 const edges=graph.bridges(s),reach=area(edges,at),key=graph.code(s,reach)
 if(states.has(key))continue
 states.add(key)
 for(const i of reach){
  if(!isWedge(i))continue
  const {lines,id,index}=wedgeHint(s,i)
  assert(path(edges,i,id))
  assert.equal(lines.length,4)
  assert(!/undefined|NaN/.test(lines.join(' ')+wedgeRead(s,i)))
  if(id==='hub')assert.equal(s.wedgeStage,10)
  else{
   const action=graph.options(s,id)[index]
   assert(action.next&&lines[3].includes(action.label))
  }
  for(const action of graph.options(s,i))if(action.next)queue.push([action.next,i])
  total++
 }
}
assert.equal(states.size,526)
console.log(states.size,'態，逐站核對',total,'個提示落點')
