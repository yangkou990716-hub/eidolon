// Adapted from c/perf-baseline tests/style.mjs (5efed53).
// White model only. The live orthographic camera clamps pinch zoom to .7–2.
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core')
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const out=process.env.OUTPUT||'../qa/style'
mkdirSync(out,{recursive:true})
const width=1366,height=768
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM || '/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader']
})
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
    await page.evaluate(async () => {
      const {fogView}=await import('/fogView.js')
      const {basins}=await import('/fog.js')
      const {FogWalk}=await import('/fogWalk.js')
      const view=fogView(document.querySelector('canvas'))
      const {ren}=view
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
      // Match the reference shadow resolution only in the benchmark.
      const render=ren.render.bind(ren)
      ren.render=(scene,cam)=>{
        for(const light of scene.children)if(light.isDirectionalLight)light.shadow.mapSize.set(2048,2048)
        return render(scene,cam)
      }
      // Compare a hidden frame and two consecutive rings in every basin.
      window.sample=()=>{
        const rows=[]
        for(const b of basins){
          const game=new FogWalk(b)
          const frame=()=>{
            ren.info.reset()
            view.draw(game)
            const {triangles,calls}=ren.info.render
            return {triangles,calls,geometries:ren.info.memory.geometries}
          }
          const hidden=frame()
          game.act(0)
          const visible=frame()
          game.act(0)
          const again=frame()
          game.step(4)
          rows.push({name:b.name,hidden,visible,again,closed:frame()})
        }
        return rows
      }
      const g=new FogWalk(basins[5])
      // Walk to both banks, reverse the east hinge and return to the dial.
      for(const key of 'qwawqsdeqdeqwqseaq'){
        if(key==='q'||key==='e'){
          if(!g.act(Number(key==='e')))throw Error('回汀機關位置改變')
        }else{
          const [x,z]={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]}[key]
          for(let i=0;i<10;i++)g.step(.8/4.56,x,z)
        }
      }
      if(g.at!=='A'||!g.landed||!g.remaining)throw Error('回汀站位改變')
      view.yaw=-.68
      window.capture = zoom => {
        view.zoom=zoom
        ren.info.reset()
        view.draw(g)
        const {triangles,calls} = ren.info.render
        const jpeg = ren.domElement.toDataURL('image/jpeg',.95).split(',')[1]
        if (gl.getError() !== gl.NO_ERROR || textures.size !== ren.info.memory.textures)
          throw Error('Check WebGL allocations '+[textures.size,ren.info.memory.textures])
        return {jpeg,triangles,calls,bytes:[...textures.values()].reduce((a,b) => a+b,0)}
      }
    })
    for(const {name,hidden,visible,again,closed} of await page.evaluate(()=>window.sample())){
      assert.equal(hidden.calls,closed.calls,name)
      assert.equal(hidden.triangles,closed.triangles,name)
      // Three uploads the single deck geometry on the first visible frame.
      assert.equal(visible.geometries,hidden.geometries+1,name)
      assert.equal(closed.geometries,visible.geometries,name)
      assert.deepEqual(visible,again,name)
      assert.equal(visible.calls-hidden.calls,2,name) // main and shadow
      assert(visible.calls<=404&&visible.triangles<=1130164)
      console.log(name,hidden.calls,hidden.triangles,visible.calls,visible.triangles)
    }
    for(const [label,zoom] of [['遠景',.7],['中景',1.26],['近景',2]]){
      const name='水聲庫-'+label
      const {jpeg,triangles,calls,bytes}=await page.evaluate(z=>window.capture(z),zoom)
      assert([triangles,calls,bytes].every(n=>Number.isSafeInteger(n)&&n>0))
      assert(triangles<=1130164&&calls<=404&&bytes<=92370806,name)
      const image=Buffer.from(jpeg,'base64')
      assert(image.length>10000&&image.length<1000000)
      writeFileSync(out+'/'+name+'.jpg',image)
      console.log(name,width,height,triangles,calls,bytes)
    }
}finally{await browser.close()}
