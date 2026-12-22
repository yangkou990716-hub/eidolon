import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as world from '../src/instrument.js'
import {ground,locate,pierRadius} from '../src/support.js'
import {sampleReach,replayWitnesses} from '../tools/reach-volume.mjs'

// Analytic floor under the actual support rule. Enumerate only the 2-D
// disk here and multiply by the independently known 3 complete Y levels.
const p=(id,y)=>({id,x:0,y,z:0,r:0,a:0})
const fixture={a:p('a',0),b:p('b',5)}
const nodes={a:{userData:{solids:[]}},b:{userData:{solids:[]}}}
const floors=ground(fixture,[],nodes,{})
const shape=(id)=>({type:'pier',f:floors[id],floors,cellid:id,regions:new Set([id])})
const radius=pierRadius('a')-.42-.02-Math.SQRT2*.25
let circle=0
for(let i=-20;i<20;i++)for(let k=-20;k<20;k++)
 if(Math.hypot((i+.5)*.5,(k+.5)*.5)<=radius)circle++
const single=sampleReach({collected:{shapes:[shape('a')]},locate})
assert.equal(single.uniqueVoxels,circle*3)
const double=sampleReach({collected:{shapes:[shape('a'),shape('a'),shape('b')]},locate})
assert.equal(double.uniqueVoxels,single.uniqueVoxels*2)
const solidAt=(_x,y)=>y>=5
assert.equal(sampleReach({collected:{shapes:[shape('a'),shape('b')]},locate,solidAt}).uniqueVoxels,single.uniqueVoxels)

const proof=JSON.parse(readFileSync('results/r04-reach-baseline.json','utf8'))
for(let [target,trace] of Object.entries(proof.traces)){
 let s=world.journeyStart,at='a'
 for(let [id,index,access] of trace){
  if(index==null){assert.ok(world.area(world.bridges(s),at).has(id));at=id;continue}
  assert.ok(world.area(world.bridges(s),at).has(id),target+':'+id)
  const opt=world.options(s,id,access)[index]
  assert.ok(opt?.next,target+':'+id+'/'+index)
  s=opt.next;at=id
 }
 assert.ok(world.area(world.bridges(s),at).has(target),target)
}
for(let row of proof.rows){
 assert.equal(Object.values(row.layers).reduce((sum,l)=>sum+l.voxels,0),row.uniqueVoxels,'vertical strata double counted')
 assert.equal(+(row.uniqueVoxels*row.voxel**3).toFixed(4),row.volume)
}
const forecast=world.search(world.journeyStart,'a').list
const base=forecast.slice(0,8)
const witness={version:1,routes:[{id:'first',steps:base.slice(0,3)},{id:'second',from:'first',steps:base.slice(3)}]}
const frames=[...replayWitnesses(world,witness)]
assert.equal(frames.at(-1).n,8)
assert.ok(Object.hasOwn(frames.at(-1),'edges'))
for(const routes of [
 [{id:'teleport',steps:[['room']]}],
 [{id:'standalone-snapshot',from:'unknown',steps:[]}],
 [{id:'bad-index',steps:[[base[0][0],99]]}],
 [{id:'bad-access',steps:[[base[0][0],0,'unknown']]}]
]) assert.throws(()=>[...replayWitnesses(world,{version:1,routes})])
console.log('見證相依路線、拒絕無法步行、非法動作與任意快照通過。')
console.log('獨立圓面×高度層、重疊去重、同 XZ 不同 Y 兩層、淨空排除與 40 站按規則重播通過。')
