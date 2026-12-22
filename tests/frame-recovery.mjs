import assert from 'node:assert/strict'
import {framePulse,bootRenderer,runFrames} from '../src/frame.js'
const pulse=framePulse(),step=1000/60
assert.equal(pulse.take(0),null)
let out
for(let f=1;f<60;f++)out=pulse.take(f*step)
assert.equal(out.fps,null)
// Previous multiplier saw 60 / (1 s play + 8 s pause) and lowered quality.
// The first visible callback is a fresh segment with no timing decision.
pulse.reset()
assert.equal(pulse.take(9000),null)
for(let f=1;f<114;f++)out=pulse.take(9000+f*step)
assert.equal(out.fps,null) // No downgrade in the partial new window.
pulse.reset()
pulse.take(0)
for(let f=1;f<130;f++){
 out=pulse.take(f*step)
 if(out?.fps!=null)break
}
assert.ok(Math.abs(out.fps-60)<.01)
assert.equal(pulse.take(50_000),null) // Browser suspension with no visibility event.
let flags={},frames=[],phase=0,lost=0,restored=0
const replacement={tag:'fresh canvas'}
const canvas={addEventListener:(k,f)=>flags[k]=f,getContext:()=>({}),cloneNode:()=>replacement,replaceWith(c){this.replaced=c}}
const warning=console.warn;console.warn=()=>{}
try{
 const r=await bootRenderer(canvas,class{constructor(){throw Error('simulated driver failure')}},async c=>({soft:true,target:c}))
 assert.ok(r.soft)
 assert.strictEqual(r.target,replacement)
 assert.strictEqual(canvas.replaced,replacement)
 const bare={getContext:()=>null}
 assert.strictEqual(await bootRenderer(bare,null,c=>c),bare)
}finally{console.warn=warning}
const msg={textContent:'原本的錯誤復原提示',hidden:true}
globalThis.document={getElementById:k=>k==='view'?canvas:msg}
globalThis.requestAnimationFrame=fn=>frames.push(fn)
runFrames(()=>phase++,{onLoss(){lost++},onRestore(){restored++}})
frames.shift()(0)
let prevented=false
flags.webglcontextlost({preventDefault(){prevented=true}})
assert.ok(prevented&&!msg.hidden)
for(let i=0;i<10;i++)frames.shift()(100+i*16)
assert.equal(phase,1)
assert.equal(lost,1)
flags.webglcontextrestored()
frames.shift()(400)
assert.equal(phase,2)
assert.equal(restored,1)
assert.equal(msg.textContent,'原本的錯誤復原提示')
assert.ok(msg.hidden)
console.log('60 Hz 分段計量、失去顯示時停模擬、恢復後再排幀、WebGL 初始化失敗轉 WASM 通過（模擬事件）。')
