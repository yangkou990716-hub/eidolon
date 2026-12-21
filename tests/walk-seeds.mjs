// Reachable main-journey walking sockets. Puzzle operations are used only to seed legitimate snapshots.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {journeyStart,initial,area,code,options,bridges,poses,sidePath,vessels} from '../src/instrument.js'
export function routes(){
 const found=new Map(),seen=new Set(),queue=[]
 function add(s,at){
  const p=poses(s),edges=bridges(s,p),reach=area(edges,at),key=code(s,reach)
  if(seen.has(key))return
  seen.add(key);queue.push({s,reach})
  if(s.mirror||s.small)return // interaction overlays, not free walking
  for(const [a,b,kind] of edges){
   // Exclude the optional three-vessel and companion shortcuts, not their mainline junctions.
   if(!reach.has(a)||[a,b].some(n=>['y','z',...sidePath].includes(n))||kind==='duet')continue
   // On the completed instrument only the exit route is playable before the ending trigger.
   if(s.final&&![a,b].every(n=>['o','w','c','end'].includes(n)))continue
   const pose=n=>[p[n].x,p[n].y,p[n].z,p[n].r%4,p[n].a%4].map(x=>+x.toFixed(5))
   const geometry=JSON.stringify([a,b,kind,pose(a),pose(b)])
   if(!found.has(geometry))found.set(geometry,{id:'route'+(found.size+1),a,b,kind,s})
  }
 }
 for(const origin of [journeyStart,initial])add(origin,'a')
 for(const {s,reach} of queue){
  if(s.final)continue
  for(const n of reach)if(!vessels.includes(n))
   for(const action of options(s,n,n==='turn'?'echo':'sight'))if(action.next)add(action.next,n)
 }
 const seeds=[...found.values()]
 for(const [a,b] of [['a','o'],['g','e'],['f','r'],['room','bolt'],['c','end']])
  assert(seeds.some(p=>p.a===a&&p.b===b),'missing '+a+'-'+b)
 return seeds
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const list=routes()
 console.log('可達端點組合',new Set(list.map(r=>r.a+'-'+r.b)).size,'路面姿態',list.length)
}

