"""After npm run build, run with Python Playwright and a WebGL 2 Chromium.
CHROMIUM may point at a local executable. Only a temporary HTML copy is instrumented.
"""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

out = Path('docs/inertia')
out.mkdir(parents=True, exist_ok=True)
source = Path('dist/index.html').read_text()
# Keep all camera and renderer access out of the shipped game.
probe = """window.loadModule=name=>import(links.get('./'+name))
pack['./inertiaPlay.js']+=`
window.frameTest=(y,p,z)=>{
  yaw=y;pitch=p;zoom(z)
  return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const {triangles,calls}=renderer.info.render
    resolve({eye:cam.position.toArray(),rotation:cam.quaternion.toArray(),up:cam.up.toArray(),
      bounds:[cam.left,cam.right,cam.top,cam.bottom],zoom:cam.zoom,
      standing:model.discGroup.position.toArray(),triangles,calls})
  })))
}`
"""
# The six poses follow tests/gallery.mjs. Use the same viewport and full detail
# for all six. Read the final colour pass after Three's automatic info reset.
reference = """async () => {
 const {ui}=await loadModule('interface.js')
 const {ren}=await loadModule('world.js')
 const {initial,search,options,bridges,path,regions}=await loadModule('instrument.js')
 if(ren.soft)throw Error('WebGL 2 required')
 ui.start(true)
 const {g}=ui,states=[{s:initial,at:'a',count:0,visited:['a']}]
 for(const [at,k] of search(initial,'a').list){
   const a=states.at(-1),walk=path(bridges(a.s),a.at,at)
   states.push({s:options(a.s,at)[k].next,at,count:a.count+1,visited:[...new Set([...a.visited,...walk])]})
 }
 ren.setPixelRatio(1)
 ren.setSize(innerWidth,innerHeight,false)
 const poses=[[0,'a',0,.51],[3,'n',.17,.56],[15,'g',-1,.65],[24,'room',-.21,.5],[31,'hub',-.68,.76],[39,'o',0,.49]]
 return poses.map(([n,at,yaw,pitch],index)=>{
   const state=states[n]
   g.resetTo({...state,at})
   g.visited=[...new Set([...state.visited,at])]
   g.stack=states.slice(0,n)
   g.yaw=g.cy=yaw;g.pitch=g.cp=pitch;g.zoom=g.cz=16.8;g.intro=0;g.time=9;g.savedAt=0
   g.observe=false;g.manual=true;g.focus.copy(g.pos)
   for(let i=0;i<48;i++)g.step(1/12)
   g.city.detail(false,g.foot)
   g.photo(true)
   const {triangles,calls}=ren.info.render
   return {name:regions[index],n,at,yaw,pitch,triangles,calls}
 })
}"""

def save_lens(results):
    # Keep each pose on a single line so reference changes are easy to review.
    rows = []
    for name, data in results.items():
        if name in ('shots','chapter3'):
            value = '[\n    ' + ',\n    '.join(json.dumps(pose,ensure_ascii=False) for pose in data) + '\n  ]'
        else:
            value = json.dumps(data)
        rows.append('  '+json.dumps(name)+': '+value)
    (out/'lens.json').write_text('{\n'+',\n'.join(rows)+'\n}\n')

with TemporaryDirectory() as temp, sync_playwright() as pw:
    file = Path(temp, 'capture.html')
    file.write_text(source.replace('const links=new Map;', 'const links=new Map;\n'+probe))
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
        args=['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width':844,'height':390}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(file.as_uri() + '#inertia-8')
    page.wait_for_function('!!window.frameTest')
    page.evaluate('document.fonts.ready')
    shots = []
    for title,yaw,pitch,zoom in [('far',0,.88,.91),('mid',.42,1.15,1.42),('near',-.42,.64,2.25)]:
        data = page.evaluate('args=>frameTest(...args)', [yaw,pitch,zoom])
        page.screenshot(path=out/(title+'.png'))
        shots.append(dict(title=title,stage=8,yaw=yaw,pitch=pitch,**data))
    page.goto(file.as_uri()+'?chapter=3')
    page.wait_for_function("!document.getElementById('third').disabled")
    base = page.evaluate(reference)
    browser.close()
    assert not errors, errors
    for field in ['triangles','calls']:
        assert 0 < max(r[field] for r in shots) <= 1.1*max(r[field] for r in base)
    results = dict(viewport=[844,390],dpr=1,renderer='WebGL 2',frame='colour pass',shots=shots,chapter3=base)
    save_lens(results)
    print([(r['triangles'],r['calls']) for r in shots+base])
