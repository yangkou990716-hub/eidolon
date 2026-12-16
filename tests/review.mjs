// Render the same manual-input timeline against a supplied old or current tree.
// Use the unmodified III.2.1 release as SRC for "before" (see the PR notes).
import {install,load,ready,emit,resize,compose,sharp,$} from './runtime.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.env.OUTPUT||'../qa/review'
mkdirSync(out,{recursive:true})
install()
const {ui}=await load('interface.js'),{ren}=await load('world.js'),{initial}=await load('instrument.js')
await ready()
const {g}=ui
ui.start(true)
function place(w,h){
 resize(w,h);ren.setPixelRatio(1);ren.setSize(w,h,false)
 g.resetTo({at:'c',count:1,s:{...initial,roll:1}})
 g.visited=['a','o','w','c'];g.stack=[];g.keys={}
 g.intro=0;g.manual=true;g.cy=g.yaw=Math.PI/2;g.cp=g.pitch=.74;g.cz=g.zoom=18
 for(let j=0;j<36;j++)g.step(1/12)
 ui.say('',0)
}
async function draw(file){
 g.city.detail(true,g.foot);g.photo(true);ui.refresh();ui.pins()
 await (await compose(ui.paint().svg)).jpeg({quality:89}).toFile(out+'/'+file+'.jpg')
}
for(let [w,h] of [[390,844],[844,390],[1366,768]]){
 place(w,h)
 // Start with the short bridge cached before engaging traction.
 emit('keydown','KeyQ');emit('keyup','KeyQ')
 while(g.anim)g.step(1/24)
 assert.equal(g.s.claw,1)
 g.manual=true;g.yaw=g.cy=Math.PI/2;g.pitch=g.cp=.78
 for(let j=0;j<48;j++)g.step(1/24)
 ui.say('',0)
 await draw(w+'-play')
 emit('keydown','Space')
 for(let j=0;j<50;j++)g.step(1/24)
 ui.say('',0)
 await draw(w+'-survey')
 ui.openMap()
 await sharp(Buffer.from($('paper').innerHTML)).jpeg({quality:92}).toFile(out+'/'+w+'-map.jpg')
 ui.closeMap()
 if(w===844){
  // Adjacent working docks and a disconnected dock on the same landing.
  g.resetTo({at:'g',count:12,s:{...initial,slide:1,lift:2}})
  g.visited=['t','g','m','s','f'];g.intro=0;g.manual=true;g.cy=g.yaw=.33
  emit('keydown','Space')
  for(let j=0;j<50;j++)g.step(1/24)
  ui.say('',0)
  await draw('844-gap')
 }
}
if(process.argv.includes('--film')){
 place(576,324)
 for(let j=0;j<96;j++){
  if(j===8){emit('keydown','KeyQ');emit('keyup','KeyQ')}
  if(j===37){
   // After the crane has settled, face back along the original wall.
   g.manual=true;g.yaw=Math.PI/2;g.pitch=.76
  }
  if(j===43)emit('keydown','KeyW')
  if(j===92)emit('keyup','KeyW')
  g.step(1/12)
  await draw(String(j).padStart(3,'0'))
 }
 assert.equal(g.at,'w')
}
