import {basins,aligned,remembered} from './fog.js'
import {FogWalk} from './fogWalk.js'
import {fogView} from './fogView.js'
import {runFrames} from './frame.js'
import * as sound from './echo.js'

const $=id=>document.getElementById(id)
const canvas=$('view'),stick=$('stick'),dock=$('dock'),controls=$('controls'),chapter=$('chapter')
const undo=$('undo'),overview=$('overview'),name=$('name')
const view=fogView(canvas),keys=new Set(),pointers=new Map()
let game,index=0,axis=[0,0],last,hold,preview,previous=''
// Use the existing touch controls directly. The chapter's SVG overlay is absent.
$('title').hidden=true
document.body.append(controls,dock,chapter)
controls.replaceChildren(undo,overview)
controls.style.display=dock.style.display='flex'
$('hud').replaceChildren(stick)
$('hud').hidden=false
function button(label,action){
 const b=document.createElement('button')
 b.textContent=label
 b.onclick=action
 dock.append(b)
 return b
}
const reading=document.createElement('small')
reading.setAttribute('role','status')
chapter.append(reading)
let result=''
const bell=button('敲鐘',()=>act(0))
// The touch dock is right-aligned. Keep the bell under the same thumb
// when landing makes a bridge or the next shore available.
bell.style.order='1'
const drive=button('',e=>{if(!e.detail)act(1)})
const onward=button('走向下一岸',()=>{
 if(!game.done)return
 if(index+1<basins.length){index++;enter()}
 else{location.replace('#fog-return');location.reload()}
})
function center(){
 view.yaw=0;view.zoom=1;view.overhead=false
 overview.setAttribute('aria-pressed','false')
}
function enter(){
 release()
 center()
 game=new FogWalk(basins[index])
 $('number').textContent='水聲庫　'+(index+1)+' / '+basins.length
 onward.textContent=index+1<basins.length?'走向下一岸':'返回第三章'
 result=previous=''
}
// Match the bank and span markings, even when the audio is muted.
function bankAt(id){
 const {lanes}=game.basin
 const index=lanes.findIndex(l=>l.voice===id)
 if(index<0)return
 const double=lanes.slice(0,index).some(l=>l.voice)
 return {index,lane:lanes[index],name:double?'雙環':'單環',tone:double?'orbit':'slide'}
}
function changes(before,after){
 let joined=0,cut=0,quiet=0
 for(const [i,lane] of game.basin.lanes.entries()){
  if(aligned(before,lane)===aligned(after,lane))continue
  if(!remembered(after,i)){
   if(aligned(after,lane))quiet++
  }else if(aligned(after,lane))joined++
  else cut++
 }
 return [joined&&'接 '+joined,cut&&'斷 '+cut,quiet&&'待聽 '+quiet].filter(Boolean).join('，')||'通路未變'
}
function act(k){
 if(preview)return
 const before=game.s
 const action=game.act(k)
 if(!action)return
 sound.start()
 if(k===0){
  sound.bell(293.66,0,.075)
  const p=game.basin.poses[action.answer??action.echo]
  const right=(p.x-game.pos.x)*Math.cos(view.yaw)-(p.z-game.pos.z)*Math.sin(view.yaw)
  const bank=action.answer&&bankAt(game.at)
  sound.coupling(bank?.tone??'wheel',right/8,1.8)
  const pan=right>1?'右方':right< -1?'左方':'正中'
  result=bank?pan+' · '+bank.name+(aligned(game.s,bank.lane)?'已接通':'仍斷開'):pan+'有回音'
 }else{
  sound.coupling(action.kind==='turn'?'wheel':'hinge',0,.7)
  result=action.kind==='turn'?'轉盤 · 第'+(game.s.r+1)+'刻':game.s.f?'橋背朝上':'橋面朝上'
  result+=' · '+changes(before,game.s)
 }
 previous=''
}
chapter.onclick=center
chapter.setAttribute('aria-label','回正鏡頭')
chapter.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')center()}
undo.onclick=()=>{release();game.undo();result=previous=''}
overview.onclick=()=>overview.setAttribute('aria-pressed',String(view.overhead=!view.overhead))
function cancel(){
 clearTimeout(hold?.timer)
 hold=preview=null
}
drive.onpointerdown=e=>{
 if(hold)return
 drive.setPointerCapture(e.pointerId)
 hold={id:e.pointerId,at:game.at,timer:setTimeout(()=>{preview=game.actions[1]?.next},380)}
}
drive.onpointerup=e=>{
 if(hold?.id!==e.pointerId)return
 if(!preview&&hold.at===game.at&&document.elementFromPoint(e.clientX,e.clientY)===drive)act(1)
 cancel()
}
drive.onpointercancel=drive.onlostpointercapture=cancel
drive.oncontextmenu=e=>e.preventDefault()
const shortcuts={KeyQ:bell,KeyE:drive,KeyZ:undo,KeyR:chapter,Space:overview,Enter:onward}
addEventListener('keydown',e=>{
 if(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))return
 if(!e.repeat)shortcuts[e.code]?.click()
 keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
function rest(){
 axis=[0,0]
 stick.firstChild.style.transform=''
}
function release(){cancel();rest();keys.clear();pointers.clear()}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(!stick.hasPointerCapture(e.pointerId))return
 const box=stick.getBoundingClientRect(),x=e.clientX-box.x-box.width/2,z=e.clientY-box.y-box.height/2
 const d=Math.max(27,Math.hypot(x,z))
 axis=[x/d,z/d]
 stick.firstChild.style.transform='translate('+axis[0]*27+'px,'+axis[1]*27+'px)'
}
stick.onlostpointercapture=stick.onpointercancel=rest
const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)}
canvas.onpointermove=e=>{
 const old=pointers.get(e.pointerId)
 if(!old)return
 const other=[...pointers.values()].find(p=>p!==old)
 if(other)view.zoom=Math.max(.7,Math.min(2,view.zoom*distance(e,other)/Math.max(1,distance(old,other))))
 else view.yaw-=.006*(e.clientX-old.clientX)
 pointers.set(e.pointerId,e)
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
addEventListener('resize',view.resize)
addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{release();last=null;sound.pause(document.hidden)})
enter()
runFrames(now=>{
 const dt=last==null?0:(now-last)/1000
 last=now
 const down=(a,b)=>Number(keys.has(a)||keys.has(b))
 const x=axis[0]+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
 const z=axis[1]+down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
 const c=Math.cos(view.yaw),s=Math.sin(view.yaw)
 if(!hold){
  game.step(dt,c*x+s*z,c*z-s*x)
  if(Math.hypot(x,z)>.09)game.facing=view.yaw+Math.atan2(-x,-z)
 }
 const status=[game.at,game.landed,game.history.length,!!preview].join('/')
 if(status!==previous){
  previous=status
  const action=game.actions[1]
  drive.hidden=!action
  drive.textContent=action?.label??''
  undo.hidden=!game.history.length
  onward.hidden=!game.done
  name.textContent=game.basin.name
  if(!game.landed)result=''
  const bank=game.landed&&bankAt(game.at)
  reading.textContent=result||(bank?bank.name+(remembered(game.s,bank.index)?'有餘響':'尚未響'):'')
  if(preview)reading.textContent='預演 · '+changes(game.s,preview)
 }
 view.draw(game,preview||game.s)
})
