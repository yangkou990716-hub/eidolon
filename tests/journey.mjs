// Drive the UI from reachable states. No fixture is loaded into a player's save.
import assert from 'node:assert/strict'
import {install,load,ready,emit,$,resize} from './runtime.mjs'
import {initial,names,bridges,path,search,demands,options,flow} from '../src/instrument.js'
import {goal,directions,forecast,hints,relationships} from '../src/navigation.js'
import {alignment,shifts} from '../src/alignment.js'
import {book,journey,opening,purpose,sunrise} from '../src/guide.js'
import {plates} from '../src/plates.js'

const steps=search(initial,'a').list
const stops=[],seen=new Set(['a']),stack=[]
let s=initial,at='a'
function snapshot(id=at){
 const route=path(bridges(s),at,id)
 assert(route)
 return {at:id,s,count:stack.length,stack:stack.slice(),visited:[...new Set([...seen,...route])],mem:[]}
}
for(const [id,k] of steps){
 const snap=snapshot()
 stops.push(snap)
 const g={...snap,edges:bridges(s),prefs:{mode:1}}
 const leg=directions(g)
 assert.deepEqual(leg.route,path(g.edges,at,leg.target))
 assert.equal(leg.hint.id,hints(g).id)
 if(!goal(g).stage)assert.equal(leg.target,leg.hint.id)
 assert.deepEqual(alignment(s).map(r=>r.ok),demands(s).map(([,ok])=>!!ok))
 for(const station of [goal(g).id,...leg.route]){
  assert(purpose[station],names[station])
  if(book[station])assert(plates[station])
 }
 for(const i of path(g.edges,at,id))seen.add(i)
 stack.push({s,at:id,count:stack.length})
 s=options(s,id)[k].next;at=id
}
assert(!journey(snapshot()).some(row=>row.text===sunrise))
assert.equal(journey({...snapshot('end'),won:true})[0].text,sunrise)
const north=stops.find(x=>x.s.tank===1&&flow(x.s).north&&!x.s.garden)
const gate={...north,at:'f',visited:[...north.visited,'f','cup5','cup3','y']}
const model=(snap,at=snap.at)=>({...snap,at,edges:bridges(snap.s),prefs:{mode:1}})
const target=(snap,at)=>directions(model(snap,at))
assert.deepEqual(target(gate).route,['f','m','e','h'])
assert.equal(target(gate,'r').next,'e') // different approach
const flip=forecast(gate.s,'h',0)
assert.deepEqual(target({s:flip.next,at:'h'}).route,['h','i','k'])
assert.equal(target({s:flip.next,at:'k'}).hint.index,1)
const down=forecast(flip.next,'k',1)
assert.equal(down.label,'虹吸下沉')
assert.equal(target({s:down.next,at:'k'}).hint.index,0)
const slide=forecast(down.next,'k',0)
assert.equal(slide.label,'渡槽往南移')
assert.deepEqual(target({s:slide.next,at:'k'}).route,['k','x'])
const opened=forecast(slide.next,'x',0)
assert(!flow(opened.next).power)
const back=forecast(opened.next,'k',0)
assert(flow(back.next).power)
assert.deepEqual(target({s:back.next,at:'k'}).route,['k','i','door','room'])
assert.equal(goal(model({s:back.next,at:'k'})).id,'key')
for(const gear of [0,1])for(const reverse of [0,1])for(const k of [0,1,2]){
 const d={...initial,gear,reverse}
 const f=forecast(d,'n',k)
 assert.equal(f.next.wheel!==d.wheel,!!gear&&k!==1)
 assert.equal(f.next.orbit!==d.orbit,k!==1)
 assert.equal(f.next.flip!==d.flip,k===1)
 assert.equal(f.note.includes('水斗停在'),!gear||k===1)
}
for(const valve of [0,1])for(const slide of [0,1]){
 const d={...initial,slide,valve}
 const water=forecast(d,'g',0),move=forecast(d,'g',1)
 assert.match(water.label,/水流轉向/);assert.match(water.note,/渡槽不動/)
 assert.match(move.label,/渡槽往.移/);assert.match(move.note,/水流方向不變/)
 assert.deepEqual(water.delta,{valve:1-2*valve})
 assert.deepEqual(move.delta,{slide:1-2*slide})
}
assert.equal(options({...initial,water:1},'j')[0].label,'灌入空心軸')
const hub=stops.find(x=>x.s.link)
const lit=stops.find(x=>demands(x.s).every(([,ok])=>ok))
assert.equal(alignment(hub.s).filter(x=>x.ok).length,3)
assert.deepEqual(forecast(hub.s,'hub',0).changes.map(t=>t.label.slice(0,2)),['塔身'])
assert.deepEqual(forecast(hub.s,'hub',1).changes.map(t=>t.label.slice(0,2)),['塔身','水斗'])
assert.match(alignment({...lit.s,gear:0})[4].now,/南倒面.*分離/)
assert.match(alignment({...lit.s,flip:1})[4].now,/南正面.*咬合/)
assert.match(shifts(lit.s,{...lit.s,gear:0})[0].detail,/失效.*咬合.*分離/)

install()
const {ui}=await load('interface.js'),{g}=ui
await ready()
const nodes=(root=$('menu'))=>[root,...(root.children||[]).flatMap(nodes)]
const text=()=>$('menu').textContent
const click=label=>{
 const b=nodes().find(n=>n.tagName==='BUTTON'&&n.textContent.includes(label))
 assert(b,'Missing '+label+' in '+text());b.click()
}
const draw=()=>{ui.refresh();ui.pins();return ui.paint()}
const state=()=>JSON.stringify([g.snapshot(),g.stack,g.visited,g.memories,g.pos,g.saved,g.route])
const loadGame=d=>{g.saved=structuredClone(d);ui.start();g.step(1/30);draw()}
ui.start(true);g.step(1/30)
assert(draw().svg.replace(/<[^>]+>/g,'').includes(opening))
assert.equal(journey(g).length,1)
const fresh=state()
$('track').click();click('初始鉸橋 · 預覽')
assert.match(text(),/局部預覽/);assert(!text().includes('回到左牆'))
click('返回');click('故事');assert(!text().includes('石粉裡的腳印'))
click('回到遊戲');assert.equal(state(),fresh)
loadGame(gate)
const before=state()
assert.match(draw().svg,/可走到 · 渡槽/)
ui.menu('guide');click('直接看下一步')
assert.match(text(),/北渠 → 渡槽 → 水車 → 花園鉸橋/)
assert.match(text(),/花園鉸橋 · 選擇「翻橋」/);assert.match(text(),/看向渡槽/)
click('在地圖上看');ui.mapCommand('obj')
assert.equal(ui.sheet.selected,'h')
assert.match($('paper').innerHTML,/目標 · 底閘.*操作 · 花園鉸橋/)
assert.match($('paper').innerHTML,/北渠 → 渡槽 → 水車 → 花園鉸橋/)
ui.closeMap();assert(ui.paused);assert.match(text(),/選擇「翻橋」/);ui.close()
$('track').click();$('menu').scrollTop=147
click('底閘 · 預覽')
assert.match(text(),/懸河花園.*局部預覽.*北渠的水才能推動水車/)
assert(!text().includes('釋放水壓'));assert(!text().includes('在地圖上看'))
emit('keydown','Escape');assert.equal($('menu').scrollTop,147)
click('故事')
assert.match(text(),/水裡的城.*兩聲回音.*等不到的燈/)
assert(!text().includes('另一頭的繩結'));assert(!text().includes('浮鐘'))
click('關係')
for(const [jar,clock] of [['八刻壺','大浮鐘'],['五刻壺','中浮鐘'],['三刻壺','小浮鐘']]){
 assert(text().includes(jar+'托起'+clock))
 assert(relationships(g).some(r=>r[2]===jar+'托起'+clock))
}
click('完整關係圖');assert.equal(ui.sheet.mode,3);ui.closeMap()
click('回到遊戲');assert.equal(state(),before)
g.prefs.track=false;assert(!draw().svg.includes('可走到 · 渡槽'));g.prefs.track=true
const landed={s:slide.next,at:'x',stack:[{s:down.next,at:'k',count:1}],visited:[...gate.visited,'k','x'],count:2}
loadGame(landed);ui.menu('entry/x');assert.match(text(),/未開啟.*釋放水壓/);ui.close()
g.undo();assert.equal(directions(g).hint.index,0)
loadGame(gate);assert.equal(directions(g).next,'m')
loadGame(hub)
for(const [w,h] of [[320,568],[390,844],[844,390],[1366,768]]){
 resize(w,h)
 const {svg,boxes}=draw()
 assert.match(svg,/合軸 3 \/ 6/)
 const [,x,y,a,b]=boxes.find(([id])=>id==='align')
 assert(a>=44&&b>=44&&x>=0&&y>=0&&x+a<=w&&y+b<=h)
 for(const [id,l,t,c,d] of boxes)if(id!=='align')assert(l+c<=x||l>=x+a||t+d<=y||t>=y+b,id)
}
$('align').click()
assert.equal(nodes().filter(n=>n.className==='starRow').length,6)
assert.match(text(),/借重捲輪.*塔身.*水斗/)
click('水斗輪 ↗');assert.equal(ui.sheet.selected,'u');ui.closeMap()
assert.match(text(),/合軸 3 \/ 6/);ui.close()
loadGame(lit)
assert.match(draw().svg,/合軸 6 \/ 6/)
$('align').click();assert.match(text(),/回白石長橋，扣上日銷/);ui.close()
const lose=forecast(lit.s,'n',0)
assert.match(lose.note,/失效/)
const rolled={...lit,at:'n',s:lose.next,stack:[...lit.stack,{s:lit.s,at:'n',count:lit.count}],count:lit.count+1}
loadGame(rolled)
assert(!demands(g.s).every(([,ok])=>ok))
$('align').click();assert.match(text(),/失效/);ui.close()
g.undo();assert(demands(g.s).every(([,ok])=>ok))
loadGame(lit);assert.equal(alignment(g.s).filter(r=>r.ok).length,6)
ui.menu('win');assert(text().includes(sunrise))
console.log('Journey passed: reachable legs, old saves, gated field guide, history, six-star forecasts and map returns')
