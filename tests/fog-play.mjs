import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {journeyStart} from '../src/instrument.js'
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>r.fulfill({body:readFileSync('dist/index.html'),contentType:'text/html'}))
 await page.addInitScript(()=>{
  window.elapsed=0
  window.requestAnimationFrame=fn=>{window.frame=fn;return 1}
  window.advance=(n=1,ms=16)=>{for(let j=0;j<n;j++)window.frame(window.elapsed+=ms)}
 })
 await page.goto('http://localhost/#fog')
 await page.waitForFunction(()=>window.frame!==undefined,null,{polling:50})
 const key='eidolon.infinite.3'
 const save=JSON.stringify({at:'o',s:journeyStart,count:4,visited:['a','o']})
 await page.evaluate(([k,d])=>{localStorage.setItem(k,d);advance()},[key,save])
 const read=()=>page.evaluate(()=>[window.elapsed,document.getElementById('chapter').innerText.replaceAll('\n',' '),document.getElementById('dock').innerText.replaceAll('\n',' ')])
 const tap=async selector=>{
  const r=await page.locator(selector).boundingBox()
  assert(r&&r.y>=0&&r.x>=0&&r.x+r.width<=390&&r.y+r.height<=844,selector)
  await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
 }
 const action=async c=>{
  if('wasd'.includes(c)){
   const rect=await page.locator('#stick').boundingBox()
   const x=rect.x+rect.width/2,y=rect.y+rect.height/2
   await page.mouse.move(x,y)
   await page.mouse.down()
   await page.mouse.move(x+(c==='a'?-34:c==='d'?34:0),y+(c==='w'?-34:c==='s'?34:0))
   await page.evaluate(()=>advance(10,800/4.56))
   await page.mouse.up()
  }else if(c==='!')await page.evaluate(()=>advance(1,5000))
  else if(c==='p'){
   const r=await page.locator('#dock button:nth-child(2)').boundingBox()
   await page.mouse.move(r.x+r.width/2,r.y+r.height/2)
   await page.mouse.down()
   await page.waitForTimeout(435)
   await page.evaluate(()=>advance())
   assert.match((await read())[1],/預演 · 待聽 1/)
   await page.mouse.up()
  }else if(c==='x'){
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),save)
   await tap('#dock button:last-child')
   await page.waitForFunction(()=>location.hash==='#III'&&!document.getElementById('hud').hidden,null,{polling:50})
   await page.evaluate(()=>advance())
   assert.equal(await page.locator('#title').isVisible(),false)
   const back=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
   assert.equal(back.at,'o');assert.equal(back.count,4)
   assert.deepEqual(back.s,JSON.parse(save).s)
   assert.deepEqual(back.visited,['a','o'])
   assert.deepEqual(errors,[])
   console.log('回第三章原存檔',back.at,back.count)
   return
  }else await tap({q:'#dock button:first-child',e:'#dock button:nth-child(2)',z:'#undo',m:'#overview',n:'#dock button:last-child'}[c])
  await page.evaluate(()=>advance())
 }
 // Routes contain detours. Exercise the shipped controls, without importing
 // the solver or writing game state. Joystick directions cover one span.
 // q ring, e drive, p hold preview, z undo, ! let mist close, m overview.
 const routes=[
  ['一折兩面','q ! w d p e q w a'],
  ['借岸','qweqd waq ds eqz azz a eqwqsd eeqww'],
  ['偏岸','qweeqz qdw qeq sa eq eqz awqsdew'],
  ['岔聲','qw eqz aa eqwdq eqz aseddedew'],
  ['水背','qw dqa eq a eq eq wq sde w'],
  ['回汀','qwawq m m sdeq d qeq wq sa eeq zz de a ee ww'],
  ['倒弦','qweq a eqeq w d eq e a q d e d e w'],
  ['應曉','qweqa eq d w d e q sadw e w q e q a q a']
 ]
 for(const [i,[name,keys]] of routes.entries()){
  const [t,title]=await read()
  assert(title.includes(name),title)
  const readings=[]
  for(const c of keys.replaceAll(' ','')){
   await action(c)
   if(c==='q'||c==='e')readings.push((await read())[1])
  }
  if(name==='回汀'){
   assert(readings.some(s=>s.includes('右方 · 單環已接通')))
   assert(readings.some(s=>s.includes('左方 · 雙環仍斷開')))
  }
  const [end,,dock]=await read(),last=i===routes.length-1
  assert(dock.includes(last?'返回第三章':'走向下一岸'),name+' 未抵達出口 '+dock)
  assert.deepEqual(errors,[])
  console.log(name,((end-t)/1000).toFixed(2)+' 模擬秒',keys)
  await action(last?'x':'n')
 }
}finally{await browser.close()}
