// Actual commands from the solver's valid stations. Capture the same local
// view on both builds, without changing any camera code in the game.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {install,load,ready,compose,resize} from './runtime.mjs'
import {initial,options,search,flow,bridges,path} from '../src/instrument.js'
import {activeSignals,knownSignals} from '../src/signals.js'
install()
const {ui}=await load('interface.js'),{g}=ui,{ren}=await load('world.js')
await ready()
g.city.root.traverse(o=>{if(o.isMesh)assert(!o.geometry.attributes.position.array.some(Number.isNaN),'invalid mesh')})
const output=process.env.SIGNAL_GALLERY
if(output)mkdirSync(output,{recursive:true})
const tick=n=>{while(n--)g.step(1/30)}
async function shot(name){
 if(!output)return
 const w=390,h=844
 resize(w,h);ren.setPixelRatio(1);ren.setSize(w,h,false)
 g.city.detail(true,g.foot);g.photo(true);ui.refresh();ui.pins()
 await (await compose(ui.paint().svg)).jpeg({quality:91}).toFile(output+'/'+name+'.jpg')
}
const main=search(initial,'a').list
function checkpoint(stop){
 let at='a',s=initial,visited=new Set([at]),stack=[]
 for(const [id,k] of main){
  for(const i of path(bridges(s),at,id))visited.add(i)
  if(stop(s,id,k))return {at:id,s,count:stack.length,stack,visited:[...visited],mem:[]}
  stack.push({s,at:id,count:stack.length});s=options(s,id)[k].next;at=id
 }
 throw Error('no reachable checkpoint')
}
function loadSave(d){
 g.saved=structuredClone(d);ui.start()
 g.prefs.reduce=true
 tick(80)
}
function act(k){
 assert(g.command(k))
 for(let i=0;g.anim||g.pending;i++){assert(i<500);tick(1)}
 tick(22)
}
function check(key){
 if(process.env.SIGNAL_BASELINE)return
 assert.equal(g.reply?.key,key)
 if(key)assert(g.saved.signals.includes(key))
}
loadSave(checkpoint((s,id)=>id==='o'&&s.claw&&s.roll===1))
act(1);check('court');await shot('court')
g.undo();act(1);check(undefined)
loadSave(checkpoint((s,id)=>id==='j'))
act(0);check('pipe');await shot('pipe')
const charged=structuredClone(g.saved)
loadSave(charged);check(undefined)
g.undo();act(0);check(undefined)
loadSave(checkpoint((s,id)=>id==='x'))
act(0);check(undefined)
assert(g.s.gate&&!flow(g.s).power&&!activeSignals(g.s,'x').mill)
const dry={...g.saved,at:'k'}
loadSave(dry);act(0);check('mill')
assert(flow(g.s).power)
await shot('mill')
g.undo();assert(!flow(g.s).power);act(0);check(undefined)
loadSave(checkpoint((s,id)=>id==='bolt'))
act(0);check('window');await shot('window')
assert(knownSignals(g.saved).includes('mill'))
const home=checkpoint((s,id)=>id==='a')
loadSave({...home,at:'o'})
assert(path(g.edges,'o','a'))
g.cross('a');check('home')
loadSave(home)
assert.equal(g.memories.length,0);await shot('home')
act(0)
loadSave(checkpoint((s,id)=>id==='o'&&s.sun))
act(1);check('dawn')
const summit={...g.saved,at:'end'}
loadSave(summit)
assert(g.ending>0&&!g.won);check(undefined)
await shot('dawn')
tick(330);assert(g.won)
if(!process.env.SIGNAL_BASELINE){
 g.prefs.reduce=false
 g.saved={...summit,won:false};ui.start();tick(22)
 assert(g.ending>0)
 g.city.root.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
}
ui.start(true)
if(!process.env.SIGNAL_BASELINE)assert.deepEqual(g.signals,[])
console.log('Signals passed: court, pipe, dry gate, mill, east window, bridge, dawn, undo and reload')
