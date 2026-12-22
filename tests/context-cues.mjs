// Current HUD versus the same scene in the baseline. Optional SHOTS writes
// the in-game view and its SVG; the native joystick is checked separately.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {install,load,ready,resize,emit,$,compose} from './runtime.mjs'
import {journeyStart,search,options,names} from '../src/instrument.js'
install()
const {ui}=await load('interface.js'),{g}=ui
const {ren,cam,v}=await load('world.js')
const {skylightReason,plan,atLanding}=await load('navigation.js')
await ready()
ui.start(true)
const baseline=!!process.env.SRC,shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
const states={}
let s=journeyStart
for(const [id,k] of search(s,'a').list){
 states[id]??=s
 if(id==='room')break
 s=options(s,id)[k].next
}
const room=states.room
const scenes=[
 ['moon-walk','n',states.n,0,0,4.2],
 ['moon-use','n',states.n,0],
 ['moon-block','n',{...states.n,orbit:3,gear:0},-.4,0,0,3],
 ['water-walk','g',states.g,0,0,4.2],
 ['water-use','g',states.g,.44],
 ['water-block','g',{...states.g,valve:0,tank:1},.44,0,0,1],
 ['window-walk','i',room,-1.08],
 ['window-use','room',room,1.1],
 ['window-block','door',{...room,house:1},-1.13]
]
const tap=code=>{emit('keydown',code);emit('keyup',code)}
function paint(){
 ui.refresh();ui.pins()
 const d=ui.paint()
 assert(!/NaN|Infinity|undefined/.test(d.svg))
 const active=d.boxes.filter(([,x])=>x>=0)
 return {...d,active,text:d.svg.replace(/<[^>]*>/g,' ')}
}
function place(at,s,yaw=0,dx=0,dz=0,attempt){
 g.keys={};g.stick=[0,0];g.stack=[];g.visited=['a','n','g','i',at]
 g.resetTo({s,at,count:15})
 g.time=8;g.lastMove=8;g.savedAt=0;g.intro=0;g.manual=true
 g.pos.x+=dx;g.pos.z+=dz;g.yaw=g.cy=yaw
 ui.say('',0)
 for(let i=0;i<15;i++)g.step(.05)
 assert(g.locate(g.pos.clone()),'invalid fixture '+at)
 if(attempt!=null)assert.equal(g.command(attempt),false)
 return paint()
}
let total=0
for(const [w,h] of [[390,844],[844,390],[1366,768]]){
 resize(w,h)
 if(shots){ren.setPixelRatio(1);ren.setSize(w,h,false)}
 for(const [label,...args] of scenes){
  const {svg,text,active}=place(...args)
  if(shots){
   g.photo(true)
   await (await compose(svg)).jpeg({quality:87}).toFile(shots+'/'+w+'-'+label+'.jpg')
  }
  if(baseline)continue
  const kind=label.split('-')[1].replace('block','blocked')
  assert(svg.includes('data-focus="'+kind+'"'),label+' '+text)
  assert.equal(active.filter(([k])=>k==='track').length,1)
  assert(!active.some(([k])=>k.startsWith('pin_')||k==='guidebook'||k==='help'))
  if(label.endsWith('walk'))assert(!active.some(([k])=>k==='wheelPad'||k.startsWith('act')&&!text.includes('俯瞰')),label+' '+text)
  assert(!text.includes('目前任務')&&!text.includes('長期目標'))
  if(label==='moon-use')assert.match(text,/輪軸咬合 · 同向/)
  if(label==='water-block'){
   assert.equal(text.match(/西渠還有水/g)?.length,1);assert.doesNotMatch(text,/先在分水盤/)
  }
  if(label==='moon-block'){
   assert.match(text,/不能越軸/);assert.doesNotMatch(text,/水斗不在底部/)
  }
  if(label==='water-use')assert.match(text,/改水流.*移水橋/)
  if(label==='window-walk')assert.match(text,/穿過天窗，進入雙穹室/)
  // An optional overview never takes the primary style from the walking cue.
  if(text.includes('俯瞰'))assert(!svg.includes('data-primary="true"'),label+' '+w)
  if(label==='window-block'){assert.match(text,/西牆/);assert.doesNotMatch(text,/水車沒轉/)}
  // All actual hit targets, plus the CSS joystick footprint. No pair may
  // overlap, and the projected traveller must remain clear of controls.
  const controls=active.slice()
  if(w<900)controls.push(['joystick',14,h-116,98,98])
  for(const [a,b] of g.edges){
    if(![a,b].includes(g.at))continue
    const t=a===g.at?b:a
    const station=g.p[t]
    // Sample the actual exit at the landing rim, not the middle of a
    // bridge or an arbitrary distant destination behind the camera.
    const hub=g.p[g.at],origin=v(hub.x,hub.y,hub.z)
    const delta=v(station.x,station.y,station.z).sub(origin)
    for(const m of [Math.sqrt(g.ground[g.at].rr)/delta.length(),1]){
     const pt=origin.clone().addScaledVector(delta,m).project(cam),u=w*(1+pt.x)/2,z=h*(1-pt.y)/2
     if(Math.abs(pt.z)>1||u<0||z<0||u>w||z>h)continue
     for(const [k,x,y,dx,dy] of controls){
      assert(u<x-4||u>x+dx+4||z<y-4||z>y+dy+4,label+' '+w+' '+k+' covers exit '+t+' at '+[u,z])
     }
    }
  }
  const body=[.2,.93,1.7].map(d=>g.foot.clone().addScaledVector(cam.up,d).project(cam))
  for(const [i,[id,x,y,a,b]] of controls.entries()){
   const msg=label+' '+w+' '+id
   assert(x>=0&&y>=0&&a>=44&&b>=44&&x+a<=w+1&&y+b<=h,msg)
   for(const [other,u,z,c,d] of controls.slice(i+1))
    assert(x+a<=u||u+c<=x||y+b<=z||z+d<=y,msg+' overlaps '+other)
   for(const p of body){
    const u=w*(1+p.x)/2,z=h*(1-p.y)/2
    assert(u<x-6||u>x+a+6||z<y-6||z>y+b+6,msg+' covers traveller')
   }
  }
  total++
 }
}
if(baseline){console.log('Baseline gallery captured.');process.exit(0)}
for(const [patch,reason] of [[{house:1},/西牆/],[{rail:1},/第2軌/],[{inside:1},/內室已翻面/],[{small:1},/模型內/]]){
 const state={...room,...patch},screen=place('door',state)
 assert.match(screen.text,reason);assert.doesNotMatch(screen.text,/水車沒轉/)
 assert.match(plan(g,'room').reason,reason)
 assert.equal(skylightReason(state,'door','i'),'')
}
for(const [patch,reason] of [[{mirror:1},/倒影側/],[{slide:0},/水車沒轉/]]){
 assert.match(place('i',{...room,...patch}).text,reason)
 assert.match(plan(g,'door').reason,reason)
}
place('e',room);ui.observe(true)
assert.match(paint().svg,/data-drive="mill" data-linked="true"/)
assert.match(paint().text,/天窗前的橋已接上/)
ui.observe(false);assert(!paint().svg.includes('data-drive'))
place('e',{...room,slide:0});ui.observe(true);g.prefs.reduce=true
assert.match(paint().svg,/data-drive="mill" data-linked="false"/)
assert.match(paint().text,/水車沒轉/)
ui.observe(false);g.prefs.reduce=false
assert(!paint().svg.includes('data-drive'))
place('g',{...states.g,valve:0,tank:1},.44,0,0,1)
assert.match(paint().svg,/data-focus="blocked"/)
for(let i=0;i<65;i++)g.step(.05)
assert.match(paint().svg,/data-focus="use"/)
// Leave before the three-second notice expires, still on the same half
// of the bridge. A quick return must not revive the dismissed warning.
function walk(code,ticks){
 emit('keydown',code)
 for(let i=0;i<ticks;i++)g.step(.05)
 emit('keyup',code)
 return paint()
}
for(const [at,state,action] of [['g',{...states.g,valve:0,tank:1},1],['n',{...states.n,orbit:3,gear:0},3]]){
 assert.match(place(at,state,0,0,0,action).svg,/data-focus="blocked"/)
 const away=walk('KeyS',17)
 assert.equal(g.at,at);assert(!atLanding(g))
 assert.match(away.svg,/data-focus="walk"/)
 assert.doesNotMatch(away.text,/西渠還有水|不能越軸/)
 const back=walk('KeyW',10)
 assert(atLanding(g));assert.match(back.svg,/data-focus="use"/)
}
g.signals=['court','pipe'] // Already heard on the way to the garden.
place('g',states.g);tap('KeyQ')
for(let i=0;i<60&&g.anim;i++)g.step(.05)
assert.match(paint().text,/水已轉向/)
assert.doesNotMatch(walk('KeyS',17).text,/水已轉向|查看變化/)
place('i',room)
const arrival=walk('KeyD',33)
assert.equal(g.at,'door');assert(!atLanding(g))
assert.match(arrival.svg,/data-focus="walk"/)
assert.doesNotMatch(arrival.text,/繩子從窗縫/)
place('room',room);tap('KeyF')
for(let i=0;i<60&&g.anim;i++)g.step(.05)
assert(g.s.small);assert.match(paint().text,/模型內/)
tap('KeyZ');g.step(.05);assert.doesNotMatch(paint().text,/模型內/)
// A device without a situational cue says what it moves, once.
for(const [id,state,phrase] of [['l',states.l,/控制月舟和水斗輪是否一起轉/],['r',states.r,/把西渠的水壓存起來/]]){
 const {svg,text}=place(id,state)
 assert.match(svg,/data-focus="use"/);assert.match(text,phrase)
 assert.doesNotMatch(text,new RegExp('觀察 · '+names[id]))
}
g.saved={s:room,at:'door',visited:['a','n','i','door'],count:18,stack:[]}
ui.start();g.step(.05);assert.match(paint().text,/穿過天窗，進入雙穹室/)
assert.doesNotMatch(paint().text,/模型內|沒對準|沒轉|回到上次/)
$('track').click();assert.match($('menu').textContent,/圖鑑.*逐步提示/);ui.close()
tap('KeyH');assert.match($('menu').textContent,/觀察/)
assert.doesNotMatch($('menu').textContent,/選擇「|先到|下一個機關/);ui.close()
tap('KeyJ');assert.match($('menu').textContent,/圖鑑/);ui.close()
place('g',states.g)
g.prefs.track=false
assert.match(paint().text,/改水流.*移水橋/);assert.doesNotMatch(paint().text,/水流向北渠/)
g.prefs.track=true
place('n',states.n,0,0,4.2)
assert(!atLanding(g));emit('keydown','KeyW')
for(let i=0;i<16;i++)g.step(.05)
emit('keyup','KeyW');assert(atLanding(g))
assert(paint().active.some(([k])=>k==='wheelPad'))
console.log('Context cues, separated gates, undo, reload, tiers and safe layouts',total)
