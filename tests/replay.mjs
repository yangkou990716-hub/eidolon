// Preserve the pre-court recording's fixed gestures and 4-action boarding time.
import {initial,workshop} from '../src/instrument.js'
// 連續錄製使用相同的 1/20 秒虛擬步進，多個進程各畫一部分影格。
import {install,load,ready,$,emit,sharp,compose,follow} from './runtime.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const W=1024,H=576,F=20,part=+(process.argv[2]||0),total=+(process.argv[3]||1)
const dry=process.argv.includes('dry'),folder=process.env.OUTPUT||'../qa/frames'
fs.mkdirSync(folder,{recursive:true})
install(W,H)
const {ui}=await load('interface.js'),{ren,cam}=await load('world.js'),{forecast,plan}=await load('navigation.js')
await ready()
const {g}=ui;ui.start(true,{...initial,...workshop})
ren.setPixelRatio(.78);ren.setSize(W,H,false)
let frame=0,cache,lastMap,trace=[]
const stamp=()=>trace.push([frame/F,g.at,g.count,g.route.join(''),g.anim?.label||'',!!ui.sheet])
async function pass(seconds,adjust){
 for(let j=0;j<Math.round(seconds*F);j++,frame++){
  if(adjust)adjust(j/(seconds*F))
  if(!ui.paused&&!g.preview){
   g.step(1/F)
   if(frame%5===0)g.city.detail(true,g.foot)
  }
  if(dry||frame%total!==part)continue
  let buf
  if(!ui.sheet){
   g.photo(frame%(3*total)<total)
   ui.refresh();ui.pins()
   const {svg}=ui.paint()
   let raw=$("view").getContext("2d").getImageData(0,0,$("view").width,$("view").height)
   let scene=sharp(Buffer.from(raw.data.buffer,raw.data.byteOffset,raw.data.length),{raw:{width:raw.width,height:raw.height,channels:4}}).resize(W,H,{fit:"fill"})
   if(g.observe)scene=scene.modulate({brightness:.65,saturation:.42})
   buf=await scene.composite([{input:Buffer.from(svg)}]).jpeg({quality:92}).toBuffer()
  }else{
   ui.redraw()
   let svg=$('paper').innerHTML
   if(lastMap!==svg){cache=await sharp(Buffer.from(svg)).jpeg({quality:95}).toBuffer();lastMap=svg}
   buf=cache
  }
  fs.writeFileSync(folder+'/'+String(frame).padStart(5,'0')+'.jpg',buf)
 }
 stamp()
}
function act(i){ui.command(i);assert(g.anim)}
function go(id){follow(g,id,plan)}
await pass(2.8)
await pass(1.6,u=>{g.yaw=.37*Math.sin(u*Math.PI);g.pitch=.51+.12*Math.sin(u*Math.PI)})
g.yaw=0;g.pitch=.51
ui.openMap()
await pass(1.5)
ui.mapCommand('select')
await pass(1.45)
ui.closeMap();go('o')
await pass(4.25);assert.equal(g.at,'o')
g.preview=forecast(g.s,'o',1);await pass(1.65)
ui.openMap(0,null,g.preview)
await pass(2.3,u=>ui.sheet.yaw=-.53+.71*u)
ui.closeMap();await pass(.65)
act(1);await pass(7.7)
ui.observe(true);await pass(2.35,u=>g.yaw=.18*Math.sin(Math.PI*u))
ui.observe(false);go('w');await pass(4)
go('c');await pass(3.75)
act(0);await pass(3.3)
ui.openMap(3);await pass(1.85,u=>ui.sheet.yaw=-.53+.41*u)
ui.mapCommand('mode0');ui.mapCommand('pin:b');await pass(2.15)
ui.closeMap();go('o');await pass(8.25);assert.equal(g.at,'o');assert(!g.route.length)
act(2);await pass(1.6);act(1);await pass(5)
go('n');await pass(10.25);assert.equal(g.at,'n');assert(!g.route.length)
if(part===0)console.log({frames:frame,seconds:frame/F,actions:g.count,trace})

