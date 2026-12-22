import assert from 'node:assert/strict'
import {canVisitEchoNotch,echoNotchFields,echoNotchMeasure,echoNotchLockValid,echoNotchOps,putEchoNotch,echoNotchEdges} from '../src/echo-notch-rules.js'
const base={...echoNotchFields,study:1,water:2,echoLatch:1}
const commands=(s,id)=>{
 let a=[];echoNotchOps(s,id,(label,next,kind,blocked,dir)=>a.push({label,next:blocked?null:{...s,...next},kind,blocked,dir}));return a
}
const on=s=>{let d=[];echoNotchEdges(s,(i,j,y)=>{if(y)d.push(i+'/'+j)});return d}
const x=s=>{let p={};putEchoNotch(s,(id,x,y,z,r=0)=>p[id]=[x,y,z,r]);return p}
assert(canVisitEchoNotch(base))
assert(!canVisitEchoNotch({...base,echoLatch:0}))
assert(!canVisitEchoNotch({...base,water:0}))
assert.equal(commands(base,'echoToe')[2].next,null)
assert(!on(base).includes('echoToe/echoFootSocket'))
assert(!on(base).includes('echoPivot/echoWall'))
const fakeFloor={...base,echoShunt:1,echoLead:0},fakeWall={...base,echoFace:1,echoShunt:2,echoLead:1}
for(const bad of [fakeFloor,fakeWall])assert(!echoNotchLockValid(bad))
assert(!on(fakeFloor).includes('echoToe/echoFootSocket'))
assert(!on(fakeWall).includes('echoWall/echoSideSocket'))
assert(echoNotchMeasure(base).peak>1.6)
let step=commands(base,'echoToe')[1].next
assert(echoNotchMeasure(step).peak>.95)
step=commands(step,'echoToe')[1].next
assert(echoNotchMeasure(step).peak<.071)
step=commands(step,'echoToe')[2].next
assert(on(step).includes('echoToe/echoFootSocket'))
assert(!on(step).includes('echoWall/echoSideSocket'))
assert.equal(x(step).echoFootSocket[1],22)
const wall=commands(base,'echoPivot')[0].next
assert.equal(x(wall).echoPivot[3],1)
assert(on(wall).includes('echoPivot/echoWall'))
assert(!on(wall).includes('echoExit/echoPivot'))
assert(echoNotchMeasure(wall).peak<.071)
const back=commands(wall,'echoWall')[2].next
assert(on(back).includes('echoWall/echoSideSocket'))
assert.equal(x(back).echoSideSocket[1],36)
assert(!on(commands(back,'echoPivot')[0].next).includes('echoWall/echoSideSocket'))
assert(on(commands(back,'echoPivot')[0].next).includes('echoExit/echoPivot'))
assert(echoNotchLockValid(commands(back,'echoPivot')[0].next),'real stored latch may wait on the other gravity face')
console.log('Notch experiment, standalone rules only: horizontal delay 2 notches or direct wall route, reversibility and spatial gate guards.')
