import * as T from './three.module.min.js'
import * as sound from './echo.js'
import {runFrames} from './frame.js'
import {hingeReady,inertiaStages} from './inertia.js'
import {InertiaWalk} from './inertiaWalk.js'
import {inertiaModel} from './inertiaModel.js'

const $=id=>document.getElementById(id)
const game=new InertiaWalk(Number(location.hash.split('-')[1]||1))
const scene=new T.Scene(),cam=new T.OrthographicCamera(-16,16,16,-16,.1,150)
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true})
renderer.setClearColor(0x122534)
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
for(const id of ['shade','title','turns','help'])$(id).hidden=true
for(const id of ['hud','undo'])$(id).hidden=false
document.querySelectorAll('#hud .hit').forEach(e=>e.hidden=true)
const dock=$('dock'),stick=$('stick'),menu=$('menu'),held=new Set()
dock.style.cssText='position:absolute;bottom:var(--bottom);right:12px;display:flex;flex-wrap:wrap-reverse;justify-content:flex-end;max-width:calc(100% - 132px);gap:6px'
$('meter').style.cssText='position:absolute;left:var(--left);top:calc(var(--top) + 58px);font:14px/1.7 sans-serif;white-space:pre;background:#101b28cf;padding:4px 9px;border-radius:8px'
let stage,model,last=0,forecast,pressed,layout='',yaw=0,pitch=.92,joyX=0,joyZ=0
const fingers=new Map(),canvas=$('view'),clamp=T.MathUtils.clamp
const names={l:'離合臺',d:'逆齒廊',h:'鉸橋',shore:'對岸'}
function zoom(value){
  cam.zoom=clamp(value,.8,2.85)
  cam.updateProjectionMatrix()
}
canvas.onwheel=e=>{e.preventDefault();zoom(cam.zoom*Math.exp(-e.deltaY*.001))}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,e)
}
function separation(){
  const [a,b]=fingers.values()
  return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
}
canvas.onpointermove=e=>{
  const old=fingers.get(e.pointerId)
  if(!old)return
  if(fingers.size>1){
    const distance=separation()
    fingers.set(e.pointerId,e)
    zoom(cam.zoom*separation()/distance)
  }else{
    yaw-=(e.clientX-old.clientX)*.008
    pitch=clamp(pitch+(e.clientY-old.clientY)*.006,.4,1.56)
    fingers.set(e.pointerId,e)
  }
}
canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
const focus=new T.Vector3(),p=new T.Vector3()
function frame(c,s){
  const follow=clamp((cam.zoom-1)/1.35,0,1)
  focus.copy(model.discGroup.position).multiplyScalar(follow)
  cam.position.set(s*Math.cos(pitch),Math.sin(pitch),c*Math.cos(pitch)).multiplyScalar(45).add(focus)
  cam.lookAt(focus)
  cam.updateMatrixWorld()
  for(const [id,port] of Object.entries(model.anchors)){
    const tag=port.userData.tag
    port.getWorldPosition(p).project(cam)
    const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
    const side=y>innerHeight*.52?1:-1
    tag.style.left=clamp(x,37,innerWidth-37)+'px'
    tag.style.top=(y+side*(2.2*innerWidth*cam.zoom/(cam.right-cam.left)+12))+'px'
    tag.hidden=stage===1||Math.abs(p.x)>1||Math.abs(p.y)>1||cam.zoom>1.5
  }
}
function showPorts(){
  const pane=$('pins')
  pane.hidden=false
  pane.replaceChildren()
  for(const [id,port] of Object.entries(model.anchors)){
    const tag=document.createElement('div')
    tag.className='pin'
    tag.style.cssText='white-space:nowrap;pointer-events:none;font:13px sans-serif;color:'+(id==='shore'?'#ffda97':'#60e7ed')
    tag.textContent=names[id]
    port.userData.tag=tag
    pane.append(tag)
  }
}
function resize(){
  const w=innerWidth,h=innerHeight,size=Math.max(30/w,(h>w?32:28)/h)
  renderer.setSize(w,h)
  Object.assign(cam,{left:-w*size/2,right:w*size/2,top:h*size/2,bottom:-h*size/2})
  cam.updateProjectionMatrix()
}
addEventListener('resize',resize)
resize()
function cancel(){
  clearTimeout(pressed?.timer)
  pressed=forecast=null
}
function command(i){
  if(!menu.hidden||!game.command(i))return
  sound.start()
  sound.motion(game.motion.duration)
  cancel()
}
function button(label,fn,index){
  const b=document.createElement('button')
  b.textContent=label
  b.style.cssText='font:15px sans-serif;border-radius:24px;border:1px solid #ffda97;background:#101b28;min-height:46px;padding:0 12px'
  if(index===undefined)b.onclick=fn
  else{
    b.onpointerdown=e=>{
      if(pressed)return
      b.setPointerCapture(e.pointerId)
      pressed={id:e.pointerId,timer:setTimeout(()=>forecast=game.actions[index],380)}
    }
    b.onpointerup=e=>{
      if(pressed?.id!==e.pointerId)return
      const tap=!forecast && document.elementFromPoint(e.clientX,e.clientY)===b
      cancel()
      if(tap)fn()
    }
    b.onpointercancel=b.onlostpointercapture=cancel
    b.onclick=e=>{if(e.detail===0)fn()}
  }
  return b
}
function pause(){
  cancel()
  held.clear()
  menu.hidden=!menu.hidden
  sound.pause(!menu.hidden)
  menu.replaceChildren(button('繼續走',pause),button('重走本題',()=>{
    game.enter(stage);game.history=[];pause()
  }),button('回到標題',()=>{location.hash='';location.reload()}))
}
$('pause').onclick=pause
$('undo').onclick=()=>{cancel();game.undo()}
$('overview').onclick=()=>{pitch=pitch===.92?1.56:.92;yaw=0;zoom(1)}
addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='Escape')return pause()
  if(!menu.hidden)return
  held.add(e.code)
  if(e.code==='KeyZ')$('undo').click()
  if(e.code==='KeyR'){yaw=0;pitch=.92;zoom(1)}
  if(['KeyQ','KeyE','KeyF'].includes(e.code))command(['KeyQ','KeyE','KeyF'].indexOf(e.code))
})
addEventListener('keyup',e=>held.delete(e.code))
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
  if(!stick.hasPointerCapture(e.pointerId))return
  const r=stick.getBoundingClientRect()
  joyX=(e.clientX-r.left-r.width/2)/32
  joyZ=(e.clientY-r.top-r.height/2)/32
  const k=32/Math.max(1,Math.hypot(joyX,joyZ))
  stick.firstChild.style.transform='translate('+joyX*k+'px,'+joyZ*k+'px)'
}
stick.onlostpointercapture=()=>{joyX=joyZ=0;stick.firstChild.style.transform=''}
addEventListener('blur',()=>{held.clear();cancel();stick.onlostpointercapture()})
const labels={shore:'走向對岸','dock-h':'走上鉸橋','dock-l':'走到離合臺','dock-d':'走到逆齒廊'}
function hud(){
  const {s,bridge,at,motion,done}=game,board=inertiaStages[stage-1]
  const predicted=forecast?.next??s
  const rows=[]
  const inside=predicted.garden?'外':'內',outside=predicted.garden?'內':'外'
  const value=(a,b)=>a+'　目標 '+b
  if(board.teeth.length)rows.push((board.outer?inside+'排 ':'')+'水斗　'+value(predicted.wheel,board.wheel)+(!predicted.gear?'　分離':predicted.reverse?'　逆轉':''))
  if(board.outer)rows.push(outside+'排 副輪　'+value(predicted.second,board.second))
  if(board.latch!==undefined)rows.push('鉸橋　水斗 '+board.latch+(board.back?'・逆轉':'')+(hingeReady(predicted)?'　已對齊':'　未對齊'))
  $('meter').hidden=!rows.length
  const status=rows.join('\n')
  if($('meter').textContent!==status)$('meter').textContent=status
  const title=done?'水面上，多了一點燈光。':forecast?'預演':motion?motion.action.label:''
  if($('name').textContent!==title)$('name').textContent=title
  const key=[stage,at,bridge,!!motion,done,s.gear,s.reverse,s.garden].join('/')
  if(layout===key)return
  layout=key
  cancel()
  $('number').textContent='星汐臺　'+stage+' ／ 8'
  dock.replaceChildren()
  if(done){dock.append(button('回到標題',()=>{location.hash='';location.reload()}));return}
  if(motion)return
  game.actions.forEach((a,i)=>dock.append(button(a.label,()=>command(i),i)))
  if(bridge)dock.append(button(at==='disc'?labels[bridge]:'走回轉臺',()=>game.walkTo(at==='disc')))
}
const key=(a,b)=>Number(held.has('Key'+a)||held.has('Arrow'+b))
runFrames(now=>{
  const dt=Math.min(.1,(now-last)/1000)
  last=now
  const x=joyX+key('D','Right')-key('A','Left'),z=joyZ+key('S','Down')-key('W','Up')
  const c=Math.cos(yaw),s=Math.sin(yaw)
  if(menu.hidden&&!forecast)game.step(dt,x*c+z*s,z*c-x*s)
  if(stage!==game.s.stage){
    if(model)scene.remove(model.root)
    stage=game.s.stage
    model=inertiaModel(scene,stage)
    showPorts()
  }
  hud()
  model.draw(game,forecast)
  frame(c,s)
  renderer.render(scene,cam)
})
