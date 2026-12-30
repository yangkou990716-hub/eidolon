// Chapter III layout audit. Run npm run build first; no game/save files are modified.
import assert from 'node:assert/strict'
import {wedgeGraph} from '../src/wedge.js'
import {names,journeyStart,options,bridges,path,area,search,measure} from '../src/instrument.js'

// Keep one reachable world state per station, including the optional memory branches.
// A fixture approaches from its neighbouring station when the socket allows it.
function stations(){
 const result=new Map()
 function trace(list,seed={s:journeyStart,at:'a',count:0,visited:['a'],stack:[]}){
  let {s,at,count}=seed,visited=new Set(seed.visited),stack=seed.stack.slice()
  const collect=()=>{
   const edges=bridges(s)
   for(const id of area(edges,at)){
    const route=path(edges,at,id)
    const key=s.small&&id==='room'?'room-model':s.mirror&&id==='i'?'i-mirror':id
    if(result.has(key))continue
    // Prefer the actual arrival edge; otherwise make a short out-and-back approach.
    const via=route.at(-2)||edges.find(e=>e[0]===id&&e[2]!=='oneway')?.[1]||edges.find(e=>e[1]===id)?.[0]||id
    result.set(key,{key,at:id,start:via,s,count,visited:[...new Set([...visited,...route,via])],stack:stack.slice(-72)})
   }
  }
  collect()
  for(const [id,index] of list){
   const route=path(bridges(s),at,id);assert(route,'unreachable command: '+id)
   for(const x of route)visited.add(x)
   stack.push({s,at:id,count})
   const next=options(s,id)[index]?.next;assert(next,'invalid action at '+id)
   s=next;at=id;count++;collect()
  }
  return {s,at,count,visited:[...visited],stack}
 }
 trace(search(journeyStart,'a').list)
 if(!result.has('z'))trace(search(journeyStart,'a',(_,a)=>a.has('z')).list)
 const jar=trace(search(journeyStart,'a',(s,a)=>s.water===2&&a.has('y')).list)
 trace(measure(jar.s),jar)
 if(!result.has('i-mirror')){
  const i=result.get('i'),index=options(i.s,'i').findIndex(x=>x.next?.mirror)
  if(index>=0)trace([['i',index]],i)
 }
 const entry=trace(search(journeyStart,'a',s=>s.link).list)
 const quarry=search(entry.s,'wedgeSill',(s,a)=>s.wedgeStage===10&&a.has('hub'),5000,wedgeGraph).list
 assert(quarry,'missing quarry route')
 trace(quarry,entry)
 // 只從新旅程可達的支線找其餘站點，避免把逆向止退當成入口。
 for(const id of Object.keys(names))if(!result.has(id)){
  const route=search(journeyStart,'a',(_,a)=>a.has(id)).list
  assert(route,'missing '+id)
  trace(route)
 }
 for(const id of Object.keys(names))assert(result.has(id),'missing '+id)
 assert(result.has('room-model'))
 return [...result.values()]
}
const fixtures=stations()
if(process.argv.includes('--stations'))console.log(fixtures.map(x=>x.key+': '+names[x.at]).join('\n'))

import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.split('=').slice(1).join('=')
const out=resolve(arg('out')||'results/hud')
const profiles=[[320,568,0,0,0,0],[390,844,47,0,34,0],[430,932,59,0,34,0],[844,390,0,47,21,47],[1366,768,0,0,0,0]]
const panels=['play','pause','map','journal','timing']
async function setup(browser,[width,height,top,right,bottom,left]){
 const mobile=width!==1366
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,locale:'zh-TW'})
 const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page)
 const insets={top,right,bottom,left}
 await page.addInitScript(()=>{
  const create=URL.createObjectURL.bind(URL),raf=requestAnimationFrame.bind(window)
  const links=[];window.__hudAudit={links}
  URL.createObjectURL=blob=>{const url=create(blob);if(blob.type==='text/javascript'&&blob.size<150000)links.push([blob,url]);return url}
  // Capture only the game's animation callback; advance a frame explicitly after arriving.
  // Keep browser layout, native fonts, hit testing and Playwright's own RAF untouched.
  window.requestAnimationFrame=fn=>fn.name==='tick'?(window.__hudAudit.frame=fn,0):raf(fn)
 })
 const html=await readFile(new URL('../dist/index.html',import.meta.url))
 await page.route('http://localhost/',route=>route.fulfill({contentType:'text/html',body:html}))
 await page.goto('http://localhost/')
 await page.waitForFunction(()=>!document.getElementById('third').disabled)
 await page.locator('#third').click()
 await page.evaluate(async()=>{
  const a=window.__hudAudit
  for(const [blob,url] of a.links)if((await blob.text()).includes('export const ui={g,start,'))a.ui=(await import(url)).ui;else if((await blob.text()).includes('export function chartClick('))a.chartClick=(await import(url)).chartClick
  if(!a.ui||!a.chartClick)throw Error('bundled interface export not found')
  a.links.length=0
  await document.fonts.ready
 })
 const readEdges=()=>page.evaluate(()=>Object.fromEntries(['top','right','bottom','left'].map(k=>[k,parseFloat(getComputedStyle(document.querySelector('#edges'))[k])])))
 const native=await readEdges()
 if(!arg('native')&&Object.values(insets).some(Boolean)){
  await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets})
  await page.evaluate(()=>window.dispatchEvent(new Event('resize')))
 }
 const actual=await readEdges();assert.deepEqual(actual,arg('native')?native:insets)
 return {ctx,page,cdp,insets:actual,native}
}
async function arrive(page,f){
 return page.evaluate(({f,layout})=>{
  const a=window.__hudAudit,{ui}=a,{g}=ui
  if(ui.sheet)ui.closeMap();ui.close()
  // Geometry-only sweep still runs the full HUD, DOM hit tests and map dispatch.
  if(layout)g.photo=()=>{}
  g.visited=f.visited.slice();g.stack=f.stack;g.memories=[];g.signals=[];g.marks={}
  g.resetTo({at:f.start,s:f.s,count:f.count});g.intro=0;g.won=false;g.time=20;g.savedAt=0
  g.visit(f.start);g.stick=[0,0];g.keys={}
  g.route=f.start===f.at?[]:[f.at]
  for(let i=0;i<1500&&g.route.length;i++)g.walk(1/60)
  const arrived=g.at===f.at&&g.pos.distanceTo(g.pos.clone().set(g.p[f.at].x,g.p[f.at].y,g.p[f.at].z))<.1
  if(!arrived)g.resetTo(f)
  // At the sun, wait for the epilogue to finish before inspecting normal controls.
  for(let i=0;i<(f.at==='end'?65:4);i++)g.step(.18)
  g.done=false;ui.say('',0);g.centre(true)
  ui.refresh();ui.pins();ui.paint()
  for(let j=0;j<26;j++)g.step(.18)
  a.frame(performance.now());ui.refresh();ui.pins();ui.paint()
  return {from:f.start,to:g.at,method:!arrived?'station-fixture':f.start===f.at?'isolated-fixture':'walk',metres:+g.odometer.toFixed(2)}
 },{f,layout:process.argv.includes('--layout')})
}
async function openPanel(page,name){
 await page.evaluate(name=>{
  const {ui}=window.__hudAudit
  if(ui.sheet)ui.closeMap();ui.close()
  const click=id=>document.getElementById(id).click()
  if(name==='map')click('map')
  if(name==='journal')click('track')
  if(name==='pause'||name==='timing')click('pause')
  if(name==='timing')Array.from(document.querySelectorAll('#menu button')).find(b=>b.textContent.trim()==='顯示效能').click()
  const actual=!document.getElementById('mapPane').hidden?'map':!document.getElementById('menu').hidden?document.getElementById('menu').dataset.page:'play'
  if(name!==actual)throw Error(name+' did not open: '+actual)
 },name)
}
async function run(){
 const {chromium}=createRequire(import.meta.url)('playwright-core')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:[process.argv.includes('--wasm')?'--disable-webgl':'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']})
 try{
  if(process.argv.includes('--self-test'))return await selfTest(browser)
  for(const profile of profiles){
   const size=profile.slice(0,2).join('x')
   if(arg('size')&&arg('size')!==size)continue
   const {ctx,page,cdp,insets,native}=await setup(browser,profile)
   try{
    for(const f of fixtures.filter(x=>!arg('station')||arg('station').split(',').includes(x.key))){
     const walk=await arrive(page,f)
     for(const panel of panels){await openPanel(page,panel);await inspect({page,cdp,size,f,panel,walk,insets,native})}
     console.log(size,f.key,walk.method)
    }
   }finally{await ctx.close()}
  }
 }finally{await browser.close()}
}

// Executed inside Chromium. Transparent SVG hit proxies are intentionally interactive;
// text is read from the painted SVG/HTML only, never from the invisible proxy captions.
function audit({panel,insets:S}){
 const menu=['pause','journal','timing'].includes(panel),root=document.querySelector(menu?'#menu':panel==='map'?'#mapPane':'#hud')
 const isScroll=menu&&root.scrollHeight>root.clientHeight+1
 const $=(sel,node=root)=>[...node.querySelectorAll(sel)],rnd=n=>+n.toFixed(1)
 const rect=r=>({l:r.left,t:r.top,r:r.right,b:r.bottom}),vp={l:0,t:0,r:innerWidth,b:innerHeight}
 const intersect=(a,b)=>({l:Math.max(a.l,b.l),t:Math.max(a.t,b.t),r:Math.min(a.r,b.r),b:Math.min(a.b,b.b)})
 const area=a=>a.r>a.l&&a.b>a.t,fmt=a=>Object.values(a).map(rnd).join(',')
 const intersection=(a,b)=>area(intersect(a,b))
 const findings=[],groups=new Set(),hits=[]
 const push=(type,element,metric,box)=>findings.push({type,element,metric,box:fmt(box)})
 const active=b=>b.checkVisibility()&&!b.disabled&&getComputedStyle(b).pointerEvents!=='none'
 const hit=(b,x,y)=>{const e=document.elementFromPoint(x,y);return b===e||b.contains(e)}
 // For an obstructed target measure continuous *actual* hit spans on a CSS-pixel grid.
 // Corners of round 44px buttons need not themselves be interactive. A clear central
 // 44px horizontal AND vertical span proves both dimensions without filling the corners.
 const span=(b,owns)=>{
  const cx=(b.l+b.r)/2,cy=(b.t+b.b)/2
  if(Array.from({length:44},(_,i)=>owns(cx+i-21.5,cy)&&owns(cx,cy+i-21.5)).every(Boolean))return null
  const cols=Array(Math.ceil(b.r-b.l)).fill(0)
  let w=0,h=0
  for(let y=b.t+.5;y<b.b;y++){let run=0
   for(let j=0;j<cols.length;j++){
    const x=b.l+j+.5,on=x<b.r&&owns(x,y);run=on?run+1:0;cols[j]=on?cols[j]+1:0
    w=Math.max(w,run);h=Math.max(h,cols[j]);if(w>=44&&h>=44)return null
   }
  }
  return [w,h]
 }
 for(const [i,b] of $('button,[role=button],#stick,summary').entries()){
  const r=rect(b.getBoundingClientRect()),visible=intersect(r,vp)
  if(!active(b)||!area(visible))continue // includes deliberately parked (-120,-80) hit proxies
  const w=r.r-r.l,h=r.b-r.t,label=(b.id?'#'+b.id+' ':'')+(b.ariaLabel||b.textContent.trim()||b.id)
  // For a scrollable menu compare intrinsic height, not the partial slice while scrolling.
  const dw=visible.r-visible.l,dh=isScroll?h:visible.b-visible.t
  if(dw<43.99||dh<43.99)push('touch',label+' ['+i+']',rnd(dw)+'×'+rnd(dh),r)
  const mx=(visible.l+visible.r)/2,my=(visible.t+visible.b)/2
  let owns=(x,y)=>hit(b,x,y)
  if(panel==='map'){
   const a=window.__hudAudit,sh=a.ui.sheet,n=sh.buttons.length
   const key=i<n?sh.buttons[i][0]:'pin:'+sh.labels[i-n]?.[0]
   owns=(x,y)=>a.chartClick(a.ui.g,sh,x,y)===key
  }
  if(owns(mx,my))hits.push([b,r])
  // Exact nominal hit rectangles + centre hit resolution (including the map's pointer dispatcher).
  // A missing centre is an occlusion candidate, not proof the player cannot hit another point.
  else if(!isScroll||b===document.elementFromPoint(mx,my)?.closest('button')||!document.elementFromPoint(mx,my)?.closest('.bookHead'))
   push('hit-centre',label+' ['+i+']','中心 '+rnd(mx)+','+rnd(my)+' 命中其他元素',r)
  if(dw>=43.99&&dh>=43.99&&!isScroll){
   const limits=span(visible,owns)
   if(limits)push('touch-effective',label+' ['+i+']','實際命中最長 '+limits.join('×')+' px（1 px 網格）',r)
  }
  if(panel==='play'){
   const group=b.closest('#controls')||['chapter','map'].includes(b.id)?'章名／工具列':b.closest('#dock')?'站上動作列':
    b.closest('#pins')?'方向標記':({track:'任務卡',stick:'搖桿',observe:'觀察',wheelPad:'機關儀表'})[b.id]||label
   groups.add(group)
  }
 }
 if(panel==='map'){
  const a=window.__hudAudit,s=a.ui.sheet,radius=Math.max(22,s.scale*2.5)
  for(const [id,x,y] of s.points){
   const b=intersect({l:x-radius,t:y-radius,r:x+radius,b:y+radius},vp);if(!area(b))continue
   const own=(u,v)=>a.chartClick(a.ui.g,s,u,v)==='pin:'+id
   const lim=span(b,own)
   if(lim){
    const i=s.labels.findIndex(v=>v[0]===id),alt=i>=0&&hits.some(([e])=>e===$('#mapKeys button')[s.buttons.length+i])
    push(alt?'map-marker-alt':'map-marker',id,'地圖圓點命中跨度 '+lim.join('×')+' px；'+(alt?'另有標籤入口':'無已驗證替代標籤'),b)
   }
  }
 }
 if(panel==='play'){
  // Passive readouts/captions that have no matching control, not decorative lines or glyphs.
  for(const b of $('#glass svg > rect')){
   const r=rect(b.getBoundingClientRect()),h=r.b-r.t,w=r.r-r.l
   if(h<28||h>100||w<70||!intersection(r,vp))continue
   const lines=$('#glass svg > text').filter(t=>{const q=rect(t.getBoundingClientRect());return (q.l+q.r)/2>r.l&&(q.l+q.r)/2<r.r&&(q.t+q.b)/2>r.t&&(q.t+q.b)/2<r.b})
   if(lines.length&&!hits.some(([,q])=>intersection(r,q)))groups.add('讀數／提示：'+lines.map(x=>x.textContent).join(' '))
  }
  if(groups.size>3)push('hud',[...groups].join('、'),groups.size+' 組（上限 3）',vp)
 }
 const lines=[],canvas=document.createElement('canvas').getContext('2d'),safe={l:S.left,t:S.top,r:innerWidth-S.right,b:innerHeight-S.bottom}
 const add=(node,label,id,r,scrollable)=>{
  const clip=node.closest('[clip-path]')?.getAttribute('clip-path')?.match(/#([^)]+)/)?.[1]
  let box=r
  if(clip){
   const q=document.getElementById(clip)?.querySelector('rect')
   if(q){const mx=node.getScreenCTM(),n=q.getBBox(),a=new DOMPoint(n.x,n.y).matrixTransform(mx),b=new DOMPoint(n.x+n.width,n.y+n.height).matrixTransform(mx)
    box=intersect(r,{l:a.x,t:a.y,r:b.x,b:b.y})
    if(!area(box))return // intentionally outside the map's pan/zoom window
    if(r.r-box.r+box.l-r.l+r.b-box.b+box.t-r.t>1)push('clip',label+' ['+id+']','SVG '+fmt(box),r)
   }
  }
  if(scrollable&&!intersection(r,vp))return
  let dx=Math.max(0,safe.l-r.l,r.r-safe.r),dy=Math.max(0,safe.t-r.t,r.b-safe.b)
  if(scrollable){ // not a defect if the text can be brought into the safe area by scrolling
   const max=root.scrollHeight-root.clientHeight,now=root.scrollTop
   if(r.t+now>=safe.t-.5&&r.b-(max-now)<=safe.b+.5&&!node.closest('.bookHead'))dy=0
  }
  if(dx>.5||dy>.5)push('safe',label+' ['+id+']','橫 '+rnd(dx)+'／縱 '+rnd(dy)+' px',r)
  if(area(intersect(box,vp)))lines.push({node,label,id,r:box})
 }
 for(const [i,t] of $('svg text').entries()){
  if(!t.checkVisibility()||!t.getNumberOfChars())continue
  const st=getComputedStyle(t),label=t.textContent.trim();if(!label)continue
  canvas.font=st.fontWeight+' '+st.fontSize+' '+st.fontFamily
  const m=canvas.measureText(t.textContent),p=t.getStartPositionOfChar(0),mx=t.getScreenCTM()
  const a=new DOMPoint(p.x-m.actualBoundingBoxLeft,p.y-m.actualBoundingBoxAscent).matrixTransform(mx)
  const b=new DOMPoint(p.x+m.actualBoundingBoxRight,p.y+m.actualBoundingBoxDescent).matrixTransform(mx)
  if(b.x>a.x&&b.y>a.y)add(t,label,'svg'+i,{l:a.x,t:a.y,r:b.x,b:b.y},false)
 }
 if(menu){
  const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  let n,i=0
  while(n=walk.nextNode()){
   const el=n.parentElement;if(el.closest('svg')||!n.textContent.trim()||!el.checkVisibility({opacityProperty:true}))continue
   const range=new Range();range.selectNodeContents(n)
   for(const raw of range.getClientRects()){
    const r=rect(raw);if(!area(r))continue
    const cx=Math.max(0,Math.min(innerWidth-1,(r.l+r.r)/2)),cy=Math.max(0,Math.min(innerHeight-1,(r.t+r.b)/2))
    const cover=document.elementFromPoint(cx,cy)?.closest('.bookHead')
    if(cover&&!cover.contains(el))continue // text scrolling behind opaque sticky header
    add(el,n.textContent.trim(),'html'+i++,r,isScroll)
    for(let a=el;a&&a!==root;a=a.parentElement){
     const s=getComputedStyle(a),c=rect(a.getBoundingClientRect())
     if((/hidden|clip/.test(s.overflowX)&&(r.l<c.l-1||r.r>c.r+1))||(/hidden|clip/.test(s.overflowY)&&(r.t<c.t-1||r.b>c.b+1)))
      push('clip',n.textContent.trim(),'祖先 '+a.tagName+' '+fmt(c),r)
    }
   }
  }
 }
 for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){
  const a=lines[i],b=lines[j],over=intersect(a.r,b.r),w=over.r-over.l,h=over.b-over.t
  if(w>1&&h>1&&intersection(over,vp))push('overlap',a.label+' ['+a.id+'] ↔ '+b.label+' ['+b.id+']',rnd(w)+'×'+rnd(h)+' px',over)
 }
 return {findings,groups:[...groups],scroll:root.scrollTop,textLines:lines.length,activeCentres:hits.length}
}


// Report mode is non-blocking; --strict fails on findings. Setup/coverage errors always fail.
// CHROMIUM_PATH=... node tests/hud.mjs --out=/tmp/hud [--size=390x844] [--station=room]
// --native=1 leaves CSS safe-area values unmodified (the default runs the named synthetic profiles).
const evidence=new Map()
async function inspect({page,cdp,size,f,panel,walk,insets,native}){
 assert.equal(await page.locator('#msg').isVisible(),false)
 assert.equal(await page.evaluate(()=>[innerWidth,innerHeight].join('x')),size)
 const dir=join(out,size)
 await mkdir(dir,{recursive:true})
 const state={size,station:f.key,name:names[f.at],panel,walk,insets,native,samples:[]}
 const limits=await page.evaluate(panel=>{
  const el=document.getElementById('menu')
  return ['journal','pause','timing'].includes(panel)?[el.scrollHeight-el.clientHeight,el.clientHeight]:[0,1]
 },panel)
 const offsets=new Set([0])
 for(let i=Math.floor(limits[1]*.56);i>0&&i<limits[0];i+=Math.floor(limits[1]*.56))offsets.add(i)
 offsets.add(limits[0])
 const seen=new Set()
 for(const y of offsets){
  if(y)await page.evaluate(y=>{document.getElementById('menu').scrollTop=y},y)
  const row=await page.evaluate(audit,{panel,insets})
  // A resting station without an action has only the pause icon and joystick.
  if(panel==='play'&&!row.textLines){
   assert(await page.locator('#pause').isVisible())
   assert(row.groups.includes('章名／工具列')&&row.activeCentres>0)
  }else assert(row.textLines>0,`empty ${size} ${f.key} ${panel}`)
  // Repeated rows at different scroll offsets in the same view only need one example.
  row.findings=row.findings.filter(x=>{const key=[x.type,x.element,x.metric].join('|');if(seen.has(key))return false;seen.add(key);return true})
  if((row.findings.length&&!process.argv.includes('--layout'))||(panel==='play'&&process.argv.includes('--shots'))){
   const file=f.key+'-'+panel+'-y'+y+'.jpg'
   const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:76,fromSurface:true,optimizeForSpeed:true})
   await writeFile(join(dir,file),Buffer.from(data,'base64'));row.shot=size+'/'+file
  }
  state.samples.push(row)
 }
 if(!evidence.has(size))evidence.set(size,[])
 const records=evidence.get(size);records.push(state)
 await writeFile(join(dir,'report.json'),JSON.stringify(records))
}

// A deterministic detector canary: no game source/snapshot is changed. Verify exact pass/fail
// boundaries and visibility exclusions independently of what happens to be broken on main.
async function selfTest(browser){
 const ctx=await browser.newContext({viewport:{width:320,height:568},deviceScaleFactor:1})
 try{
  const p=await ctx.newPage()
  await p.setContent(`<style>*{box-sizing:border-box}body{margin:0;font:16px sans-serif}
  #menu{position:fixed;inset:0}button{position:absolute;top:120px;width:44px;height:44px}
  svg{display:block}#small{width:43px;left:70px}#edge{position:absolute;left:1px;top:230px}
  #clipped{position:absolute;top:290px;width:12px;white-space:nowrap;overflow:hidden}</style>
  <section id="menu"><svg width="250" height="90"><text x="70" y="45">ABCD</text><text x="72" y="45">ABCD</text></svg>
  <button id="ok">OK</button><button id="small">X</button><button hidden>hidden</button>
  <button id="covered" style="left:140px;width:50px">Y</button><span style="position:absolute;top:120px;left:140px;width:20px;height:44px;background:white"></span><p id="edge">edge</p>
  <p id="clipped">clipped contents</p></section>`)
  const r=await p.evaluate(audit,{panel:'pause',insets:{top:0,right:0,bottom:0,left:8}})
  assert(r.findings.some(f=>f.type==='touch'&&f.element.includes('#small')&&f.metric==='43×44'))
  assert(!r.findings.some(f=>f.type==='touch'&&f.element.includes('#ok')))
  assert(r.findings.some(f=>f.type==='touch-effective'&&f.element.includes('#covered')&&f.metric.includes('30×44')))
  assert(r.findings.some(f=>f.type==='safe'&&f.element.startsWith('edge')))
  assert(r.findings.some(f=>f.type==='clip'&&f.element==='clipped contents'))
  assert(r.findings.some(f=>f.type==='overlap'&&f.element.includes('ABCD')))
  assert(!r.findings.some(f=>f.element.includes('hidden')))
  console.log('HUD canaries: 43/44 px, 50x44 proxy occluded to 30x44, overlap, clipped text, simulated safe edge and hidden controls passed.')
 }finally{await ctx.close()}
}
if(process.argv.includes('--self-test'))await run()
else if(!process.argv.includes('--stations')){
 await run()
 const views=[...evidence.values()].flat(),samples=views.flatMap(x=>x.samples),n=samples.reduce((a,x)=>a+x.findings.length,0)
 assert(views.length>0,'no matching views')
 console.log(JSON.stringify({views:views.length,samples:samples.length,findings:n,screenshots:samples.filter(x=>x.shot).length}))
 if(process.argv.includes('--acceptance')){
  const failures=views.flatMap(v=>v.samples.flatMap(s=>s.findings.filter(f=>
   f.type==='hud'||f.type==='map-marker'||v.panel==='map'&&['touch','touch-effective','hit-centre'].includes(f.type))))
  assert.deepEqual(failures,[],'常態畫面或地圖操作區未通過')
 }
 if(process.argv.includes('--strict')&&n)process.exitCode=1
}
