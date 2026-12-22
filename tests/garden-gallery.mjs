// 固定三鏡使用舊存檔。另沿實際旅程量西渠、八潭的上下岸與翻荷渡閘。
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {journeyStart,options,search} from '../src/instrument.js'
import {pools} from '../src/garden.js'

const out=(process.env.OUTPUT||'../qa')+'/garden'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:430,height:932}})
 await page.route('**/*',route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/')return route.fulfill({contentType:'text/html',body:'<canvas id="view"></canvas>'})
  if(/^\/[\w.-]+\.js$/.test(path))return route.fulfill({contentType:'text/javascript',body:readFileSync('src'+path)})
  return route.abort()
 })
 await page.goto('http://localhost/')
 await page.evaluate(async()=>{
  const {DefaultLoadingManager:loader}=await import('/three.module.min.js')
  const ready=new Promise((resolve,reject)=>{loader.onLoad=resolve;loader.onError=reject})
  const {cam,ren,shadows}=await import('/world.js')
  const {Passage}=await import('/passage.js')
  await ready
  if(!ren.isWebGLRenderer)throw Error('需要硬體繪圖')
  ren.info.autoReset=false
  shadows(2048)
  ren.setPixelRatio(1);ren.setSize(innerWidth,innerHeight,false)
  cam.aspect=innerWidth/innerHeight
  const g=new Passage()
  g.start(true)
  window.shoot=({s,at,to})=>{
   g.resetTo({s,at,count:1});g.time=9;g.intro=0;g.faceTo(to)
   if(s.pool){g.manual=true;g.zoom=24;g.pitch=.68}
   g.cy=g.yaw;g.cp=g.pitch;g.cz=g.zoom
   for(let j=0;j<48;j++)g.step(1/12)
   g.city.detail(false,g.foot)
   ren.info.reset();g.photo(true)
   const {triangles,calls}=ren.info.render
   return {jpeg:ren.domElement.toDataURL('image/jpeg',.93).split(',')[1],triangles,calls}
  }
 })
 const rows=[]
 async function shot(name,s,at,to){
  const {jpeg,triangles,calls}=await page.evaluate(d=>window.shoot(d),{s,at,to})
  assert(triangles>0&&triangles<=1130164&&calls>0&&calls<=404,name+' '+triangles+' '+calls)
  if(name==='逆潮-實岸'){
   // 星儀光暈穿入鏡頭時，全畫面紅綠通道平均值達 247、252，青色水尺也被洗白。
   const {channels:[red,green]}=await sharp(Buffer.from(jpeg,'base64')).stats()
   assert(red.mean<225||green.mean<225,'星儀光暈遮住逆潮泉眼')
  }
  writeFileSync(out+'/'+name+'.jpg',Buffer.from(jpeg,'base64'))
  rows.push({name,triangles,calls})
  console.log(name,triangles,calls)
 }
 let s=journeyStart
 for(const [id,k] of search(s,'a',u=>u.lift===2).list)s=options(s,id)[k].next
 await shot('西渠-乾槽',s,'g','m')
 const wet=options(s,'g')[0].next
 await shot('西渠-引水',wet,'g','m')
 await shot('西渠-蓄水池',wet,'m','r')
 s=options(s,'s')[0].next
 for(const name of pools.slice(1)){
  let first=true
  for(const [id,k] of search(s,'s',u=>u.bloom).list){
   const n=options(s,id)[k].next
   if(first&&id==='lotus'){
    await shot(name+'-實岸',s,'s','lotus')
    await shot(name+'-影岸',n,'shade','lotus')
    first=false
   }
   if(s.pool===5&&id==='bank'&&n.bud)await shot(name+'-渡閘',n,'bank','shade')
   if(s.pool===3&&id==='lotus'&&n.bud&&n.under)await shot(name+'-高潮',n,'shade','lotus')
   s=n
  }
  if(s.under)s=options(s,'lotus')[0].next
  s=options(s,'s')[0].next
 }
 assert.equal(rows.length,21)
 writeFileSync(out+'/views.json',JSON.stringify(rows,null,2)+'\n')
}finally{await browser.close()}
