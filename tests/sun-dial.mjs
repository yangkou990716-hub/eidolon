import assert from 'node:assert/strict'
import {install,load,ready,resize,emit,$} from './runtime.mjs'
import {journeyStart,initial,search,options,bridges,path} from '../src/instrument.js'
import {forecast,hints} from '../src/navigation.js'
import {outcome} from '../src/guide.js'

let home=journeyStart
for(const [id,k] of search(home,'a').list){
 if(home.sun)break
 home=options(home,id)[k].next
}
assert.ok(home.sun&&path(bridges(home),'a','o'))
// 從可達的扣銷狀態出發。另列舉全部刻紋、齒向和導軌組合，獨立核對真值表。
for(const [brace,reverse,correct] of [[0,0,1],[0,1,0],[1,0,0],[1,1,1]]){
 for(const channel of [0,1]){
  const s={...home,brace,reverse,channel}
  const trial=options(s,'o')[1]
  assert.ok(trial.next&&!trial.blocked,'錯位仍應能試放，不能先鎖住按鈕')
  assert.equal(trial.label,'試放配重')
  assert.equal(trial.next.final,+(channel===correct))
  if(channel!==correct)assert.deepEqual(trial.next,s)
  const effect=forecast(s,'o',1)
  assert.deepEqual(effect.edges,bridges(trial.next))
  if(channel!==correct)assert.equal(effect.added.length+effect.removed.length,0)
  // 看相同導軌、不同齒向，按鈕不能靠文字或鎖定狀態透露是否命中。
  const dock=u=>options(u,'o').map(a=>[a.label,a.blocked,outcome(u,'o',a).short])
  assert.deepEqual(dock(s),dock({...s,reverse:1-reverse}))
  const h=hints({s,at:'o',edges:bridges(s),prefs:{mode:1}})
  assert.doesNotMatch(h.lines.slice(0,3).join(''),/試放配重|切換導軌/)
  const {list}=search(s,'o')
  let u=s
  const labels=list.map(([id,k])=>{
   assert.equal(id,'o')
   const a=options(u,id)[k]
   u=a.next
   return a.label
  })
  assert.equal(u.final,1)
  assert.deepEqual(labels,channel===correct?['試放配重']:['切換導軌','試放配重'])
  assert.ok(h.lines[3].includes(labels[0]))
  console.log(brace?'菱紋':'圓紋',reverse?'逆齒':'順齒',channel?'菱槽':'圓槽',labels.join(' → '))
 }
}
const old=options({...initial,sun:1},'o')
assert.deepEqual(old.map(a=>a.label),['鬆開日銷','轉動初日'])
assert.equal(old[1].next.final,1)

install()
const {ui}=await load('interface.js'),{g}=ui
await ready()
const key=code=>{emit('keydown',code);emit('keyup',code)}
function paint(){
 ui.refresh()
 const panel=ui.paint()
 assert.doesNotMatch(panel.svg,/NaN|undefined|Infinity/)
 return panel
}
function touch(index,cancel=false){
 const [,l,t,w,h]=paint().boxes.find(([id])=>id==='act'+index)
 assert.ok(l>=0&&t>=0&&w>=44&&h>=44&&l+w<=innerWidth&&t+h<=innerHeight)
 const b=$('dock').children[index]
 b.getBoundingClientRect=()=>({left:l,top:t,right:l+w,bottom:t+h})
 const e={pointerType:'touch',pointerId:4,isPrimary:true,timeStamp:0,clientX:l+w/2,clientY:t+h/2}
 b.onpointerdown(e)
 if(cancel)b.onpointercancel(e)
 b.onpointerup({...e,timeStamp:80});b.click()
}
function finish(kind){
 assert.equal(g.anim?.kind,kind)
 for(let i=0;g.anim;i++){
  assert.ok(i<360)
  g.step(.05)
  if(i===18&&kind!=='switch')assert.match(paint().svg,/水中日銷/)
 }
}
function reload(){
 const expected=structuredClone([g.snapshot(),g.stack])
 ui.menu('transfer')
 $('menu').children.find(b=>b.textContent==='讀入並取代進度').click()
 assert.ok(!ui.paused)
 assert.deepEqual([g.snapshot(),g.stack],expected)
 g.step(.05)
}
for(const [w,h,keyboard] of [[320,568,false],[844,390,false],[1366,768,true]]){
 resize(w,h)
 g.saved={at:'o',s:home,count:42,visited:['a','o','n'],stack:[]}
 ui.start();g.step(.05)
 const play=i=>keyboard?key(i===1?'KeyE':'KeyF'):touch(i)
 const before=structuredClone(g.snapshot()),save=localStorage.getItem('eidolon.infinite.3')
 assert.match(paint().svg,/水面左右相反/)
 if(!keyboard){touch(1,true);assert.ok(!g.anim)}
 play(1);finish('miss')
 assert.match($('caption').textContent,/落在水中圓紋，日銷在菱紋/)
 assert.deepEqual(g.snapshot(),before)
 assert.equal(g.stack.length,0)
 assert.equal(localStorage.getItem('eidolon.infinite.3'),save)
 reload()
 play(2);finish('switch')
 assert.match($('caption').textContent,/配重已移到圓槽，水中日銷仍在菱紋/)
 reload()
 play(1);finish('final')
 assert.ok(g.s.final&&path(g.edges,'o','end'))
 key('KeyZ');assert.equal(g.s.channel,0)
 key('KeyZ');assert.deepEqual(g.snapshot(),before)
 // 換錯方向後再試，復原必須直接回到換軌前。
 play(2);finish('switch')
 play(2);finish('switch')
 play(1);finish('miss')
 key('KeyZ');assert.equal(g.s.channel,0)
}
console.log('日銷試放、取消、落空、換軌、讀檔、升階及復原通過')
