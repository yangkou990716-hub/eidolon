import assert from 'node:assert/strict'
import {install,load,ready,$,tick} from './runtime.mjs'
import {journeyStart,options,search} from '../src/instrument.js'
install()
let writes=0
class Param{
 set value(v){assert(Number.isFinite(v),'non-finite AudioParam');writes++}
 setValueAtTime(v,t){this.value=v;assert(Number.isFinite(t))}
 exponentialRampToValueAtTime(v,t){assert(v>0);this.setValueAtTime(v,t)}
 setTargetAtTime(v,t){this.setValueAtTime(v,t)}
}
const node=()=>({
 connect(){},disconnect(){},start(){},stop(){},
 frequency:new Param(),gain:new Param(),pan:new Param(),Q:new Param()
})
globalThis.AudioContext=class{
 currentTime=1;sampleRate=8000;destination=node()
 createOscillator=node;createGain=node;createBufferSource=node
 createConvolver=node;createBiquadFilter=node;createDynamicsCompressor=node;createStereoPanner=node
 createBuffer(channels,n){return {getChannelData:()=>new Float32Array(n)}}
 resume(){} suspend(){}
}
const sound=await load('echo.js')
sound.start()
assert(writes>0,'audio context was not started')
for(const kind of 'slide lift screw leaf orbit wheel vault swing balance hinge final link duet house pour switch reflection model'.split(' ')){
 const before=writes
 sound.coupling(kind,.3,2)
 assert(writes>before,kind+' made no sound')
}
const before=writes
sound.coupling('new-mechanism',0,2)
sound.coupling('switch',NaN,2)
sound.coupling('model',0,Infinity)
assert.equal(writes,before)
const {ui}=await load('interface.js'),{g}=ui
await ready()
ui.start(true)
let s=journeyStart
const played=new Set()
for(const [id,index] of search(s,'a').list){
 const {kind,next}=options(s,id)[index]
 if(['switch','reflection','model'].includes(kind)){
  g.resetTo({s,at:id,count:5})
  assert(g.command(index))
  while(g.anim)g.step(.1)
  assert.deepEqual(g.s,next)
  played.add(kind)
 }
 s=next
}
assert.equal(played.size,3)
// Consume each callback once so a missing re-schedule will actually fail.
const callbacks=[]
globalThis.requestAnimationFrame=cb=>callbacks.push(cb)
const log=console.error,errors=[]
console.error=(...args)=>errors.push(args)
try{
 $('msg').hidden=true
 const step=g.step.bind(g)
 g.step=()=>{throw Error('simulated bad frame')}
 tick(200)
 assert.equal(callbacks.length,1)
 g.step=step
 g.photo=()=>{}
 const time=g.time
 callbacks.shift()(240)
 assert(g.time>time&&$('msg').hidden)
 g.step=()=>{throw Error('persistent renderer failure')}
 for(let i=1;i<=3;i++){
  callbacks.shift()(240+40*i)
  assert.equal($('msg').hidden,i<3)
 }
 assert.equal(callbacks.length,0)
 assert.equal(errors.length,4)
 assert(!String($('msg').textContent).includes('renderer'))
}finally{console.error=log}
console.log('Web Audio parameters, three workshop commands and frame recovery passed')
