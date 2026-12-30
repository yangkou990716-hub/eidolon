// Isolated browser contexts. Time origin = start of navigation, not browser launch.
import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import assert from 'node:assert/strict'

let server, url = 'https://yangkou990716-hub.github.io/eidolon/?v=5c953d893686'
if (!process.argv.includes('--pages')) {
  const html = readFileSync('dist/index.html')
  server = createServer((req,res) => {
    if (req.url !== '/') return res.writeHead(404).end()
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
    res.end(html)
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  server.unref()
  url = 'http://127.0.0.1:'+server.address().port+'/'
}
const wasm = process.argv.includes('--wasm')
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM || '/usr/bin/chromium',
  args:[wasm ? '--disable-webgl' : '--enable-unsafe-swiftshader']
})
try {
  console.log(browser.version(), url)
  const samples = []
  for (let i=0;i<3;i++) {
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
    page.on('pageerror', e => console.error(e))
    await page.addInitScript(() => {
      // Remove user think time. Enter as soon as the actual button becomes enabled.
      const clock = {}
      const watch = new MutationObserver(() => {
        const enter = document.getElementById('third')
        if (!enter || enter.disabled) return
        watch.disconnect()
        clock.enter = performance.now()
        enter.click()
      })
      watch.observe(document, {subtree:true,childList:true,attributes:true})
      const raf = window.requestAnimationFrame.bind(window)
      // Require both a draw on the main canvas and the live HUD in the same frame.
      for (const [proto,method,backend] of [
        [WebGL2RenderingContext.prototype,'drawElements','WebGL 2'],
        [CanvasRenderingContext2D.prototype,'putImageData','WASM']
      ]) {
        const original = proto[method]
        proto[method] = function(...args) {
          const result = original.apply(this,args)
          if (clock.enter && this.canvas.id === 'view') clock.backend = backend
          return result
        }
      }
      window.requestAnimationFrame = fn => raf(t => {
        clock.backend = null
        fn(t)
        if (clock.submit || !clock.backend || document.getElementById('hud').hidden ||
            !document.querySelector('#glass svg')) return
        clock.submit = performance.now()
        const sample = {...clock}
        raf(() => {
          window.firstFrame = {...sample,next:performance.now()}
        })
      })
    })
    const response = await page.goto(url,{waitUntil:'commit'})
    assert(response.ok())
    await page.waitForFunction(() => window.firstFrame,null,{timeout:90000})
    const row = await page.evaluate(() => window.firstFrame)
    assert.equal(row.backend,wasm ? 'WASM' : 'WebGL 2')
    assert(row.enter < row.submit && row.submit <= row.next)
    samples.push(row)
    console.log(row.backend, ...['enter','submit','next'].map(k => Math.round(row[k])))
    await page.close()
  }
  for (const key of ['enter','submit','next']) {
    const sorted = samples.map(row => row[key]).sort((a,b) => a-b)
    console.log(key,'median ms',Math.round(sorted[1]))
  }
} finally {
  await browser.close()
  server?.close()
}
