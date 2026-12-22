// npm install --no-save --no-package-lock playwright-core@1.56.1
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844}})
 await p.goto(pathToFileURL(resolve('dist/index.html')).href)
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
 console.log('Pause, reverse wrap, forward wrap, transfer field and restoration passed')
}finally{await browser.close()}
