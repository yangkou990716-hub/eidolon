// Chapter III layout audit. Run npm run build first; no game/save files are modified.
import assert from 'node:assert/strict'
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
    const via=route.at(-2)||edges.find(e=>e[0]===id)?.[1]||edges.find(e=>e[1]===id)?.[0]||id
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
 for(const id of Object.keys(names))assert(result.has(id),'missing '+id)
 assert(result.has('room-model'))
 return [...result.values()]
}
const fixtures=stations()
if(process.argv.includes('--stations'))console.log(fixtures.map(x=>x.key+': '+names[x.at]).join('\n'))

import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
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
 await page.goto(new URL('../dist/index.html',import.meta.url).href)
 await page.waitForFunction(()=>!document.getElementById('third').disabled)
 await page.locator('#third').click()
 await page.evaluate(async()=>{
  const a=window.__hudAudit
  for(const [blob,url] of a.links)if((await blob.text()).includes('export const ui={g,start,')){a.ui=(await import(url)).ui;break}
  if(!a.ui)throw Error('bundled interface export not found')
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
 return page.evaluate(f=>{
  const a=window.__hudAudit,{ui}=a,{g}=ui
  if(ui.sheet)ui.closeMap();ui.close()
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
  a.frame(performance.now());g.photo(true);ui.refresh();ui.pins();ui.paint()
  return {from:f.start,to:g.at,method:!arrived?'station-fixture':f.start===f.at?'isolated-fixture':'walk',metres:+g.odometer.toFixed(2)}
 },f)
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
 const {chromium}=createRequire(import.meta.url)('playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-zygote']})
 try{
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
async function inspect({page}){
 assert.equal(await page.locator('#msg').isVisible(),false)
}
if(!process.argv.includes('--stations'))await run()
