// Exercise the actual controls, three gravity frames and the in-game notebook.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {install,load,ready,emit,$,resize,compose,sharp} from './runtime.mjs'
import {goal,has,hints} from '../src/navigation.js'
import {book,lastAction} from '../src/guide.js'
import {plates} from '../src/plates.js'
import {names} from '../src/instrument.js'
install()
const {ui}=await load('interface.js'),{ren,v}=await load('world.js'),{bearing}=await load('overlay.js')
const {g}=ui,dt=1/30,dir=process.env.GUIDE_GALLERY
await ready()
if(dir)mkdirSync(dir,{recursive:true})
const tick=(n=1)=>{while(n--)g.step(dt)}
const stage=n=>assert.equal(goal(g).stage,n,goal(g).title)
function walk(id){
 // Follow the needle with the stick. There is no route or teleport in this test.
 const dest=g.p[id],end=v(dest.x,dest.y,dest.z)
 for(let i=0;g.pos.distanceTo(end)>.14;i++){
  assert(i<550,'Could not reach '+id+' from '+g.at)
  const b=bearing(g,id)
  assert(b)
  assert.equal(g.route.length,0)
  g.stick=[b.x,b.y]
  tick()
 }
 g.stick=[0,0];tick(8)
 assert.equal(g.at,id)
}
const snapshot=()=>JSON.stringify([g.pos,g.stack,g.s,g.visited,g.at,g.count,localStorage.getItem('eidolon.infinite.3')])
function paint(){
 ui.refresh();ui.pins()
 const {svg,boxes}=ui.paint()
 assert(!/NaN|undefined|Infinity/.test(svg))
 const visible=boxes.filter(([,x])=>x>=0)
 for(const [k,x,y,w,h] of visible){
  assert(w>=44&&h>=44&&x+w<=innerWidth&&y>=0&&y+h<=innerHeight,k+' touch target '+[x,y,w,h])
  if(!['track','guidebook','change','observe'].includes(k))continue
  for(const [other,a,b,c,d] of visible)if(k!==other)assert(a+c<=x||a>=x+w||b+d<=y||b>=y+h,k+' covers '+other+' at '+[innerWidth,innerHeight])
 }
 return svg
}
async function snap(file,w=390,h=844){
 resize(w,h)
 if(!dir){paint();return}
 ren.setPixelRatio(1);ren.setSize(w,h,false);tick(2)
 g.city.detail(true,g.foot);g.photo(true)
 await (await compose(paint())).jpeg({quality:90}).toFile(dir+'/'+file+'.jpg')
}
const mapShot=async file=>{if(dir)await sharp(Buffer.from($('paper').innerHTML)).jpeg({quality:91}).toFile(dir+'/'+file+'.jpg')}
const nodes=(n=$('menu'))=>[n,...(n.children||[]).flatMap(nodes)]
const menuText=()=>$('menu').textContent
const click=text=>{
 const node=nodes().find(n=>n.tagName==='BUTTON'&&n.textContent.includes(text))
 assert(node,'Missing button '+text);node.click()
}
function act(k){
 ui.command(k)
 assert(g.anim||g.pending)
 for(let i=0;g.anim||g.pending;i++){assert(i<500);tick()}
 assert(g.result.applied)
 assert.deepEqual(g.result.edges,g.edges)
 assert.equal(lastAction(g).index,k)
 tick(25)
}
for(const id of Object.keys(book)){
 assert(plates[id]?.startsWith('data:image/jpeg;base64,'),names[id])
 const img=await sharp(Buffer.from(plates[id].split(',')[1],'base64')).metadata()
 assert.deepEqual([img.width,img.height],[338,208])
}
ui.start(true);tick(62);stage(1)
assert.equal(bearing(g,'b'),null)
const home=bearing(g,'o')
g.cy+=Math.PI
const away=bearing(g,'o')
assert(home.x*away.x+home.y*away.y<-.999)
g.cy-=Math.PI
await snap('start')
const start=snapshot()
$('track').click()
assert.match(menuText(),/新手任務/)
click('略過新手任務');stage(0)
click('重看新手任務');click('重新開啟新手任務');stage(1)
click('回到遊戲')
$('guidebook').click()
assert(!menuText().includes('牽引栓'))
assert.equal(nodes().filter(n=>n.tagName==='IMG').length,1)
click('回到遊戲')
assert.equal(snapshot(),start)
walk('o');stage(2)
assert.match(paint(),/長按預演/)
assert.doesNotMatch(paint(),/左牆能走|按「翻轉」|data-primary="true"/)
assert.equal($('dock').firstChild.title,'長按預演')
await snap('center')
const before=snapshot(),button=$('dock').firstChild
button.onpointerdown({pointerId:3,timeStamp:0})
await new Promise(resolve=>setTimeout(resolve,505))
button.onpointerup({timeStamp:505});button.click()
assert.equal(ui.sheet.preview.next.roll,1)
assert.match($('paper').innerHTML,/斷開/)
await mapShot('preview')
ui.closeMap();stage(2);assert.equal(snapshot(),before)
act(1);stage(3)
assert(has(g.result.added,'o','w')&&has(g.result.removed,'o','a'))
assert.match(paint(),/剛才的牆能走/)
await snap('wall')
await snap('landscape',844,390)
walk('w');stage(4)
assert.match(paint(),/圓臺旁還有一截金線/)
assert.doesNotMatch(paint(),/data-exit=|轉向青色菱形|轉向牽引栓/)
walk('c');stage(4)
assert.equal(goal(g).index,0)
assert.match(paint(),/栓旁的銅鏈鬆著/)
assert.doesNotMatch(paint(),/按「掛鉤」|data-primary="true"/)
act(0);stage(5)
assert.deepEqual(g.result.links,[['c','o'],['o','b']])
assert(!has(g.edges,'o','b')&&!g.result.added.length)
for(const [w,h] of [[320,568],[375,667],[844,390],[1366,768],[390,844]]){resize(w,h);paint()}
await snap('hook')
$('change').click()
assert(ui.sheet.preview.applied)
assert.match($('paper').innerHTML,/點線是連動/)
await mapShot('linked')
ui.closeMap()
emit('keydown','KeyJ')
assert.equal(nodes().filter(n=>n.tagName==='IMG').length,4)
click('牽引栓')
assert.match(menuText(),/已掛鉤/)
assert.match(nodes().find(n=>n.tagName==='IMG').src,/^data:image\/jpeg/)
click('操作紀錄')
assert.match(menuText(),/未掛鉤 → 已掛鉤/)
click('在地圖上看變化')
assert.equal(ui.sheet.preview.id,'c')
ui.closeMap()
const saved=structuredClone(g.saved)
g.undo();stage(4);assert(!g.result&&!g.s.claw)
assert.equal(lastAction(g).id,'o')
assert.equal(book.c[2](g.s),'未掛鉤')
g.saved=saved;ui.start();tick(3);stage(5)
assert.equal(book.c[2](g.s),'已掛鉤')
assert.equal(lastAction(g).id,'c')
assert(g.result?.applied&&g.result.id==='c')
assert.match(paint(),/查看變化/)
act(0);stage(4)
assert.equal(g.s.claw,0);assert.match(paint(),/已脫鉤/)
assert(!g.result.added.length&&!has(g.edges,'o','b'))
g.undo();tick(1);stage(5);assert.equal(book.c[2](g.s),'已掛鉤')
emit('keydown','KeyB')
assert(ui.sheet.preview.applied&&!ui.sheet.preview.added.length)
ui.closeMap()
walk('w');stage(5);walk('o');stage(6)
assert.match(paint(),/哪條槽/)
assert.doesNotMatch(paint(),/菱槽|轉向圓槽|◇ 接倒庭/)
// The default phone view projects both ends of the gap onto the same x.
// Chromium clips the dashes with a zero-width object bounding box.
act(1);stage(6);resize(390,844)
const gap=paint()
assert.match(gap,/石頭落在圓板/)
assert.match(gap,/stroke="#ff917f"[^>]*stroke-dasharray="6 7"/)
assert.match(gap,/<mask id="traveller" maskUnits="userSpaceOnUse"/)
g.undo();tick(1);stage(6)
act(2);stage(6);act(1);stage(7)
assert.match(paint(),/金線接上了另一面/)
assert.doesNotMatch(paint(),/stroke="#ff917f"/)
assert(has(g.result.added,'o','b'))
await snap('inverted',1280,720)
walk('b');stage(7)
while(!has(g.edges,'b','v')){
 assert(g.count<89)
 const {id,index}=hints(g)
 if(g.at!==id)walk(id)
 stage(7);act(index)
}
walk('v');stage(7);walk('n');stage(0)
emit('keydown','KeyT')
click('重看新手任務')
assert.equal(nodes().filter(n=>n.textContent==='✓').length,7)
click('回到遊戲')
assert.equal(g.count,89)
console.log('Guide passed: 7 stages, 3 gravity frames, 28 photos, skip/review, long press, undo/reload and hook links')

// Continue from the actual lesson exit, using the same stick and controls.
assert.equal(goal(g).id,'p')
assert.match(paint(),/東側正面接底部/)
act(2)
assert.match(g.result.note,/月舟 南倒面 → 西倒面，水斗 取水口 → 底部/)
async function wheelViews(name){
 for(const [w,h] of [[320,568],[568,320],[667,375],[844,390],[1366,768],[390,844]]){
  await snap(name+(w===390?'':'-'+w),w,h)
  const {boxes,svg}=ui.paint()
  assert(!svg.includes('…</text>'),name+' truncated at '+[w,h])
  // The final rectangle holds the status caption over the rendered world.
  const rect=[...svg.matchAll(/<rect x="([-.0-9]+)" y="([-.0-9]+)" width="([.0-9]+)" height="([.0-9]+)"/g)].at(-1)
  const [x,y,width,height]=rect.slice(1).map(Number)
  for(const [id,a,b,c,d] of boxes.filter(([id,x])=>x>=0&&/^(act|change|observe)/.test(id)))
   assert(a+c<=x||a>=x+width||b+d<=y||b>=y+height,name+' caption covers '+id+' at '+[w,h])
 }
}
await wheelViews('paired')
walk('l');act(0)
assert.match(paint(),/輪軸分離/)
assert(!has(g.result.links,'n','u'))
await wheelViews('split')
walk('n');act(3)
assert.match(paint(),/月舟已接水斗輪/)
assert.match(paint(),/可走到 · 水斗輪/)
assert(!paint().includes('尚未接通'))
assert.match(g.result.note,/水斗停在底部/)
await wheelViews('across')
walk('u');act(1);walk('p');act(0)
assert.match(paint(),/滿斗過重/)
for(const [w,h] of [[320,568],[844,390],[390,844]]){resize(w,h);paint()}
g.undo()
assert(!paint().includes('滿斗過重'))
console.log('Moon boat, clutch, crossing, intake and undo passed')
