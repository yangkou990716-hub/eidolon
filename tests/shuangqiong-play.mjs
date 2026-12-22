// npm install --no-save --no-package-lock playwright-core@1.56.1
// 以遊戲鐘計時。測試副本手動推進每一幀，正式單檔沒有測試入口。
// 手寫試走路線，問號是刻意選的錯路。移動只透過搖桿，不設定位置或進度。
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {journeyStart} from '../src/instrument.js'
const plans=[
 '進入模型 ?pin 回到房間 轉動房屋 翻轉內室 key 交叉繞索 room 轉動房屋 bolt 放下配重 room 進入模型 pin 抽出窗榫 room 回到房間',
 '展開側廊 進入模型 leaf 推石枕 推石枕 ?rim 推石枕 推石枕 rim 挪石楔 leaf 推石枕 room 回到房間 ?leaf 轉梁座 leaf 放下梁頭',
 '扳動側牆 room 進入模型 spur ?rim 反轉梁座 ?rim room 移開墊楔 spur rim 扣住鉸鏈',
 '轉動背屏 spur 移動照窗 移動照窗 leaf room 回到房間 spur ?穿索過拱 room 轉動拱門 seal ?穿索過拱 room 轉動拱門 leaf 穿索過拱',
 '捲索 捲索 room 進入模型 ?spur 回到房間 放索 leaf 捲索 room 進入模型 spur 移動滑輪 ?rim 移動滑輪 rim 改掛繩頭 改掛繩頭 spur room 回到房間 放索',
 '轉動分水口 轉動分水口 ?seal 轉動分水口 轉動分水口 進入模型 leaf ?rim 調整浮閥 rim 轉回水閘 leaf room 回到房間 轉動分水口 seal 拔起浮軸',
 '收短臂 room ?rim 進入模型 spur 移動偏軸 room 回到房間 rim 翻轉軸臂 ?leaf room 進入模型 leaf 轉長臂 轉長臂 room 回到房間 rim leaf 接合翼軸',
 '轉右翼 room 進入模型 ?spur rim 扣下葉 room 回到房間 spur 轉左翼 room 進入模型 spur ?扣上葉 room 轉止齒 轉止齒 spur 扣上葉 room 回到房間 收攏雙穹'
]
const s={...journeyStart,roll:2,claw:1,orbit:2,flip:1,gear:0,wheel:0,water:2,lift:2,
 valve:1,slide:1,tank:2,garden:1,gate:1,channel:1,brace:1}
const html=readFileSync('dist/index.html','utf8').replaceAll('runFrames(frame)','window.trial={g,refresh,paint}')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--disable-webgl']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 await page.route('http://localhost/',r=>r.fulfill({body:html,contentType:'text/html'}))
 page.on('pageerror',e=>console.error(e.message))
 await page.addInitScript(s=>localStorage.setItem('eidolon.infinite.3',JSON.stringify({s,at:'room',count:20,
  visited:['a','n','room'],stack:[]})),s)
 await page.goto('http://localhost/')
 await page.locator('#third').tap({timeout:12000})
 await page.waitForFunction(()=>window.trial!=null,null,{timeout:4000})
 const draw=()=>page.evaluate(()=>{
  const {g,refresh,paint}=window.trial
  for(let j=0;j<350;j++){g.step(1/30);if(!g.anim&&!g.pending)break}
  refresh();paint()
  return {at:g.at,t:g.time,h:g.s.hall,buttons:document.querySelector('#dock').innerText}
 })
 let p=await draw()
 for(const [index,plan] of plans.entries()){
  const start=p.t
  let errors=0
  for(const token of plan.split(' ')){
   const miss=token.startsWith('?'),action=token.replace('?','')
   if(process.env.TRACE)console.log(p.at,token,p.t.toFixed(1))
   if(/^[a-z]/.test(action)){
    const ok=await page.evaluate(({id,miss})=>{
     const {g}=window.trial,stick=document.querySelector('#stick'),box=stick.getBoundingClientRect()
     const from=g.at,before=g.pos.clone()
     const p=g.p[id],end=g.pos.clone().set(p.x,p.y,p.z),axis=g.pos.clone().set(0,1,0)
     const push=(end,n)=>{for(let j=0;j<n&&end.distanceTo(g.pos)>.12;j++){
      const dir=end.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(axis,g.s.small?0:-g.cy).normalize()
      stick.setPointerCapture=()=>{}
      stick.hasPointerCapture=()=>true
      stick.onpointerdown({pointerId:4,clientX:box.x+box.width/2+32*dir.x,clientY:box.y+box.height/2+32*dir.z})
      g.step(1/30)
     }}
     push(end,miss?36:210)
     const arrived=g.at===id&&end.distanceTo(g.pos)<=.12
     if(miss&&g.at===from)push(before,36)
     stick.onlostpointercapture()
     return arrived
    },{id:action,miss})
    assert.equal(ok,!miss,token+' 從 '+p.at)
   }else{
    const button=page.locator('#dock button').filter({hasText:action})
    assert.equal(await button.count(),1,token+' '+JSON.stringify(p))
    assert.equal(await button.getAttribute('aria-disabled')==='true',miss)
    await button.tap({timeout:4000,force:miss})
   }
   if(miss){
    errors++
    await page.evaluate(()=>window.trial.g.photo(true))
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+index+'-'+errors+'.jpg'})
   }
   p=await draw()
  }
  console.log(index+1,(p.t-start).toFixed(1),'秒',errors,'次試錯',p.at)
  assert.equal(p.h,index?index+1:0)
 }
 assert.equal(p.at,'room')
}finally{await browser.close()}
