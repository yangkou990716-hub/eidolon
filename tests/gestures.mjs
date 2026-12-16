// Exercise pointer events on the real map pane, including drags over labels.
import assert from 'node:assert/strict'
import {install,load,ready,$,resize,emit,tick} from './runtime.mjs'
import {forecast} from '../src/navigation.js'
import {initial} from '../src/instrument.js'
install()
const {ui}=await load('interface.js'),{g}=ui
await ready()
ui.start(true)
const pane=$('mapPane')
const saved=()=>JSON.stringify([g.snapshot(),g.pos,g.stack,localStorage.getItem('eidolon.infinite.3')])
let runs=0
for(const [w,h,type] of [[390,844,'touch'],[844,390,'touch'],[1366,768,'mouse']]){
 resize(w,h)
 for(const mode of [0,1,2]){
  g.resetTo({at:'o',s:{...initial},count:0})
  Object.assign(g.prefs,{mode,reduce:mode===2})
  for(const preview of [null,...(mode===2?[]:[forecast(g.s,'o',1)])]){
   const before=saved()
   ui.openMap(0,null,preview)
   const s=ui.sheet
   assert($('mapKeys').children.some(b=>b['aria-label']==='回正'))
   assert(s.buttons.every(([, , ,width,height])=>width>=44&&height>=44))
   assert(!s.buttons.some(([k])=>k==='walk'||preview&&k==='obj'))
   const send=(name,id,x,y)=>pane['onpointer'+name]({pointerType:type,pointerId:id,clientX:x,clientY:y,target:pane})
   const label=()=>s.labels.find(([,x,y])=>!s.buttons.some(([,a,b,c,d])=>x>=a&&x<a+c&&y>=b&&y<b+d))
   assert(label(),'missing label '+[w,h,mode,preview?.label])
   const [,x,y]=label(),scale=s.scale
   send('down',1,x,y);send('move',1,x+3,y+2)
   assert.equal(s.yaw,-.53)
   send('move',1,x+64,y+30);send('up',1,x+64,y+30)
   assert(s.yaw<-.53&&s.pitch>.63)
   assert.equal(s.scale,scale)
   assert.equal(s.selected,null)
   if(type==='touch'){
    send('down',1,100,140);send('down',2,200,140)
    send('move',2,260,140);send('up',2,260,140)
    assert(Math.abs(s.zoom-1.6)<1e-6)
    const {yaw,pitch,dx,dy,zoom}=s
    send('move',1,101,141);send('up',1,101,141)
    assert(Math.abs(s.yaw-yaw)<.01&&Math.abs(s.pitch-pitch)<.01)
    assert.deepEqual([s.dx,s.dy,s.zoom],[dx,dy,zoom])
    assert.equal(s.selected,null)
   }else{
    pane.onwheel({clientX:x,clientY:y,deltaY:-100,preventDefault(){}})
    assert(s.zoom>1)
   }
   ui.mapCommand('pan')
   assert($('mapKeys').children.some(b=>b['aria-label']==='平移'&&b['aria-pressed']==='true'))
   const dx=s.dx
   send('down',4,x,y);send('move',4,x+27,y);send('up',4,x+27,y)
   assert(Math.abs(s.dx-dx-27)<1e-6)
   emit('keydown','KeyR')
   tick(performance.now()+300)
   assert.deepEqual([s.zoom,s.dx,s.dy,s.yaw,s.pitch,s.pan,s.pivot],[1,0,0,-.53,.63,false,null])
   const [id,a,b]=label()
   send('down',5,a,b);send('cancel',5,a,b);send('up',5,a,b)
   assert.equal(s.selected,null)
   send('down',6,a,b);send('up',6,a+1,b)
   assert.equal(s.selected,preview?null:id)
   if(!preview)ui.mapCommand('obj')
   ui.closeMap()
   assert.equal(g.route.length,0)
   assert.equal(before,saved())
   runs++
  }
 }
}
console.log('Map drag, pinch, pan, cancel, home and tap scenarios',runs)
