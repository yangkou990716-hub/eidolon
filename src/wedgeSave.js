import {area} from './instrument.js'
import {isWedge,wedgeFields,wedgeLimits} from './wedge-zone-rules.js'
import {wedgeOpen,wedgeGraph} from './wedge.js'

const keys=Object.keys(wedgeFields)
let legal
// Build once on the first regional save. A station is valid only on the
// component that was occupied when that configuration was reached.
function configurations(){
 const seen=new Set(),queue=[[{study:1,link:1,...wedgeFields},'wedgeSill']]
 for(const [s,at] of queue){
  const reach=area(wedgeGraph.bridges(s),at),key=wedgeGraph.code(s,reach)
  if(seen.has(key))continue
  seen.add(key)
  for(const id of reach)for(const a of wedgeGraph.options(s,id))
   if(a.next)queue.push([a.next,id])
 }
 return seen
}
export function normalizeWedge({s,at}){
 const inside=isWedge(at)
 if(!inside&&!keys.some(k=>Object.hasOwn(s,k)))return
 if(!s.study||!s.link||inside&&!wedgeOpen(s))throw Error('索廊入口未接通')
 for(const key of keys){
  if(!Object.hasOwn(s,key))s[key]=wedgeFields[key]
  if(!Number.isInteger(s[key])||s[key]<0||s[key]>wedgeLimits[key])throw Error('索廊刻度不合')
 }
 // The sun pin closes the entrance. Completed records still retain their
 // local mechanism positions for undo and the journey log.
 const local={...s,sun:0,final:0}
 const reach=area(wedgeGraph.bridges(local),inside?at:'hub')
 if(!(legal??=configurations()).has(wedgeGraph.code(s,reach)))throw Error('索廊落腳處沒有支撐')
}
export const wedgeSaveKeys=s=>Object.hasOwn(s,'wedgeStage')?keys:[]
