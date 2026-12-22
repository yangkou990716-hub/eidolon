// Reuse npm run gallery's III.1 lens records on the actual WebGL 2 path.
// Run from the repo root. Optional argument: one region (1–6).
import {chromium} from 'playwright-core'
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {regions, initial, search, options, zones} from '../src/instrument.js'
import assert from 'node:assert/strict'

const qa = process.env.OUTPUT || '../qa'
const lenses = JSON.parse(readFileSync(qa + '/pairs/lens.json'))
const scenes = [
  ['01-court', 0, 'a', 390, 844, 0, .51],
  ['10-orbit', 3, 'n', 1366, 768, .17, .56],
  ['11-garden', 15, 'g', 430, 932, -1, .65],
  ['12-house', 24, 'room', 844, 390, -.21, .5],
  ['14-home', 31, 'hub', 1366, 768, -.68, .76],
  ['15-dawn', 39, 'o', 1920, 1080, 0, .49]
]
const selected = process.argv[2]
if (selected) assert.match(selected, /^[1-6]$/)
const states = [initial]
for (const [id, index] of search(initial, 'a').list)
  states.push(options(states.at(-1), id)[index].next)

mkdirSync(qa + '/style', {recursive:true})
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM || '/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader']
})
const rows = []
try {
  for (const [i, [title,count,at,width,height,yaw,pitch]] of scenes.entries()) {
    if (selected && Number(selected) !== i+1) continue
    const lens = lenses.find(l => l.title === title)
    const s = states[count]
    assert.equal(s.final ? 5 : zones[at], i)
    assert.equal(lens.aspect, width / height)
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
    await page.evaluate(async ({s,count,at,yaw,pitch,lens}) => {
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
      cam.aspect = lens.aspect
      const g = new Passage()
      g.start(true)
      g.resetTo({s,count,at})
      g.yaw = g.cy = yaw
      g.pitch = g.cp = pitch
      g.zoom = g.cz = 16.8
      g.intro = 0
      g.time = 9
      g.manual = true
      for (let j=0;j<48;j++) g.step(1/12)
      if (g.pos.distanceTo(v(...lens.standing)) >= .001) throw Error('Gallery position mismatch')
      g.city.detail(false,g.foot)
      cam.quaternion.fromArray(lens.rotation)
      cam.up.fromArray(lens.up)
      cam.fov = lens.fov
      cam.updateProjectionMatrix()
      const subject = g.pos.clone().addScaledVector(cam.up,.93)
      window.capture = scale => {
        // Scale about the traveller to preserve their screen position.
        cam.position.fromArray(lens.eye).sub(subject).multiplyScalar(scale).add(subject)
        cam.updateMatrixWorld()
        ren.info.reset()
        g.photo(true) // both shadow and main passes
        const {triangles,calls} = ren.info.render
        const jpeg = ren.domElement.toDataURL('image/jpeg',.95).split(',')[1]
        if (gl.getError() !== gl.NO_ERROR || textures.size !== ren.info.memory.textures)
          throw Error('Check WebGL allocations '+[textures.size,ren.info.memory.textures])
        return {jpeg,triangles,calls,bytes:[...textures.values()].reduce((a,b) => a+b,0)}
      }
    }, {s,count,at,yaw,pitch,lens})
    for (const [label,scale] of [['遠景',at === 'n' ? 1.35 : 1.8],['中景',1],['近景',.48]]) {
      const name = regions[i]+'-'+label
      const {jpeg,triangles,calls,bytes} = await page.evaluate(k => window.capture(k),scale)
      assert([triangles,calls,bytes].every(n => Number.isSafeInteger(n) && n > 0))
      rows.push({name,triangles,calls,bytes})
      const image = Buffer.from(jpeg,'base64')
      assert(image.length > 10000)
      writeFileSync(qa+'/style/'+name+'.jpg',image)
      console.log(name,title,width,height,triangles,calls,bytes)
    }
    await page.close()
  }
} finally {
  await browser.close()
}
if (!selected) {
  assert.equal(new Set(rows.map(r => r.name)).size,18)
  for (const metric of ['triangles','calls','bytes']) {
    const max = Math.max(...rows.map(r => r[metric]))
    console.log(metric,'max',max,'limit',Math.floor(max*11/10))
  }
}
