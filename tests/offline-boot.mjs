// Exercise the shipped single-file loader and WASM with zero network.
// Object-URL module transport uses temporary file URLs because Node does
// not implement browser Blob-URL ESM. This is not a browser/Safari test.
import {install,ready,$,emit,tick} from './runtime.mjs'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {initial} from '../src/instrument.js'
const mode=process.argv[2]||'',provided=process.argv[3]
assert(['','#I','#II'].includes(mode))
const dir=mkdtempSync(join(process.cwd(),'.offline-test-'))
try{
 const dist=provided?resolve(provided):join(dir,'index.html')
 if(!provided)execFileSync('python3',['tools/standalone.py',dist])
 const html=readFileSync(dist,'utf8')
 assert.ok(!/<script[^>]*\bsrc\s*=/i.test(html))
 for(let ref of html.matchAll(/<link[^>]*href=["']([^"']+)["']/gi))assert.ok(ref[1].startsWith('data:'),ref[1])
 const mod=html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1]
 assert.ok(mod,'embedded entry missing')
 install(390,844,mode)
 const actual=globalThis.fetch,BlobType=globalThis.Blob,timeout=globalThis.setTimeout
 globalThis.setTimeout=(fn,ms,...args)=>{const timer=timeout(fn,ms,...args);if(ms>=30000)timer.unref();return timer}
 let denied=[],assets=0,upload=null
 globalThis.fetch=(url,...args)=>{
  if(!String(url).startsWith('data:')){denied.push(String(url));throw Error('Network is disabled for this test.')}
  assets++;return actual(url,...args)
 }
 globalThis.Blob=class extends BlobType{constructor(parts,options){super(parts,options);this.parts=parts}}
 const URLType=globalThis.URL
 let id=0
 globalThis.URL=class extends URLType{
  static createObjectURL(blob){
   if(blob.type==='text/javascript'){
    const file=join(dir,'module-'+ ++id +'.mjs'); writeFileSync(file,blob.parts.join(''));return pathToFileURL(file).href
   }
   upload=blob;return super.createObjectURL(blob)
  }
 }
 const failed=[]
 const AsyncFunction=(async()=>{}).constructor
 const links=await new AsyncFunction('showError',mod+'\nreturn links')(error=>failed.push(error))
 await ready()
 assert.deepEqual(failed,[])
 assert.ok(assets>=1,'WASM was not loaded offline')
 if(mode){
  assert.equal($('title').style.pointerEvents,'none')
  assert.equal($('hud').hidden,false)
  tick(performance.now()+33)
  assert.equal($('third').hidden,true)
  console.log(mode,'單檔入口執行、存檔路徑及 WASM 畫面正常；無遠端請求（Node 適配）。')
 }else{
  const {ui}=await import(links.get('./interface.js')),ren=(await import(links.get('./world.js'))).ren
  assert.ok(ren.soft)
  $('third').click()
  assert.ok(ui.g.live&&!$('hud').hidden)
  tick(performance.now()+33)
  emit('keydown','KeyM')
  assert.ok(ui.paused&&!$('mapPane').hidden)
  ui.closeMap();ui.menu('transfer')
  const items=$('menu').children.flatMap(n=>[n,...n.children||[]])
  items.find(n=>n.textContent==='下載存檔').click()
  const saved=JSON.parse(await upload.text())
  assert.ok(saved.s.study===1)
  const fixture={s:{...initial},at:'a',count:11,stack:[],marks:{},mem:[],visited:['a']}
  delete fixture.s.siphon;delete fixture.s.duet
  const text=items.find(n=>n.tagName==='TEXTAREA')
  text.value=JSON.stringify(fixture)
  items.find(n=>n.textContent==='讀入並取代進度').click()
  assert.equal(ui.g.count,11)
  assert.deepEqual(ui.g.s,initial)
  const persisted=localStorage.getItem('eidolon.infinite.3')
  assert.equal(JSON.parse(persisted).count,11)
  const Passage=(await import(links.get('./passage.js'))).Passage, reload=new Passage()
  assert.equal(reload.saved.count,11)
  assert.deepEqual(reload.saved.s,initial)
  // File origins / private modes may permit play but reject persistent writes.
  const oldWrite=localStorage.setItem
  try{
   localStorage.setItem=()=>{throw Error('No writable origin storage')}
   ui.start(true)
   ui.menu('transfer')
   assert.equal(ui.g.persisted,false)
   assert.match($('menu').textContent,/無法保留瀏覽器存檔/)
   $('menu').children.flatMap(n=>[n,...n.children||[]]).find(n=>n.textContent==='下載存檔').click()
   assert.equal(JSON.parse(await upload.text()).count,0)
   assert.equal(localStorage.getItem('eidolon.infinite.3'),persisted)
  }finally{localStorage.setItem=oldWrite}
  console.log('III 單檔入口、軟體繪圖、地圖、匯出 Blob、舊資料讀回與禁用儲存時仍可匯出通過；無遠端請求（Node 適配）。')
 }
 assert.deepEqual(denied,[])
 process.exitCode=0
}finally{rmSync(dir,{recursive:true,force:true})}
