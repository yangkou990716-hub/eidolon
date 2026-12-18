import assert from 'node:assert/strict'
import {initial,demands,options} from '../src/instrument.js'
import {alignment} from '../src/alignment.js'
import {readings,coupling,wheels} from '../src/guide.js'

// #26: a star's missing parts come from the same state that demands() reads.
// Every mix of the fields that feed the six stars must agree with it.
const fields={gate:[0,1],valve:[0,1],slide:[0,1],shutter:[0,1],house:[0,1,2,3],inside:[0,1],rail:[0,1,2],
 link:[0,1],return:[0,1],lift:[0,1,2],orbit:[0,1,2,3],flip:[0,1],gear:[0,1],wheel:[0,1,2,3]}
const keys=Object.keys(fields)
let count=0
const walk=(i,s)=>{
 if(i===keys.length){
  const rows=alignment(s),wants=demands(s)
  rows.forEach((row,k)=>{
   assert.equal(row.ok,!!wants[k][1])
   assert.equal(row.missing.length===0,row.ok,row.star+' '+JSON.stringify(s))
   for(const part of row.missing)assert(row.target.split('、').includes(part))
  })
  count++
  return
 }
 for(const value of fields[keys[i]])walk(i+1,{...s,[keys[i]]:value})
}
walk(0,{...initial,link:1})
// The moon star names the half that is still off.
const docked={...initial,link:1,gear:1,orbit:1}
assert.deepEqual(alignment(docked)[4].missing,['月舟在南倒面'])
assert.deepEqual(alignment({...initial,link:1,gear:0})[4].missing,['輪軸咬合'])

// #24: readouts use the names of the buttons that change each part.
const labels=s=>Object.values(options(s,'l')).map(a=>a.label).join(' ')
assert.match(labels({...initial,roll:2,claw:1,orbit:3}),/分離輪軸/)
assert.equal(coupling({...initial,gear:1}),'輪軸咬合 · 同向')
assert.equal(coupling({...initial,gear:0}),'輪軸分離')
assert.match(wheels({...initial,gear:1,reverse:1}).coupling,/輪軸咬合.*逆齒/)
const moon=readings({...initial,gear:0,wheel:3,water:2}).moon
assert.match(moon,/輪軸分離/);assert.match(moon,/水斗在空心軸/);assert.match(moon,/空心軸已充水/)
assert.doesNotMatch(moon,/分軸|水斗 [下泉頂軸]/)
const garden=readings({...initial,valve:1,slide:0,siphon:1}).garden
assert.match(garden,/水流向北渠/);assert.match(garden,/渡槽在南/);assert.match(garden,/槽底下層/)
const house=readings({...initial,house:3,inside:1,rail:2,hook:1}).house
assert.match(house,/東牆、朝外、軌道第 3 格/);assert.match(house,/直繞/)
assert.doesNotMatch(house,/東壁/)
console.log('Unified mechanism names and '+count+' star-chart states passed')
