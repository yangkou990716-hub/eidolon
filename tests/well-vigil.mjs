// Component tests ONLY. Integrated route and walkability are separately checked
// once the district is installed. These fixtures are not a normal entry test.
import assert from 'node:assert/strict'
import {install,load,ready} from './runtime.mjs'
import {buildWellVigil} from '../src/wellVigil.js'
install()
const {T,v,group,Batch}=await load('world.js')
await ready()
const root=new T.Group(),stations={echoSill:[53,10,-60],echoGauge:[75,22,-78],echoRest:[91,22,-91],echoExit:[111,22,-91],j:[36,10,-60]}
const nodes=Object.fromEntries(Object.entries(stations).map(([id,p])=>[id,group(root,...p)]))
const layer=buildWellVigil({root,Batch,group,nodes}),g={visited:['j'],live:true,pos:v(...stations.echoSill),at:'echoSill',prefs:{reduce:true}}
let t=0
const s={study:1,water:2,echoLatch:0},tick=()=>layer.update({s,t:t+=1/60,g})
assert.equal(tick().id,'entry')
assert(!layer.parts.dents.visible)
g.at='echoGauge';g.pos.set(...stations.echoGauge);assert.equal(tick().id,'gauge')
g.at='echoRest';g.pos.set(...stations.echoRest);assert.equal(tick().id,'rest')
for(let j=0;j<140;j++)tick()
assert(!layer.status().walked);assert(!layer.parts.dents.visible)
s.echoLatch=1
let d=0,samples=0
while(!layer.status().arrived){
 tick();const m=layer.parts.person.position
 assert(m.x>=91&&m.x<=112.081&&m.z>=-90.01&&m.z<=-89.99)
 assert(Math.abs(m.y-22.15)<1e-5)
 const pos=layer.status().walked
 assert(pos-d<=1.44/60+1e-6);d=pos;samples++
 assert(samples<1000)
}
g.pos.set(...stations.echoExit);assert(!layer.parts.dents.visible);let reply
for(let j=0;j<108;j++)reply=tick()||reply
assert.equal(reply.id,'clear');assert.equal(layer.status().strokes,2)
assert(layer.parts.dents.visible)
g.pos.set(...stations.j);assert.equal(tick().id,'home')
assert.equal(tick(),null)
s.echoLatch=0;tick()
assert(!layer.parts.dents.visible&&!layer.status().walked)
const g2={...g,at:'echoExit',visited:['j','echoExit']};s.echoLatch=1
layer.update({s,t:t+.02,g:g2})
assert.deepEqual(layer.status(),{walked:0,arrived:false,strokes:0})
assert(!layer.parts.dents.visible)
for(let k=0;k<60;k++)layer.update({s,t:t+=.02,g:{...g2,live:false}})
assert(!layer.status().walked)
for(let k=0;k<737;k++)layer.update({s,t:t+=.02,g:g2})
assert(layer.status().arrived&&!layer.status().strokes)
for(let k=0;k<100;k++)layer.update({s,t:t+=.02,g:{...g2,live:false}})
assert(!layer.parts.dents.visible)
for(let k=0;k<24;k++)layer.update({s,t:t+=.02,g:g2})
assert.equal(layer.status().strokes,1)
for(let k=0;k<68;k++)layer.update({s,t:t+=.02,g:g2})
assert.equal(layer.status().strokes,2)
// A finished journey may persist; an early player visit never fabricates the stamp.
let saves=0
const owner={...g2,visited:['j'],journalMarks:[],save:()=>saves++}
let at=t+2.1
for(let k=0;k<80;k++)layer.update({s:{...s,water:0},t:at+=.02,g:owner})
assert.deepEqual(layer.status(),{walked:0,arrived:false,strokes:0})
for(let k=0;k<900;k++)layer.update({s,t:at+=.02,g:owner})
assert.deepEqual(owner.journalMarks,['echoCourierStamp']);assert.equal(saves,1)
layer.update({s,t:at+=.02,g:{...owner,visited:['j','echoRest']}})
assert.deepEqual(layer.status(),{walked:21.08,arrived:true,strokes:2})
assert.equal(saves,1);assert(layer.parts.dents.visible)
layer.update({s:{...s,water:0},t:at+=.02,g:owner})
assert(layer.parts.dents.visible&&!layer.parts.person.visible)
root.updateMatrixWorld(true);root.traverse(o=>{assert(o.matrixWorld.elements.every(Number.isFinite));if(o.geometry)assert([...o.geometry.attributes.position.array].every(Number.isFinite))})
console.log(JSON.stringify({method:'native SDK component fixture, not browser / not integrated',samples,distance:d,seconds:samples/60,visibleNotes:5,rollback:true,restoredPlayerCannotForgeReceipt:true,pausesDoNotPost:true,onlyCompletedReceiptPersists:true,waterLossStopsAccess:true}))
