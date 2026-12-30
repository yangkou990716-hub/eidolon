// Replay the exploratory detours using the live joystick and phone buttons.
// Simulation seconds exclude deliberation. The solver only seeds the hub.
// Run with the same playwright-core and CHROMIUM as wedge-style.mjs.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {search,options,journeyStart} from '../src/instrument.js'
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core')
let s=journeyStart
const plan=search(s,'a',u=>u.link).list
for(const [id,k] of plan)s=options(s,id)[k].next
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.route('**/*',route=>{
 const path=new URL(route.request().url()).pathname
 if(path==='/')return route.fulfill({contentType:'text/html',body:read('src/page.html','utf8').split('<script type="module">')[0].replace('{{styles}}',read('src/style.css','utf8'))+'</body></html>'})
 if(/^\/[\w.-]+\.js$/.test(path))return route.fulfill({contentType:'text/javascript',body:read('src'+path)})
 return route.abort()
})
await page.goto('http://localhost/')
await page.evaluate(async ({s,count})=>{
 document.body.classList.add('iii')
 window.requestAnimationFrame=()=>0
 const {ui}=await import('/interface.js'),{g}=ui
 const {path}=await import('/instrument.js'),{v}=await import('/world.js')
 ui.start(true)
 g.resetTo({s,at:'hub',count});g.intro=0;g.visit('hub');g.signals=['court','pipe','mill','window']
 const $=id=>document.getElementById(id)
 const pos=id=>v(g.p[id].x,g.p[id].y,g.p[id].z)
 let seconds=0
 const tick=()=>{g.step(1/30);seconds+=1/30}
 window.paint=()=>{ui.refresh();ui.pins();ui.paint()}
 window.arrive=stop=>{
  const stick=$('stick'),r=stick.getBoundingClientRect(),target=pos(stop)
  if(!stick.hasPointerCapture(1))throw Error('stick capture')
  for(let n=0;n<900&&g.pos.distanceTo(target)>.30;n++){
   const d=target.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(v(0,1,0),-g.cy)
   d.y=0;d.normalize()
   stick.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,clientX:r.x+r.width/2+d.x*38,clientY:r.y+r.height/2+d.z*38}))
   tick()
  }
  if(g.at!==stop||g.pos.distanceTo(target)>.36)throw Error('stuck '+g.at+'→'+stop+' '+g.pos.distanceTo(target))
 }
 window.pathTo=id=>path(g.edges,g.at,id)?.slice(1)
 window.summary=()=>{
  for(let i=0;i<450&&(g.anim||g.pending||g.route.length);i++)tick()
  paint()
  return {seconds,at:g.at,stage:g.s.wedgeStage||0,caption:$('caption').textContent,
    seated:g.s.wedgeYoke||0,connected:g.edges.filter(e=>e.includes(g.at)).flat()}
 }
 for(let j=0;j<8;j++)tick()
 paint()
},{s,count:plan.length})

const state=()=>page.evaluate(()=>summary())
async function walk(id){
 const stops=await page.evaluate(id=>pathTo(id),id)
 assert(stops,id)
 for(const stop of stops){
  const b=await page.locator('#stick').boundingBox()
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2)
  await page.mouse.down()
  await page.mouse.move(b.x+b.width/2+1,b.y+b.height/2)
  try{await page.evaluate(stop=>arrive(stop),stop)}finally{await page.mouse.up()}
  await page.evaluate(()=>paint())
 }
}
async function press(cmd){
 const button=page.locator('#dock button').filter({hasText:cmd})
 assert.equal(await button.count(),1,cmd)
 const b=await button.boundingBox()
 await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
}
const trials=[
 ['交軸照石',2,'轉直軸進 扳橫軸進 扳橫軸回 轉直軸回 扳橫軸進 轉直軸進 +Saddle 升鏡','肩側導棧'],
 ['偏載穿榫',3,'送入 推入 +Load 右移 右移 轉穿榫 右移 右移 轉穿榫 右移 轉穿榫 +Saddle 送入','抵住槽邊 橫梁壓得低 柱縫太窄'],
 ['雙閂換光',5,'+Sill 轉直軸進 轉直軸回 扳橫軸進 轉直軸回 +North 扣上 +Saddle 切換 +Sill 轉直軸進 扳橫軸回 +Saddle 切換 升鏡','這端靠光束'],
 ['折返索',6,'+Load 左移 左移 +Pocket 放一格 扣入 +Lower +Pocket 繞兩輪 扣入 放一格 扣入 +Jaw 栓緊','通往底榫 不同高'],
 ['低嘴借力',7,'開楔口 開楔口 壓下 試推 +Load 左移 +Jaw 試推 收楔口 +Lower 落下','右端壓著叉尖 叉尖滑脫'],
 ['逆收吊舌',8,'+Jaw 勒緊 +Pocket 放一格 改繞 收一格 扣入 +Lower 繫上 +Jaw 勒緊 +Lower 繫上','索尾抵住輪緣 制輪太鬆'],
 ['繞肋背榫',9,'+Sight 乘臺繞左 乘臺回 扳橫軸進 乘臺繞右 轉直軸進 乘臺回 乘臺繞左 乘臺回 乘臺繞右 轉直軸回 乘臺回 扳橫軸回 乘臺繞右 轉直軸進 乘臺回 扳橫軸進 乘臺繞左 +Load 把斜索','門仍關著 低楔觀路'],
 ['壁楔回程',10,'+Curl 扳鉸座 +Wall 放鬆 +Anchor 壓入 開楔口 落下 +Wall 放鬆 +Anchor 開楔口 落下 收楔口 落下 +Upper 繫上 +Curl 扳鉸座','壁索的拉力 握力不足'],
]
await walk('wedgeSill')
let previous=await state()
for(const [name,stage,actions,check] of trials){
 const feedback=[]
 for(const action of actions.split(' ')){
  if(action.startsWith('+'))await walk('wedge'+action.slice(1))
  else await press(action)
  const current=await state()
  feedback.push(current.caption)
  if(current.caption.includes('制輪太鬆'))assert(current.connected.includes('wedgeJaw'))
 }
 const result=await state()
 for(const word of check.split(' '))assert(feedback.some(line=>line.includes(word)),name+' '+word)
 assert.equal(result.stage,stage,name)
 console.log(name,(result.seconds-previous.seconds).toFixed(2),'秒')
 previous=result
}
assert.equal(previous.seated,0)
await walk('hub')
const end=await state()
assert.equal(end.at,'hub')
assert(end.seconds-previous.seconds<23)
assert.deepEqual(errors,[])
console.log('走回迴流臺',(end.seconds-previous.seconds).toFixed(2),'秒')
}finally{await browser.close()}
