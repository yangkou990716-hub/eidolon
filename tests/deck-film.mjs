// Replay the real return via the courtyard. Capture only the final hook and walk.
// Run with SRC pointing at the base src/ for the left half of the comparison.
import {install,load,ready,emit,sharp,$} from './runtime.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'../qa/deck'
mkdirSync(dir,{recursive:true})
install(640,360)
const {ui}=await load('interface.js'),{ren}=await load('world.js'),{g}=ui
await ready()
ui.start(true)
ren.setPixelRatio(1);ren.setSize(640,360,false)
const key=(k,down)=>emit(down?'keydown':'keyup','Key'+k)
const tap=k=>{key(k,true);key(k,false)}
let frame=0
async function walk(seconds,button,record=false){
 if(button)key(button,true)
 for(let i=0;i<Math.round(seconds*30);i++){
  g.step(1/30)
  if(i%5===0)g.city.detail(true,g.foot)
  if(record&&i%2===0){
   g.photo(i%6===0)
   await sharp($('view').toBuffer('image/png')).jpeg({quality:92}).toFile(dir+'/'+String(frame++).padStart(4,'0')+'.jpg')
  }
 }
 if(button)key(button,false)
}
await walk(3.4,'W');await walk(.3)
tap('E');await walk(7)
g.undo();await walk(3.4,'S');assert.equal(g.at,'a')
await walk(3.5,'W');tap('E');await walk(7)
await walk(3.2,'W');await walk(2.7,'D');assert.equal(g.at,'c')
await walk(.6,null,true);tap('E');await walk(3,null,true)
const geometry=g.city.links.get('w-c-span').children[0].geometry
geometry.computeBoundingBox()
console.log('w-c deck after hook',geometry.boundingBox.max.z)
await walk(4.4,'A',true);assert.equal(g.at,'w')
console.log('Captured',frame,'frames, finished at',g.at)
