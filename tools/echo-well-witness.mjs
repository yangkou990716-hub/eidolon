// Produce replay instructions, never a trusted replacement save or coordinates.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {load} from '../tests/runtime.mjs'
import {replayWitnesses} from './reach-volume.mjs'
const world=await load('instrument.js')
assert.ok(Object.hasOwn(world.names,'echoSill'),'The echo well source is not in this checkout')
const quest=world.search(world.journeyStart,'a',(s,area)=>s.water===2&&area.has('j')).list
assert.ok(quest)
const prefix={id:'water-at-hollow-shaft',steps:[...quest,['j']]}
let manifest={version:1,routes:[prefix]}
const previous=[...replayWitnesses(world,manifest)].at(-1)
function branch(id,sequence){
 let {s}=previous
 const steps=sequence.map(([station,kind])=>{
  if(!kind)return [station]
  const choices=world.options(s,station),i=choices.findIndex(v=>v.kind===kind&&v.next)
  assert.ok(i>=0,station+' '+kind)
  s=choices[i].next
  return [station,i]
 })
 manifest.routes.push({id,from:prefix.id,steps})
}
branch('low-note-carrier',[['echoSill'],['echoFork','echo-low'],['echoLift','echo-lift'],['echoBank'],['echoGauge','echo-catch'],['echoRest'],['echoExit']])
branch('high-note-stairs',[['echoSill'],['echoFork','echo-high'],['echoGauge','echo-catch'],['echoRest'],['echoExit']])
const verified=[...replayWitnesses(world,manifest)]
assert.ok(verified.some(f=>f.at==='echoExit'&&f.s.echoLatch&&f.s.echoDeck===1))
assert.ok(verified.some(f=>f.at==='echoExit'&&f.s.echoLatch&&f.s.echoDeck===0))
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(manifest,null,2)+'\n')
else console.log(JSON.stringify(manifest,null,2))
