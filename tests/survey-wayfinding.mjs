// Production Chapter III menu, HUD and map callbacks, deterministic CPU/Mesa-free image fixtures.
// Not a phone or browser performance measurement. BASELINE=1 permits the original implementation.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {install,load,ready,resize,compose,sharp,$} from './runtime.mjs'
const baseline=process.env.BASELINE==='1',out=process.env.SHOTS
if(out)fs.mkdirSync(out,{recursive:true})
install()
const {ui}=await load('interface.js'),{ren}=await load('world.js'),{initial,bridges,area,poses}=await load('instrument.js'),{plan}=await load('navigation.js'),{chartClick}=await load('chart.js')
const {g}=ui
await ready();ui.start(true)
const panels=[],viewports=[[390,844],[844,390],[320,568]]
function place(w,h,at,s,visited){
 resize(w,h);ren.setPixelRatio(1);ren.setSize(w,h,false)
 g.resetTo({at,s:{...initial,...s},count:3})
 g.visited=[...new Set([...visited,at])];g.prefs.track=false;g.prefs.mode=2;g.prefs.reduce=true
 g.yaw=g.cy=-.35;g.time=8;g.intro=0;g.manual=true;g.keys={};g.stick=[0,0];g.route=[];g.pending=null
 ui.say('',0);for(let i=0;i<12;i++)g.step(.05);ui.refresh();ui.pins()
}
const snap=async(name,svg,w,h,world)=>{
 if(!out)return
 if(world){g.photo(true);await (await compose(svg,w,h)).jpeg({quality:91}).toFile(out+'/'+name+'.jpg')}
 else await sharp(Buffer.from(svg)).png().toFile(out+'/'+name+'.png')
}
for(const [W,H] of viewports){
 const sig=W+'x'+H
 place(W,H,'w',{roll:1},['a','o','w','c'])
 const d=ui.paint();await snap(sig+'-hud',d.svg,W,H,true)
 const active=d.boxes.filter(([,x])=>x>=0)
 assert(active.some(([k])=>k==='map'))
 assert(active.filter(([k])=>['map','pause','track'].includes(k)).every(([k,x,y,w,h])=>w>=44&&h>=44&&x>=0&&y>=0&&x+w<=W&&y+h<=H))
 ui.openMap(0)
 const before=JSON.stringify(g.snapshot())
 let p=ui.sheet.points.find(([id])=>id==='c');assert(p,'physical c not shown')
 // Use the real map hit handler, not a direct selection or teleport.
 const id=chartClick(g,ui.sheet,p[1],p[2]);if(!baseline)assert.equal(id,'pin:c')
 ui.mapCommand(id);const secondary=id!=='pin:c';if(secondary)ui.mapCommand('pin:c');ui.mapCommand('floor')
 let svg=$('paper').innerHTML
 assert(!/undefined|NaN|Infinity/.test(svg));await snap(sig+'-survey',svg,W,H,false)
 const expected=plan(g,'c');assert.equal(expected.ok,true)
 const h=g.p.c.y-g.pos.y
 if(!baseline){
  assert(svg.includes('data-route-to="c"'));assert(svg.includes('data-level-bands'))
  assert(svg.includes('+'+Math.round(h)+' m'));assert(svg.includes(Math.round(expected.meters)+' m'))
  assert(!svg.includes('點此移動'))
 }
 assert.equal(JSON.stringify(g.snapshot()),before)
 assert.equal(g.route.length,0)
 panels.push({size:sig,at:g.at,target:'c',height:h,distanceM:expected.meters,clicked:id,hadToUseSecondarySelection:secondary,HUDTargets:active.length})
 ui.closeMap()
 place(W,H,'i',{garden:1},['i','door'])
 ui.openMap(1,'door');ui.mapCommand('floor');svg=$('paper').innerHTML
 assert(!bridges(g.s).some(([a,b])=>(a==='i'&&b==='door')||(b==='i'&&a==='door')))
 if(!baseline)assert(svg.includes('data-route-blocked="door"')&&!svg.includes('data-route-to="door"'))
 await snap(sig+'-gap',svg,W,H,false);ui.closeMap()
}
console.log(JSON.stringify({baseline,method:'Node CPU scene, actual map/hud handlers; not Safari',panels},null,2))
