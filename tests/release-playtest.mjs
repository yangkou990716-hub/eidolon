import assert from 'node:assert/strict'
import {install,load,ready,$} from './runtime.mjs'
import {journeyStart,names,search,options} from '../src/instrument.js'
import {courts,courtStart} from '../src/xuanshi.js'
import {book} from '../src/guide.js'

install(390,844)
const {ui}=await load('interface.js'),{g}=ui
const {T,v,cam}=await load('world.js')
await ready()
ui.start(true)
let linked=journeyStart,divider,reservoir
for(const [id,k] of search(linked,'a',s=>s.link).list){
 if(id==='g'&&!divider)divider=linked
 if(id==='r'&&!reservoir)reservoir=linked
 linked=options(linked,id)[k].next
}
assert(linked.link&&divider&&reservoir)
const court=i=>({...journeyStart,claw:1,channel:1,roll:2,...courtStart(i)})
const place=(at,s)=>{
 if(ui.sheet)ui.closeMap()
 if(ui.paused)ui.close()
 g.resetTo({at,s,count:100});g.intro=0
 g.visited=['a',at];g.stick=[0,0];g.keys={}
 g.step(.08);ui.refresh();ui.pins()
 return ui.paint()
}
const step=(seconds)=>{
 for(let i=0;i<Math.ceil(seconds*20);i++)g.step(.05)
 ui.refresh();ui.pins()
 return ui.paint()
}
const labelled=svg=>[...svg.matchAll(/<text\b[^>]*>(.*?)<\/text>/g)].map(m=>m[1]).join('')
const endpoints=(a,b)=>v(g.p[b].x-g.p[a].x,g.p[b].y-g.p[a].y,g.p[b].z-g.p[a].z)
function walk(dir,seconds){
 for(let i=0;i<Math.ceil(seconds*60);i++){
  const d=dir.clone().applyQuaternion(g.frame().invert()).applyAxisAngle(v(0,1,0),-g.cy).normalize()
  g.stick=[d.x,d.z]
  g.walk(1/60)
 }
 g.stick=[0,0]
 ui.refresh();ui.pins()
 return ui.paint()
}
const checks={
 court(){
  for(const i of [4,5,6]){
   const at=courts[i].id
   place(at,court(i))
   const view=step(10.2)
   assert(view.svg.includes('data-court="'+at+'"'),at+' 靜止時的石槽')
   assert(view.boxes.some(([id,x,y,w,h])=>id==='help'&&x>=0&&y>=0&&w>=44&&h>=44),at+' 可點的提示')
   $('help').click()
   assert.equal($('menu').dataset.page,'guide')
   ui.close()
  }
 },
 gate(){
  place('wedgeSill',linked)
  g.cy=g.yaw=-Math.PI/2
  step(.85)
  const gNode=g.city.nodes.wedgeSill
  gNode.updateWorldMatrix(true,true)
  for(const x of [-2.72,.45])for(const y of [.23,3.48]){
   const q=gNode.localToWorld(v(x,y,-4.65)).project(cam)
   assert(Math.abs(q.x)<.95&&Math.abs(q.y)<.81,'楔岩地門機關要完整入鏡')
  }
  ui.command(0)
  while(g.anim||g.pending)g.step(.08)
  const revealed=step(.16).svg
  assert.equal((revealed.match(/data-wedge-outline=/g)||[]).length,3,'一個白銷標記和兩個承口')
  assert.doesNotMatch(step(4).svg,/data-wedge-outline=/)
 },
 direction(){
  place('hub',linked)
  ui.openMap();ui.mapCommand('pin:wedgeSill')
  const sheet=ui.sheet
  const [,gx]=sheet.points.find(p=>p[0]==='wedgeSill'),[,hx]=sheet.points.find(p=>p[0]==='hub')
  const right=endpoints('hub','wedgeSill').applyQuaternion(cam.quaternion.clone().invert()).x
  assert.equal(Math.sign(gx-hx),Math.sign(right),'迴流臺局部圖的預設左右與當下鏡頭要相符')
  ui.closeMap()
  const marker=step(5).svg.match(/<g data-map-direction="wedgeSill">.*?<\/g>/)?.[0]
  assert(marker?.includes('楔岩地門'))
  assert.doesNotMatch(marker,/NaN|undefined/)
  const wrong=endpoints('hub','arc').normalize()
  assert.match(walk(wrong,.95).svg,/data-map-direction=/,'踏上星弧仍保留方向')
  walk(wrong.negate(),.95)
  assert.doesNotMatch(walk(endpoints('hub','wedgeSill').normalize(),1.1).svg,/data-map-direction=/,'踏上正確橋段後收起')
 },
 leaves(){
  place('lip',court(3));step(1.8)
  const origin=cam.position.clone(),body=g.foot.clone().addScaledVector(cam.up,1.0)
  const ray=new T.Raycaster(origin,body.clone().sub(origin).normalize(),0,origin.distanceTo(body)-.12)
  const amber=ray.intersectObject(g.city.root,true).some(({object,face})=>{
   const tint=object.geometry?.attributes.tint
   return tint&&face&&tint.getX(face.a)>.78&&tint.getY(face.a)<.54&&tint.getZ(face.a)<.29
  })
  const crown=g.city.arrowFoliage
  assert(crown?.userData.fade<.6,'遮住箭橋人物的紅葉需淡出，原鏡位紅葉相交 '+amber)
  place('rest',court(3))
  g.manual=true;g.cy=g.yaw=Math.PI
  step(1.8)
  assert(crown.userData.fade>.95,'視線清楚後應還原紅葉')
 },
 teaching(){
  place('g',divider)
  ui.say(names.g+' · '+book.g[0],10)
  const copy=labelled(ui.paint().svg)
  assert(copy.includes('對準岸邊的環後放開。'),'分水盤字幕應到句末')
  assert(copy.includes('「改水流」')&&!copy.includes('「水流轉向北渠」'),'教學沿用畫面按鈕名稱')
  const note='沿金線回到橋中央，先查看另一側的刻紋。慢慢把白石移到承口旁，再比對兩邊的記號，等機關停穩後放開。'
  ui.say(note,10)
  assert(labelled(ui.paint().svg).includes(note),'較長教學也要保留全句')
 }
}
let failures=0
for(const [label,check] of Object.entries(checks)){
 try{check();console.log('PASS',label)}
 catch(error){failures++;console.log('FAIL',label,error.message)}
}
assert.equal(failures,0)
