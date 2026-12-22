// Preserve the pre-court recording's fixed gestures and 4-action boarding time.
import {initial,workshop} from '../src/instrument.js'
// Fixed, imperfect gestures in a fresh portrait game. No checkpoint, path
// planner, camera override, or injection of the traveller's position.
import assert from 'node:assert/strict'
import {install,load,ready,$,emit} from './runtime.mjs'
import {recorder} from '../tools/field.js'
install(390,844)
const {ui}=await load('interface.js'),{g}=ui
await ready()
let hz,clock,run
function draw(){
 ui.refresh();ui.pins()
 return ui.paint()
}
function see(pattern){assert.match(draw().svg,pattern)}
function wait(seconds){
 for(let i=0;i<Math.round(seconds*hz);i++){
  g.step(1/hz)
  clock+=1000/hz
  run.frame(clock,g,'模擬','自動','直向','390 × 844')
  if(!g.anim)assert(g.locate(g.pos.clone()),'missing floor at '+g.at)
  if(!g.pending)assert.equal(g.route.length,0)
 }
}
const stick=$('stick')
function push(x,y,t){
 stick.onpointerdown({pointerId:1,clientX:54+x*36,clientY:innerHeight-64+y*36})
 wait(t)
}
function release(t=.25){stick.onlostpointercapture();wait(t)}
function walk(x,y,t){push(x,y,t);release()}
function tap(label,second=false){
 const {boxes}=draw(),buttons=$('dock').children
 const i=buttons.findIndex(b=>b.textContent.includes(label))
 assert(i>=0,'missing '+label+' at '+g.at)
 const b=buttons[i],[,left,top,w,h]=boxes.find(([key])=>key==='act'+i)
 b.getBoundingClientRect=()=>({left,top,right:left+w,bottom:top+h})
 const e={isPrimary:!second,pointerId:2,pointerType:'touch',clientX:left+w/2,clientY:top+h/2,timeStamp:clock}
 b.onpointerdown(e);b.onpointerup({...e,timeStamp:clock+75})
 if(!second)b.click()
 return b
}
function start(){
 clock=0;run=recorder(0)
 ui.start(true,{...initial,...workshop});wait(2)
 see(/推左下搖桿/)
}
const act=(label,seconds)=>{tap(label);wait(seconds);assert(!g.pending&&!g.anim,label)}
for(hz of [12,30,60]){
 start()
 push(0,-1,3)
 see(/按「翻轉」/)
 const button=tap('翻轉',true)
 assert(g.pending)
 const pending=g.pending
 button.click() // A browser may also deliver a compatibility click.
 assert.equal(g.pending,pending)
 wait(1);assert.equal(g.anim.duration,6.3)
 release(6.4)
 assert.equal(g.count,1)
 if(hz===12){
  act('翻轉',4);see(/轉回左牆/);act('轉回',4)
 }
 push(0,-1,2)
 see(/走到側廊的圓臺再轉彎/)
 wait(2);release()
 see(/轉向青色菱形/)
 assert(!('牽引栓' in run.report(clock).首次到達秒數))
 walk(1,0,3)
 see(/按「掛鉤」/)
 act('掛鉤',3)
 if(hz===60){
  act('脫鉤',4);see(/已脫鉤/)
  emit('keydown','KeyZ');emit('keyup','KeyZ');wait(.4)
  assert(g.s.claw)
 }
 walk(-1,0,5);walk(0,1,4)
 act('切換導軌',2)
 act('翻轉',6)
 push(0,-1,7.4)
 assert.equal(g.at,'n')
 see(/新手任務 7 \/ 7/);assert(!g.visited.includes('n'))
 assert(!('月舟' in run.report(clock).首次到達秒數),'midpoint counted as landing')
 wait(1.1);release()
 see(/離合臺在西側倒面/)
 if(hz===30){
  act('順行',4);act('翻舟',4);act('逆行',4);act('逆行',4)
  see(/西正面/);assert(!draw().svg.includes('可走到 · 離合臺'))
  act('翻舟',4)
 }else act('逆行',4)
 see(/可走到 · 離合臺/)
 $('track').click();assert.match($('menu').textContent,/看向離合臺/);ui.close()
 walk(0,-1,2.7);act('分離輪軸',3)
 see(/可走到 · 月舟/);walk(0,1,2.8)
 see(/西岸可直達東側正面/);act('越軸',7)
 see(/可走到 · 水斗輪/)
 walk(0,-1,2.7)
 assert(!draw().svg.includes('尚未接通'))
 act('順轉',4);walk(0,-1,2.7);act('裝水',3)
 see(/可走到 · 水斗輪/);walk(0,1,2.7)
 tap('順轉');wait(.25);see(/過不了頂端/)
 act('逆轉',4);act('逆轉',4);walk(0,-1,2.7);act('灌入空心軸',3)
 see(/可走到 · 水斗輪/);walk(0,1,2.7);act('順轉',4)
 see(/可走到 · 月舟/);walk(0,-1,2.7);act('順行',4)
 see(/可走到 · 螺旋塔/);walk(0,-1,2.7)
 act('上升',4);act('上升',4);walk(0,-1,2.7)
 // The way to solve the splitter belongs in the task sheet, not on top
 // of the controls. The default state still names both actual effects.
 see(/渡槽已接到蓄水池/);see(/改水流/);see(/移水橋/)
 assert(!draw().svg.includes('在分水盤把水引向西渠'))
 $('track').click();assert.match($('menu').textContent,/在分水盤把水引向西渠/);ui.close()
 act('水流轉向西渠',3);see(/蓄水池可以蓄水/)
 const marks=run.report(clock).首次到達秒數
 for(const id of ['移動','翻橋','側廊','牽引栓','掛鉤','掛鉤後回橋','月舟','分離輪軸','成功取水'])assert(marks[id]>0,id)
 assert(!('理解連動' in marks))
 console.log(hz+' Hz simulated input',JSON.stringify(marks))
}
// A new input and a deliberate change of direction must still cancel.
hz=30
for(const changed of [false,true]){
 start();push(0,-1,2.25)
 if(!changed)release()
 tap('翻轉',changed);wait(.1)
 assert(g.pending)
 push(0,1,.1);release()
 assert(!g.pending&&!g.anim);see(/機關未啟動/)
}
console.log('Portrait touch, overrun at both corners, recovery and west canal passed')
start();walk(0,-1,4.5)
see(/按「翻轉」/);see(/已抵達/)
