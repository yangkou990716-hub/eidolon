// CHROMIUM=/path/to/chromium node tests/guitu-play.mjs
// Replay a first-visit exploration on the phone HUD. Walk only to named
// neighbours. No solution, compass, teleport, or writes to mechanism state.
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {entry,sections} from './guitu.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
 args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 const begin=Number(process.env.START||1)
 page.on('pageerror',e=>errors.push(e.message))
 const html=readFileSync('dist/index.html','utf8')
  .replace(';runFrames(frame)',';globalThis.trial=ui')
 await page.route('http://localhost/**',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.addInitScript(({s,at})=>localStorage.setItem('eidolon.infinite.3',JSON.stringify({
  s,at,count:0,visited:['a','o','n','room','out'],mem:[],stack:[]
 })),begin===1?{s:entry,at:'out'}:{s:sections[begin-1].s,at:sections[begin-1].at})
 await page.goto('http://localhost/')
 await page.locator('#third').tap()
 const draw=async()=>page.evaluate(()=>{
  const ui=window.trial,{g}=ui
  g.step(0);ui.refresh();ui.pins();ui.paint()
  return {at:g.at,h:g.s.link?9:g.s.home,time:g.time,n:g.count,ghost:g.s.sounding,
   available:[...document.querySelectorAll('#dock button')].map(b=>b.lastChild.textContent)}
 })
 let state=await draw()
 const walk=async to=>{
  await page.evaluate(to=>{
   const {g}=trial
   if(!g.edges.some(([a,b])=>a===to&&b===g.at||a===g.at&&b===to))throw Error(g.at+' 無法走到 '+to)
   const p=g.p[to],end=g.pos.clone().set(p.x,p.y,p.z)
   const y=end.clone().set(0,1,0)
   for(let i=0;g.pos.distanceTo(end)>.07;i++){
    if(i>600)throw Error('blocked '+to+' at '+g.pos.toArray()+' gap '+g.pos.distanceTo(end))
    const d=end.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(y,-g.cy)
    d.normalize();g.stick=[d.x,d.z];g.step(g.pos.distanceTo(end)<.3?1/90:1/30)
   }
   g.stick=[0,0];g.step(.1)
  },to)
  state=await draw();assert.equal(state.at,to)
 }
 const tap=async label=>{
  const i=state.available.indexOf(label)
  assert(i>=0,label+' @ '+JSON.stringify(state))
  await page.locator('#dock button').nth(i).tap({timeout:60000})
  await page.evaluate(()=>{
   const {g}=trial
   for(let j=0;g.anim||g.pending;j++){
    if(j>200)throw Error('action stalled')
    g.step(1/30)
   }
  })
  const old=state
  state=await draw()
  assert.equal(state.n,old.n+1,label+' @ '+JSON.stringify(old))
 }
 const play=async(h,route)=>{
  if(h<begin)return
  const start=state.time,wall=Date.now()
  let errors=0
  for(const step of route.split(' ')){
   if(process.env.LOG)console.log(step,state.at,state.n)
   if(step==='!'){
    assert.equal(state.h,h)
    assert(state.ghost,'wrong replay must leave a visible ghost contact')
    errors++
    if(process.env.QA&&errors===1){
     await page.evaluate(()=>trial.g.photo(true))
     await page.screenshot({path:process.env.QA+'/test-'+h+'-'+errors+'.jpg',timeout:90000})
    }
   }else if(/^[a-z]/.test(step))await walk(step)
   else await tap(step)
  }
  assert.equal(state.h,h+1)
  console.log('試走',h,'操作與行走秒數',+(state.time-start).toFixed(1),'實耗秒數',(Date.now()-wall)/1000,'試錯',errors)
 }
 await play(1,'tab 錄製殘影 out 收錄腳步 回放殘影 ! 重錄腳步 tab 收錄腳步 回放殘影 sideTab turn 折回')
 await play(2,'part 轉動岔橋 錄製殘影 sill 收錄腳步 回放殘影 ! part 轉動岔橋 重錄腳步 inlet 收錄腳步 回放殘影 ! part 轉動岔橋 回放殘影 ! turn 回放殘影 sill 扳動遠閘')
 await play(3,'錄製殘影 beam 收錄腳步 回放殘影 ! 重錄腳步 cove 收錄腳步 回放殘影 ! beam stall 托起橫梁 beam sill 重錄腳步 beam cove 收錄腳步 回放殘影 beam 撥開擋桿 catcher 接住橫梁')
 await play(4,'low 錄製殘影 catcher 收錄腳步 回放殘影 ! 重錄腳步 high 收錄腳步 catcher 回放殘影 ! high 收回殘影 回放殘影 low 回放殘影 catcher high heel 轉動背軸')
 await play(5,'錄製殘影 tooth 收錄腳步 回放殘影 ! 重錄腳步 heel axis 收錄腳步 回放殘影 ! heel 重錄腳步 axis 收錄腳步 回放殘影 tooth 鎖住逆齒 axis 翻橋')
 await play(6,'錄製殘影 brake raft 收錄腳步 回放殘影 ! 重錄腳步 brake axis weight 收錄腳步 回放殘影 ! axis brake 重錄腳步 axis weight 收錄腳步 回放殘影 ! 收回殘影 鬆開止輪 raft 回放殘影 拉回配重')
 await play(7,'錄製殘影 relay shoe 收錄腳步 回放殘影 ! relay raft 重錄腳步 relay 收錄腳步 回放殘影 peg 錄製後段 shoe 收錄腳步 回放後段 ! 收回殘影 peg 回放後段 relay shoe blade 翻橋')
 await play(8,'錄製殘影 eye 收錄腳步 回放殘影 ! blade 重錄腳步 eye westPin 收錄腳步 回放殘影 ! eye 轉動中銷 回放殘影 ! 收回殘影 blade 回放殘影 westPin 拉左索 blade 回放殘影 放下合流橋 hub 拉中索')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
