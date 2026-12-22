// WebGL instrumentation and scales adapted from c/perf-baseline tests/style.mjs (5efed53).
// Run with playwright-core and CHROMIUM. OUTPUT defaults to ../qa.
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core')
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {search, options, journeyStart} from '../src/instrument.js'
import {wedgeGraph} from '../src/wedge.js'
import assert from 'node:assert/strict'

const qa = process.env.OUTPUT || '../qa'
const at='wedgeSill',width=1366,height=768,yaw=-.64,pitch=.48
let s=journeyStart,count=0
for(const [id,k] of search(s,'a',u=>u.link).list){s=options(s,id)[k].next;count++}
for(const [id,k] of search(s,'wedgeSill',u=>u.wedgeStage===5,5000,wedgeGraph).list){
  s=options(s,id)[k].next;count++
}
mkdirSync(qa + '/style', {recursive:true})
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM || '/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader']
})
const rows = []
try {
    const page = await browser.newPage({viewport:{width,height}})
    // Serve only game modules in an isolated page, without the title/HUD or animation loop.
    await page.route('**/*', route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/') return route.fulfill({contentType:'text/html',body:'<canvas id="view"></canvas>'})
      if (/^\/[\w.-]+\.js$/.test(path))
        return route.fulfill({contentType:'text/javascript',body:readFileSync('src'+path)})
      return route.abort()
    })
    await page.goto('http://localhost/')
    await page.evaluate(async ({s,count,at,yaw,pitch}) => {
      const {DefaultLoadingManager:loader} = await import('/three.module.min.js')
      const ready = new Promise((resolve,reject) => {
        loader.onLoad = resolve
        loader.onError = reject
      })
      const {cam,ren,v,shadows} = await import('/world.js')
      const {Passage} = await import('/passage.js')
      if (!ren.isWebGLRenderer) throw Error('WebGL 2 required')
      await ready
      // Track allocated WebGL textures, not JPEG payloads or JS texture objects.
      // Fail on an unknown format/path rather than silently underestimating it.
      const gl = ren.getContext()
      const textures = new Map()
      const bytes = new Map([
        [gl.RGBA8,4], [gl.SRGB8_ALPHA8,4], [gl.RGBA,4], [gl.DEPTH_COMPONENT24,4]
      ])
      function allocate(target,levels,format,w,h) {
        if (target !== gl.TEXTURE_2D || !bytes.has(format) || !w || !h)
          throw Error('Unsupported texture '+[target,levels,format,w,h])
        let size = 0
        for (let i=0;i<levels;i++) {
          size += w*h*bytes.get(format)
          w = Math.max(1,w>>1)
          h = Math.max(1,h>>1)
        }
        textures.set(gl.getParameter(gl.TEXTURE_BINDING_2D),size)
      }
      function track(method,observe) {
        const original = gl[method].bind(gl)
        gl[method] = (...args) => {
          observe(...args)
          return original(...args)
        }
      }
      track('deleteTexture',t => textures.delete(t))
      track('texStorage2D',allocate)
      track('texImage2D',(target,level,format,w,h,...rest) => {
        if (level || !rest.length || rest.length < 4) throw Error('Unexpected texture upload')
        allocate(target,1,format,w,h)
      })
      ren.info.autoReset = false
      shadows(2048)
      ren.setPixelRatio(1)
      ren.setSize(innerWidth,innerHeight,false)
      cam.aspect = innerWidth/innerHeight
      const g = new Passage()
      g.start(true)
      g.resetTo({s,count,at})
      g.yaw = g.cy = yaw
      g.pitch = g.cp = pitch
      g.zoom = g.cz = 19
      g.intro = 0
      g.time = 9
      g.manual = true
      for (let j=0;j<48;j++) g.step(1/12)
      g.city.detail(false,g.foot)
      const eye=cam.position.clone()
      if(g.pos.distanceTo(v(-148,0,-50))>.001)throw Error('地門站位改變')
      const subject = g.pos.clone().addScaledVector(cam.up,.93)
      window.capture = scale => {
        // Scale about the traveller to preserve their screen position.
        cam.position.copy(eye).sub(subject).multiplyScalar(scale).add(subject)
        cam.updateMatrixWorld()
        ren.info.reset()
        g.photo(true) // both shadow and main passes
        const {triangles,calls} = ren.info.render
        const jpeg = ren.domElement.toDataURL('image/jpeg',.95).split(',')[1]
        if (gl.getError() !== gl.NO_ERROR || textures.size !== ren.info.memory.textures)
          throw Error('Check WebGL allocations '+[textures.size,ren.info.memory.textures])
        return {jpeg,triangles,calls,bytes:[...textures.values()].reduce((a,b) => a+b,0)}
      }
    }, {s,count,at,yaw,pitch})
    for (const [label,scale] of [['遠景',1.8],['中景',1],['近景',.48]]) {
      const name = '楔岩索廊-'+label
      const {jpeg,triangles,calls,bytes} = await page.evaluate(k => window.capture(k),scale)
      assert([triangles,calls,bytes].every(n => Number.isSafeInteger(n) && n > 0))
      rows.push({name,triangles,calls,bytes})
      const image = Buffer.from(jpeg,'base64')
      assert(image.length > 10000)
      writeFileSync(qa+'/style/'+name+'.jpg',image)
      console.log(name,at,width,height,triangles,calls,bytes)
    }
    await page.close()
} finally {
  await browser.close()
}
for(const r of rows)assert(r.triangles<=1130164&&r.calls<=404&&r.bytes<=92370806,r.name)
