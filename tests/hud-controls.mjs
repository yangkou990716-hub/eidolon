import assert from 'node:assert/strict'
import {install,load,ready,$,resize} from './runtime.mjs'
import {initial,workshop} from '../src/instrument.js'
import {goal} from '../src/navigation.js'
install(390,844)
const {ui}=await load('interface.js'),{g}=ui
const {cam}=await load('world.js')
await ready()
ui.start(true)
ui.openMap()
const [,x,y,w,h]=ui.sheet.buttons.find(([id])=>id==='close')
const tap={pointerId:1,pointerType:'touch',clientX:x+w/2,clientY:y+h/2,preventDefault(){}}
$('mapPane').onpointerdown(tap)
$('mapPane').onpointerup(tap)
assert(!ui.sheet)
$('pause').onclick({...tap,detail:1})
assert(!ui.paused,'地圖關閉後同一指的合成點擊不應開啟暫停')
$('pause').onpointerdown({...tap,pointerId:2})
$('pause').onclick({...tap,detail:1})
assert(ui.paused)
ui.close()
const s={...initial,...workshop,claw:1,channel:1,roll:2,water:2,flip:1,orbit:2,lift:2}
g.resetTo({s,at:'t',count:15})
g.intro=0;g.step(.1);ui.refresh();ui.pins()
assert.equal(goal(g).id,'g')
const tower=ui.paint().svg
assert.match(tower,/下降/)
assert.doesNotMatch(tower,/data-primary="true"/,'上行抵達塔頂，不可鼓勵下降')
resize(844,390)
g.resetTo({at:'i',s:{...s,slide:1,tank:1,mirror:1},count:22})
for(let i=0;i<20;i++)g.step(.1)
const pos=g.pilot.root.position.clone().project(cam)
assert(Math.abs(pos.x)<.7 && Math.abs(pos.y)<.75,JSON.stringify(pos))
console.log('地圖關閉、塔頂主動作、倒影廳人物位置通過',pos.x,pos.y)
ui.refresh();ui.pins()
assert.doesNotMatch(ui.paint().svg,/回到實橋|托起東橋/)
for(let i=0;i<30;i++)g.step(.18)
ui.refresh();ui.pins()
assert.deepEqual(ui.paint().boxes.map(b=>b[0]),['pause','act0','act1'])
ui.menu()
const info=$('menu').children.flatMap(x=>x.children).find(b=>b.textContent==='查看站況')
assert(info);info.click()
assert.match(ui.paint().svg,/倒影廳/)
for(const w of [320,390,430]){
 resize(w,w*2)
 g.step(.15)
 const point=g.pilot.root.position.clone().project(cam)
 assert(Math.abs(point.x)<.8,JSON.stringify(point))
}
