// npm install --no-save --no-package-lock playwright-core@1.56.1
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:[process.argv.includes('--wasm')?'--disable-webgl':'--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844}})
 await p.route('http://localhost/',route=>route.fulfill({contentType:'text/html',body:readFileSync('dist/index.html')}))
 await p.goto('http://localhost/')
 await p.locator('#third').click()
 await p.locator('#pause').focus()
 await p.keyboard.press('Enter')
 await p.locator('#menu').waitFor()
 const active=()=>p.evaluate(()=>document.activeElement.id)
 const item=()=>p.evaluate(()=>[...document.querySelectorAll('#menu button')].indexOf(document.activeElement))
 const last=await p.locator('#menu button').count()-1
 await p.keyboard.press('Shift+Tab')
 if(process.env.SHOT)await p.screenshot({path:process.env.SHOT})
 assert.equal(await item(),last,'Shift+Tab must wrap to the last visible menu button')
 await p.keyboard.press('Tab')
 assert.equal(await item(),0)
 await p.keyboard.press('Shift+Tab')
 assert.equal(await item(),last)
 await p.keyboard.press('Escape')
 assert.equal(await active(),'pause')
 await p.keyboard.press('Escape')
 await p.getByText('存檔與讀檔',{exact:true}).click()
 const field=p.locator('#menu textarea')
 await field.focus()
 await p.keyboard.press('Tab')
 assert(await p.evaluate(()=>document.activeElement.closest('#menu')!==null))
 await p.keyboard.press('Escape')
 assert.equal(await active(),'pause')
 const saved=()=>p.evaluate(()=>localStorage.getItem('eidolon.infinite.3'))
 for(const [width,height] of [[320,568],[390,844],[430,932],[844,390],[1366,768]]){
  await p.setViewportSize({width,height})
  await p.keyboard.press('Escape')
  await p.getByRole('button',{name:'存檔與讀檔'}).click()
  const before=await saved(),input=p.locator('#menu input[type=file]')
  const data=JSON.parse(await field.inputValue())
  data.count=37
  const file={name:'花園試玩紀錄.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))}
  const [picker]=await Promise.all([p.waitForEvent('filechooser'),p.getByText('選擇檔案',{exact:true}).click()])
  await picker.setFiles(file)
  const status=p.locator('#menu [role=status]')
  await status.filter({hasText:'尚未讀入'}).waitFor()
  assert.match(await status.textContent(),/花園試玩紀錄.*讀入並取代進度/)
  assert.equal(await input.inputValue(),'')
  assert.equal(await saved(),before)
  const confirm=p.getByRole('button',{name:'讀入並取代進度'})
  for(const el of [status,confirm]){
   const b=await el.boundingBox()
   assert(b.y>=0&&b.y+b.height<=height+1,JSON.stringify({width,height,b}))
  }
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-'+width+'.png'})
  if(width===1366){
   await confirm.click()
   await p.locator('#menu').waitFor({state:'hidden'})
   assert.equal(JSON.parse(await saved()).count,37)
  }else{
   await p.keyboard.press('Escape')
   assert.equal(await saved(),before)
  }
 }
 console.log('Pause, reverse wrap, forward wrap, transfer field and restoration passed')
}finally{await browser.close()}
