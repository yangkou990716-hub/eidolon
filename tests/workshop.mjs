import assert from 'node:assert/strict'
import {install,load,ready,$,emit,resize,compose,menuButton} from './runtime.mjs'
import {journeyStart,gardenWater,flow,options,search,bridges,path,poses} from '../src/instrument.js'
import {forecast,has} from '../src/navigation.js'
import {lastAction} from '../src/guide.js'
install()
const {ui}=await load('interface.js'),{g}=ui
const {cam,v,ren}=await load('world.js')
await ready()
const key='eidolon.infinite.3',view=$('view'),storage=()=>localStorage.getItem(key)
const stops=new Map()
let state=journeyStart
for(const [id,k] of search(state,'a').list){
 const action=options(state,id)[k]
 if(!stops.has(action.label))stops.set(action.label,{at:id,s:state})
 state=action.next
}
function tapKey(code){emit('keydown',code);emit('keyup',code)}
function place(label,id){
 const {at,s}=stops.get(label)
 g.saved={at:id||at,s,count:18,visited:['a','o','c','n','l','g'],stack:[],mem:[]}
 ui.start();g.keys={};g.stick=[0,0];g.manual=true;g.intro=0;g.step(.04)
 draw()
}
let hz=30
function tick(t){for(let i=0;i<Math.round(t*hz);i++)g.step(1/hz)}
function finish(){
 for(let i=0;g.anim||g.pending;i++){
  assert(i<hz*20,'stalled '+g.at)
  if(g.anim)assert(!g.locate(g.pos.clone()))
  g.step(1/hz)
 }
 assert(g.locate(g.pos.clone()));g.step(1/hz);draw()
}
function draw(){
 ui.refresh();ui.pins()
 const d=ui.paint()
 assert(!/NaN|undefined|Infinity/.test(d.svg))
 return d
}
async function shot(name){
 if(!process.env.SHOTS)return
 ren.setPixelRatio(1);ren.setSize(innerWidth,innerHeight,false)
 g.photo(true)
 await (await compose(draw().svg)).jpeg({quality:88}).toFile(process.env.SHOTS+'/'+name+'.jpg')
}
function seatBridge(){
 assert.equal($('menu').dataset.page,'fitting/i')
 for(const choice of ['右緣','三格','試托實橋'])menuButton(choice).click()
 assert(!ui.paused&&g.anim)
}
function act(label){
 const {boxes}=draw()
 const i=$('dock').children.findIndex(b=>b.textContent.includes(label))
 assert(i>=0,'missing '+label+' at '+g.at)
 const b=$('dock').children[i],[,left,top,w,h]=boxes.find(([k])=>k==='act'+i)
 if(b.onpointerdown){
  b.getBoundingClientRect=()=>({left,top,right:left+w,bottom:top+h})
  const e={pointerType:'touch',isPrimary:true,pointerId:8,clientX:left+w/2,clientY:top+h/2,timeStamp:0}
  b.onpointerdown(e);b.onpointerup({...e,timeStamp:75})
 }
 b.click()
 if(ui.paused){
  const page=$('menu').dataset.page
  if(page==='fitting/i'){
   assert.equal(label,'移動支架')
   seatBridge()
  }else{
   assert.equal(page,'fitting/room')
   assert.equal(label,'進入模型')
   for(const choice of ['東窗','一格','朝外','試接窗榫'])menuButton(choice).click()
  }
  assert(!ui.paused&&g.anim)
 }
 finish()
}
function transfer(){
 const before=structuredClone(g.snapshot()),depth=g.stack.length
 ui.menu('transfer')
 $('menu').children.find(x=>x.textContent==='讀入並取代進度').click()
 assert(!ui.paused);assert.deepEqual(g.snapshot(),before);assert.equal(g.stack.length,depth)
 g.step(.1);draw()
}
ui.start(true)
// First and last switch share a label. Use the actual post-hook snapshot.
g.resetTo({at:'o',s:{...journeyStart,roll:1,claw:1},count:2})
tick(.5);act('翻轉');assert(!has(g.edges,'o','b'));assert(!g.signals.includes('court'))
transfer();tapKey('KeyZ');assert.equal(g.s.roll,1)
act('切換導軌');act('翻轉');assert(has(g.edges,'o','b'));transfer()
assert.equal(g.city.workshop.ball.position.x,.93)
// Alter the current on either side of a save. The return ring must
// survive even when the inlet shuts, with no stale walking sockets.
for(const [tank,gate] of [[0,0],[1,0],[2,1]])
 for(const slide of [0,1])for(const valve of [0,1])for(const siphon of tank===1?[0,1]:[0])for(const brace of [0,1]){
  const s={...stops.get('穿過水面').s,tank,gate,slide,valve,siphon,brace}
  const open=!!(tank===1&&slide&&valve&&!siphon)
  const deck=!!(tank&&slide&&!siphon&&brace)
  assert.equal(!!options(s,'i')[0]?.next,open)
  assert.equal(gardenWater(s).raised,deck)
  assert.equal(has(bridges(s),'i','k'),deck)
  assert.equal(has(bridges(s),'i','door'),!!(gate&&slide&&valve))
  const below={...s,mirror:1},[back,move]=options(below,'i')
  assert.deepEqual(back.next,s)
  assert.equal(gardenWater(below).raised,deck)
  assert(!bridges(below).some(([a,b])=>a==='i'||b==='i'))
  assert.deepEqual(flow(move.next),flow(s))
  assert.deepEqual(options(move.next,'i')[1].next,below)
 }
const {river,ring,pier,east,hand}=g.city.workshop
function checkRiver(mirror,brace){
 g.city.detail(true,g.foot)
 const walkable=!!(brace&&!mirror)
 const {svg}=draw()
 assert.match(svg,mirror?/倒影側 · 從雙環浮回倒影廳/:/現世 · 雙環水面可穿越/)
 assert.match(svg,mirror?(brace?/舉手/:/支架在圓端/):(brace?/接上槽底/:/槽底端的菱紋/))
 assert.equal(g.s.mirror,mirror);assert.equal(g.s.brace,brace)
 assert(river.visible&&ring.visible&&pier.layers.mask&&east.layers.mask)
 assert.equal(pier.position.x<0,!!brace)
 assert.equal(east.position.y>-.01,!!brace)
 assert.equal(hand.parent.visible,!!mirror)
 assert.equal(hand.rotation.z<-2,!!brace)
 assert.equal(has(g.edges,'i','k'),walkable)
 assert.equal(!!g.city.links.get('i-k-span')?.visible,walkable)
 assert.equal(!!g.locate(v(-18,14,-98)),walkable)
}
place('穿過水面')
for(const [patch,reason] of [[{tank:0},/封存水壓/],[{slide:0},/轉往北渠/]]){
 g.resetTo({at:'i',s:{...stops.get('穿過水面').s,...patch}})
 tick(.1);assert(!ring.visible);assert.match(draw().svg,reason)
}
place('穿過水面');g.manual=false;tick(.3);checkRiver(0,0);await shot('broken')
act('穿過水面');transfer();checkRiver(1,0);await shot('west')
assert(!has(g.edges,'i','h'));act('移動支架')
transfer();checkRiver(1,1);await shot('reflection')
act('浮回水面');checkRiver(0,1);await shot('raised')
g.undo();tick(.1);checkRiver(1,1)
act('移動支架');act('浮回水面');checkRiver(0,0)
tapKey('KeyE');finish();tapKey('KeyE')
seatBridge();finish();tapKey('KeyQ');finish()
checkRiver(0,1)
for(const dest of ['k','i']){
 g.route=[dest];tick(4)
 assert.equal(g.at,dest);assert(g.locate(g.pos.clone()))
}
console.log('Garden: low-detail reflection, pier, deck, collision, reload and two-way walk passed')
// Compare world-space bearings independently of the miniature's frame.
// The actual room runs around the hub at radius 8, one rail every 12 m.
const {pivot,arm,outer,landmarks}=g.city.workshop.observatory
function close(a,b){assert(Math.abs(a-b)<1e-6,a+' != '+b)}
function checkHouse(){
 const axis=landmarks.getWorldPosition(v()),room=g.city.nodes.room
 const tip=outer.localToWorld(v(0,0,-1)).sub(axis)
 const deck=room.getWorldPosition(v()).sub(axis)
 const a=pivot.rotation.y
 close(tip.x,-4.8*Math.sin(a));close(tip.y,4.8*Math.cos(a))
 close(deck.x,tip.x*8/4.8);close(deck.y,tip.y*8/4.8)
 close(tip.z,deck.z);close((pivot.position.y-.12)/.16,deck.z/12)
 close(arm.rotation.z,room.rotation.z-Math.PI)
 close(outer.rotation.z,arm.rotation.z)
}
place('轉動房屋')
for(const label of ['轉動房屋','翻轉內室','交叉繞索','轉動房屋','放下配重']){
 const dest=label==='交叉繞索'?'key':label==='放下配重'?'bolt':'room'
 if(dest!==g.at){
  g.route=path(g.edges,g.at,dest).slice(1);tick(4)
  assert.equal(g.at,dest)
 }
 const index=options(g.s,dest).findIndex(a=>a.label===label)
 assert(g.command(index))
 while(g.anim||g.pending){
  g.step(1/30);checkHouse()
  if(g.anim)assert(!g.locate(g.pos.clone()))
 }
 assert(g.locate(g.pos.clone()))
}
assert.equal(g.s.house,3);assert.equal(g.s.rail,2);assert(g.s.shutter)
transfer();checkHouse();g.undo();tick(.1);checkHouse()
assert.equal(g.s.house,2);assert.equal(g.s.rail,1);assert.equal(g.s.hook,2)
console.log('Observatory bridge, cabin, rail, flip, counterweight, reload and undo synchronized')
// The dial is a finger-sized alternative to picking the tabletop mesh.
function touchModel(cancel=false){
 const pad=$('wheelPad'),{boxes,svg}=draw()
 const [,left,top,w,h]=boxes.find(([k])=>k==='wheelPad')
 assert(w>=44&&h>=44&&left+w<=innerWidth&&top+h<=innerHeight)
 assert.match(svg,/點模型轉動/);assert.match(svg,/實橋/)
 pad.getBoundingClientRect=()=>({left,top,right:left+w,bottom:top+h})
 const e={pointerId:1,clientX:left+w/2,clientY:top+h/2}
 pad.onpointerdown(e)
 pad.onpointerup(cancel?{...e,clientX:left-1}:e)
}
for(const [width,height] of [[390,844],[844,390],[1366,768]]){
 resize(width,height);place('轉動房屋')
 const before=storage()
 touchModel(true);assert(!g.anim);assert.equal(storage(),before)
 touchModel();assert.equal(g.anim.kind,'house');tick(1.5)
 checkHouse();assert.match(draw().svg,/○ 天窗　◇ 東窗/)
 if(width===390)await shot('observatory-turn')
 finish();checkHouse();assert.equal(g.s.house,1)
 if(width===390)await shot('observatory-west')
 tapKey('KeyZ');tick(.1);checkHouse()
 const point=pivot.getWorldPosition(v()).project(cam)
 assert(Math.max(Math.abs(point.x),Math.abs(point.y))<1)
 const e={pointerId:4,clientX:(point.x+1)*width/2,clientY:(1-point.y)*height/2}
 view.onpointerdown(e);view.onpointerup(e);view.onlostpointercapture(e)
 finish();assert.equal(g.s.house,1);checkHouse()
 act('翻轉內室');assert(has(g.edges,'room','key'));checkHouse()
}
resize(390,844)
for(const patch of [{valve:0},{hook:1,rail:2},{hook:2,rail:0}]){
 const s={...stops.get('轉動房屋').s,...patch}
 g.resetTo({s,at:'room'});tick(.1);touchModel()
 assert(!g.anim);assert.deepEqual(g.s,s);checkHouse()
}
console.log('Model dial, scene picking, cancel, power and both rail stops passed')
place('進入模型');assert(!has(g.edges,'room','out'))
act('進入模型');transfer();assert(g.s.small&&g.pilot.root.scale.x<.2)
await shot('inside')
g.stick=[1,0];tick(1.6);g.stick=[0,0];assert.equal(g.at,'pin')
transfer();act('抽出窗榫');assert(!has(g.edges,'room','out'));transfer()
g.stick=[-1,0];tick(1.6);g.stick=[0,0];assert.equal(g.at,'room')
act('回到房間')
assert(has(g.edges,'room','out'));assert.equal(g.pilot.root.scale.x,1)
g.undo();assert(g.s.small&&g.s.latch);transfer()
place('轉動房屋');act('進入模型')
assert(!g.command(3));act('轉動房屋');assert.equal(g.s.house,1)
act('回到房間');assert.equal(g.s.house,1)
place('扣上日銷');act('扣上日銷')
assert.equal(options(g.s,'o')[1].kind,'miss')
console.log('Wrong plate, two reflections, model scale, latch, transfer, undo and final interlock passed')

// Both balconies use the same physical sights. The wrong pair must not snap.
for(const [w,h] of [[390,844],[844,390],[1366,768]]){
 resize(w,h)
 for(const at of ['g','f']){
  const low=at==='g',other=low?'e':'r'
  place('借壓拉槽',at)
  const before=storage()
  tapKey(low?'KeyV':'KeyF');assert(g.sight.parallax)
  const drag=(type,dx)=>view['onpointer'+type]({pointerId:2,clientX:w/2+dx,clientY:h/2})
  drag('down',0);drag('move',low?-69:69);drag('up',low?-69:69);tick(1)
  assert(g.sight.selected.gap>.035);draw()
  tapKey('Escape');assert.equal(storage(),before)
  act('三環斜橋')
  if(w===390){drag('down',0);drag('move',low?65:-65);drag('up',low?65:-65)}
  else{
   const key=low?'ArrowRight':'ArrowLeft'
   emit('keydown',key);tick(.36);emit('keyup',key)
  }
  tick(.35);if(w===390)await shot('sight-'+at)
  tick(.4);finish()
  assert(has(g.edges,at,other));assert.equal(lastAction(g).access,'sight')
  transfer();assert(has(g.edges,at,other))
  const dest=g.p[other],dir=v(dest.x,dest.y,dest.z).sub(g.pos).normalize()
  g.cy=g.yaw=.83;g.manual=true;dir.applyAxisAngle(v(0,1,0),-g.cy)
  g.stick=[dir.x,dir.z];tick(6);g.stick=[0,0]
  assert.equal(g.at,other);assert(g.locate(g.pos.clone()))
  g.undo();assert(!has(g.edges,at,other))
 }
}
console.log('Two balconies, three viewports, cancellation, keyboard, touch, walking and undo passed')
resize(390,844)
const pad=$('wheelPad')
function dragWheel(dx,cancel=false){
 const [,left,top,w,h]=draw().boxes.find(([k])=>k==='wheelPad')
 pad.getBoundingClientRect=()=>({left,top,right:left+w,bottom:top+h})
 const e={pointerId:6,clientX:left+w/2,clientY:top+h/2}
 const move={...e,clientX:e.clientX+dx}
 pad.onpointerdown(e);pad.onpointermove(move)
 assert(g.preview);draw()
 const result=g.preview
 if(cancel)pad.onpointercancel(move)
 else pad.onpointerup(move)
 finish();assert(!g.preview)
 return result
}
place('逆行換岸')
const original=storage(),yaw=g.yaw
assert.equal(dragWheel(46,true).next.wheel,2);assert.equal(storage(),original)
assert.equal(g.yaw,yaw);dragWheel(-60);assert.equal(g.s.orbit,3);assert.equal(g.s.wheel,0)
place('分離輪軸');dragWheel(0);assert(!g.s.gear)
place('越軸換岸');dragWheel(60);assert.equal(g.s.wheel,0)
place('裝水','u');g.s={...g.s,water:1};g.save()
assert(dragWheel(55).blocked);assert.equal(g.s.wheel,1)
dragWheel(-55);assert.equal(g.s.wheel,0)
console.log('Wheel drag, coupling, cancel and overweight stops passed')

// Two manual walks from exactly the same starting point. On playback the
// second traveller moves to the other end of the platform and waits.
for(hz of [12,30,60]){
 place('折回','out');g.prefs.reduce=hz===12
 const old=storage()
 const move=(x,z,t)=>{
  if(hz===30){
   $('stick').onpointerdown({pointerId:3,clientX:54+x*35,clientY:innerHeight-64+z*35})
   tick(t);$('stick').onlostpointercapture()
  }else{
   const k=x?'KeyD':'KeyW';emit('keydown',k);tick(t);emit('keyup',k)
  }
  tick(.35)
 }
 act('錄製殘影');move(1,0,1.42);assert.equal(g.at,'turn');tick(2)
 act('折回');assert.equal(g.partner.mode,'ready');assert.equal(g.at,'out')
 assert.equal(storage(),old)
 act('回放');tick(1);assert(!g.command(0))
 ui.menu();assert(ui.paused);ui.close()
 tick(7);assert.equal(g.partner.mode,'ready');assert.equal(storage(),old)
 tapKey('KeyX');move(1,0,1.42);move(0,-1,.41)
 assert(g.partner?.ghost)
 if(hz===30)await shot('echo')
 tick(2);finish()
 assert(g.s.return&&g.s.link);assert.equal(g.stack.length,1)
 assert.equal(lastAction(g).access,'echo')
 g.undo();assert(!g.s.return&&!g.s.link&&!g.partner)
 place('折回','out');tapKey('KeyX');tick(.2);tapKey('KeyZ')
 assert(!g.partner);assert.equal(g.at,'out')
}
console.log('10 s echo, failed and successful sync at 12/30/60 Hz, input ownership and undo passed')

// Replay both choices from the identical new-game snapshot. The original
// detours remain legal. Use the live walking solver at a fixed 30 Hz and
// separate time spent moving from time spent waiting for mechanisms.
hz=30
function measure(label,steps,start){
 place(label,start)
 let metres=0,walking=0,waiting=0
 for(const [dest,action] of steps){
  const via=path(bridges(g.s),g.at,dest)
  assert.equal(via.at(-1),dest)
  g.route=via.slice(1)
  while(g.route.length){
   const last=g.pos.clone()
   g.step(1/hz);walking++
   metres+=g.pos.distanceTo(last)
   assert(walking<hz*40&&g.locate(g.pos.clone()))
  }
  assert.equal(g.at,dest)
  if(!action)continue
  const k=options(g.s,dest).findIndex(a=>a.label===action)
  assert(k>=0&&g.command(k))
  while(g.anim||g.pending){g.step(1/hz);waiting++;assert(waiting<hz*10)}
 }
 const seconds=n=>+(n/hz).toFixed(2)
 console.log(label,{metres:+metres.toFixed(2),walk:seconds(walking),wait:seconds(waiting),total:seconds(walking+waiting)})
 return {s:g.s,at:g.at,metres,frames:walking+waiting}
}
for(const [label,classic,shortcut] of [
 ['拉開斗底',[['j','灌入空心軸'],['u']],[['u','拉開斗底']]],
 ['借壓拉槽',[['g','水流轉向北渠'],['g','渡槽往北移'],['h']],[['r','借壓拉槽'],['h']]]
]){
 const before=measure(label,classic),after=measure(label,shortcut)
 assert.deepEqual(before.s,after.s);assert.equal(before.at,after.at)
 assert(before.metres>after.metres&&before.frames>after.frames)
}
assert.equal(measure('裝水',[['p','裝水'],['u']],'u').metres.toFixed(2),'16.00')
assert.equal(poses(journeyStart).a.z,15) // Preserve the opening approach until the return corridor connects.
assert.equal(measure('扣上日銷',[['a','扣上日銷'],['o']],'o').metres.toFixed(2),'24.00')
const gardenTrip=measure('封存水壓',[['r','封存水壓'],['r','借壓拉槽'],['h']],'g')
assert(gardenTrip.metres<44)
