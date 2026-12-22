// Same scheduler run on a pre-change SRC checkout or the current interface.
// Renderer is intentionally idle: this test isolates the adaptation clock
// from GPU timing, scene load, and any mobile HUD or map styling.
import assert from 'node:assert/strict'
import {install,load,ready,tick,$} from './runtime.mjs'
let clock=0
Object.defineProperty(globalThis,'performance',{value:{now:()=>clock},configurable:true})
install(390,844)
const {ui}=await load('interface.js')
await ready()
ui.start(true)
ui.g.photo=()=>{}
ui.g.step=dt=>{ui.g.time+=dt}
for(let i=0;i<61;i++){clock=i*1000/60;tick(clock)}
const base=[$('view').width,$('view').height]
ui.openMap()
assert.ok(ui.paused)
clock+=8000;tick(clock)
ui.closeMap()
clock+=1000/60;tick(clock)
const resumed=[$('view').width,$('view').height]
console.log(JSON.stringify({hz:60,mapPauseMs:8000,base,resumed,canvasShrank:resumed[0]<base[0]}))
if(process.argv.includes('--baseline'))assert.ok(resumed[0]<base[0])
else assert.deepEqual(resumed,base)
