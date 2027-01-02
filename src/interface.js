import {arrows,courtFields,currentCourt,fall} from './xuanshi.js'
import {fittingFor,fittings,fittingResult,projectFitting} from './fitting.js'
import {wedgeRead} from './wedgeGuide.js'
import {wedgeSaveKeys} from './wedgeSave.js'
import {runFrames} from './frame.js'
import {canRecord,recordPartner,playPartner,cancelPartner,partnerText} from './partner.js'
import {mapState,mapView,chartAction,chartClick,glyph} from './chart.js'
import {intro,keep,goal,directions,relationships,forecast,compactHUD,atLanding,narrowHUD} from './navigation.js'
import {journal} from './handbook.js'
import {sunrise,lastAction,readings} from './guide.js'
import {knownSignals} from './signals.js'
import {normalize} from './migration.js'
import {dial} from './overlay.js'
import {sightView} from './sightView.js'
import {beginSight,steerSight} from './sighting.js'
import {T,v,cam,ren,shadows,clamp,H} from './world.js'
import {Passage} from './passage.js'
import {sidePath,measure,names,zones,regions,titles,milestone,clues,flow,area,options,demands,initial,workshop,search,modelAligned} from './instrument.js'
import * as sound from './echo.js'
const $=id=>document.getElementById(id),small=()=>innerWidth<760||matchMedia('(pointer: coarse)').matches
let lastState,margin=[0,0,0,0],lastSvg,readout=[],press=-1
let stamp=0,quality=0,scale=ren.soft?.65:1,paused=false,hidden=false,counter=0,changed='',hint=0,reportKey='',epoch=0
let last=performance.now(),next=last,frames=0
const timings=[]
let lastQuality=0
try{quality=clamp(parseInt(localStorage.getItem('eidolon.living.quality'))||0,0,2)}catch{}
let notice=null
function say(text,sec=4,kind='notice'){
 notice={s:g.s,at:g.at,kind}
 $('caption').textContent=text;$('caption').style.opacity=text?1:0;stamp=g.time+sec
}
const g=new Passage(say)
let sheet=null,hold=null,tabDown=false,returnPage=null
const fingers=new Map(),pane=$('mapPane')
function redraw(){
 if(!sheet)return
 sheet.dirty=false
 $('paper').innerHTML=mapView(g,sheet,innerWidth,innerHeight,margin)
 let targets=$('mapKeys'),key=JSON.stringify([sheet.buttons,sheet.labels])
 if(targets.layout===key)return
 targets.layout=key;targets.replaceChildren()
 let targetsList=sheet.buttons.concat(sheet.labels.map(([id,x,y,w,h,known])=>['pin:'+id,x-w,y-h,w*2,h*2,known?names[id]:'未踏足的平台']))
 for(let [id,x,y,w,h,label,on] of targetsList){
  let b=button(label,e=>{if(e.detail===0||e.detail==null)mapCommand(id)},'',targets)
  b.title=label
  if(on!=null)b.setAttribute('aria-pressed',String(on))
  b.setAttribute('aria-label',label);Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
 }
}
function openMap(mode=0,selected=null,preview=null,fromStar=false){
 if(g.anim||g.ending){say('機關停穩後就能查看地圖。',2);return}
 release();paused=true;g.offer=false;g.preview=null;g.inspect=null
 if(!preview)g.note('map')
 sound.pause(true);$('menu').hidden=true;$('hud').hidden=true;sheet=mapState(g,mode,selected,preview)
 if(fromStar)sheet.fromStar=selected
 if(selected&&mode===1)sheet.region=zones[selected]
 pane.hidden=false;pane.focus();redraw()
}
function closeMap(){
 const back=sheet?.back
 sheet=null;fingers.clear();pane.hidden=true;$('hud').hidden=hidden=false;g.preview=null;press=-1
 if(back)back();else close()
}
function mapCommand(id){
 if(!sheet)return
 let before={...sheet},r=chartAction(g,sheet,id)
 if(r==='close'){closeMap();return}
 if(!sheet.preview&&id?.startsWith('pin:')){
  const reachable=area(g.edges,g.at)
  g.mapTarget=sheet.selected!==g.at&&reachable.has(sheet.selected)?sheet.selected:null
  if(sheet.selected&&!reachable.has(sheet.selected))g.note('miss')
 }
 if(!g.prefs.reduce&&['home','me','obj','focus','floor','plus','minus'].includes(id)){
  const pose=state=>Object.fromEntries(['dx','dy','zoom','yaw','pitch','floor'].map(k=>[k,state[k]]))
  sheet.transition={start:performance.now(),from:pose(before),to:pose(sheet)}
 }else sheet.transition=null
 redraw()
}
function mapFrame(now){
 const tr=sheet?.transition
 if(!tr){if(sheet?.dirty)redraw();return}
 let u=clamp((now-tr.start)/235),w=u*u*(3-2*u)
 for(let k of ['dx','dy','zoom','yaw','pitch','floor'])sheet[k]=tr.from[k]*(1-w)+tr.to[k]*w
 if(u===1)sheet.transition=null
 redraw()
}
function two(){
 let [a,b]=fingers.values()
 return [(a.x+b.x)/2,(a.y+b.y)/2,Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))]
}
// Pointer capture stays on the pane even when label buttons are re-laid out.
// Accumulate input immediately, but paint at most once per animation frame.
function zoomAt(before,after,ratio){
 const zoom=clamp(sheet.zoom*ratio,.42,8),factor=zoom/sheet.zoom
 const [cx,cy]=sheet.center
 sheet.dx=after[0]-cx-(before[0]-cx-sheet.dx)*factor
 sheet.dy=after[1]-cy-(before[1]-cy-sheet.dy)*factor
 sheet.zoom=zoom
}
pane.onpointerdown=e=>{
 if(!sheet||fingers.size>=2)return
 if(sheet.dirty)redraw()
 sheet.transition=null
 pane.setPointerCapture(e.pointerId)
 const x=e.clientX,y=e.clientY
 fingers.set(e.pointerId,{x,y,x0:x,y0:y,drag:false,pan:e.shiftKey||e.button===2})
 if(fingers.size===2)for(const p of fingers.values())p.drag=true
}
pane.onpointermove=e=>{
 const p=fingers.get(e.pointerId)
 if(!p||!sheet)return
 const before=fingers.size===2?two():null
 const x=e.clientX,y=e.clientY
 if(!p.drag&&Math.hypot(x-p.x0,y-p.y0)<6)return
 const dx=x-p.x,dy=y-p.y
 p.x=x;p.y=y;p.drag=true;sheet.transition=null
 if(before){
  const next=two()
  zoomAt(before,next,next[2]/before[2])
 }else if(p.pan||sheet.pan){sheet.dx+=dx;sheet.dy+=dy}
 else{
  const turn=Math.PI/Math.max(380,Math.min(innerWidth,innerHeight)*1.27)
  sheet.pivot??=sheet.view
  sheet.yaw-=dx*turn
  sheet.pitch=clamp(sheet.pitch+dy*turn*.82,-1.47,1.47)
 }
 sheet.dirty=true
}
let closingMapTap=false
function finishPointer(e,cancelled){
 const p=fingers.get(e.pointerId)
 if(!p||!sheet)return
 fingers.delete(e.pointerId)
 if(sheet.dirty)redraw()
 if(cancelled||p.drag||p.pan||Math.hypot(e.clientX-p.x0,e.clientY-p.y0)>=6)return
 const command=chartClick(g,sheet,p.x0,p.y0)
 if(command==='close'){
  e.preventDefault?.()
  closingMapTap=true
 }
 mapCommand(command)
}
pane.onpointerup=e=>finishPointer(e,false)
pane.onpointercancel=e=>finishPointer(e,true)
pane.onlostpointercapture=e=>{if(e.target===pane)finishPointer(e,true)}
pane.onwheel=e=>{
 e.preventDefault()
 if(sheet){
  sheet.transition=null
  const focus=[e.clientX,e.clientY]
  zoomAt(focus,focus,Math.exp(-e.deltaY*.0017));sheet.dirty=true
 }
}
pane.oncontextmenu=e=>e.preventDefault()
function observe(on){
 g.observe=!!on&&!g.anim&&!paused&&!g.ending
 g.inspect=null;g.offer=false;$('view').classList.toggle('observe',g.observe)
 if(g.observe)say('點選地名查看用途，拖曳可環視。',2.6)
 else if(!g.anim)say('',0)
}
function cancelPress(){
 clearTimeout(hold);hold=null;press=-1;g.preview=null;g.dialDrag=null
}
// Capture only the instrument strip. World drags and the joystick keep
// their own pointers. A single detent maps to one existing legal command.
const pad=$('wheelPad')
pad.onpointerdown=e=>{
 if(paused||g.anim||g.dialDrag||g.pending)return
 cancelPress()
 pad.setPointerCapture(e.pointerId)
 g.dialDrag={pointer:e.pointerId,x:e.clientX,id:g.at}
 pad.onpointermove(e)
}
pad.onpointermove=e=>{
 const d=g.dialDrag
 if(!d||e.pointerId!==d.pointer)return
 const dx=e.clientX-d.x,b=pad.getBoundingClientRect()
 const outside=e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom
 const twist=['n','u'].includes(d.id)
 d.index=outside||g.at!==d.id||twist&&Math.abs(dx)<24?null:
  d.id==='n'?(dx>0?0:2):d.id==='u'?+(dx>0):0
 // Keep the model target stationary under the finger until release.
 if(d.id!=='room')g.preview=d.index==null?null:forecast(g.s,d.id,d.index)
}
pad.onpointerup=e=>{
 if(e.pointerId!==g.dialDrag?.pointer)return
 pad.onpointermove(e)
 const index=g.dialDrag.index
 cancelPress()
 if(index!=null)command(index)
}
pad.onpointercancel=pad.onlostpointercapture=e=>{
 if(g.dialDrag?.pointer===e.pointerId)cancelPress()
}
function arm(b,index){
 let used=false,down=false,started=0,pointer
 const delay=440
 const outside=e=>{
  const r=b.getBoundingClientRect()
  return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
 }
 const show=()=>{
  if(down)used=true
  if(g.anim||paused||!g.prefs.preview||g.prefs.mode===2||g.route.length)return
  if(fittingFor(g.s,g.at,index))return
  const p=forecast(g.s,g.at,index);g.preview=p;g.offer=false
  if(down){if(p.next)openMap(0,null,p);else say(p.blocked,3)}
 }
 b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!down){clearTimeout(hold);hold=setTimeout(show,240)}}
 b.onpointerdown=e=>{
  if(down||e.isPrimary===false&&!g.stick.some(Boolean))return
  pointer=e.pointerId
  started=e.timeStamp;used=false;down=true;press=index
  b.setPointerCapture(e.pointerId);clearTimeout(hold)
  hold=setTimeout(show,delay)
 }
 b.oncontextmenu=e=>e.preventDefault()
 b.onpointerleave=()=>{if(!down)cancelPress()}
 const other=e=>e?.pointerId!=null&&e.pointerId!==pointer
 b.onpointercancel=e=>{if(!other(e)){used=true;down=false;cancelPress()}}
 b.onpointermove=e=>{if(down&&!other(e)&&outside(e))b.onpointercancel()}
 b.onlostpointercapture=e=>{if(down)b.onpointercancel(e)}
 b.onpointerup=(e={})=>{
  if(other(e))return
  // Low frame rates can delay the preview timer beyond pointerup.
  used=used||!down||e.timeStamp-started>=delay||outside(e)
  down=false;cancelPress()
  // The stick owns the primary touch. Secondary touches may have no
  // synthetic click. Commit once on a valid release, suppress any echo.
  if(e.isPrimary===false&&!used&&!paused){used=true;command(index)}
 }
 b.onclick=()=>{cancelPress();if(!used&&!paused)command(index);used=false}
}
$('map').onclick=()=>openMap()
$('track').onclick=()=>menu('journal')
$('align').onclick=()=>{if(g.s.link&&!g.s.final)menu('stars')}
$('guidebook').onclick=()=>menu('book')
$('change').onclick=()=>{if(g.result)openMap(0,null,g.result)}
$('observe').onpointerdown=e=>{e.preventDefault();$('observe').setPointerCapture(e.pointerId);observe(g.prefs.toggle?!g.observe:true)}
$('observe').onpointerup=$('observe').onlostpointercapture=()=>{if(!g.prefs.toggle&&g.observe)observe(false)}
$('observe').onpointercancel=()=>observe(false)
$('observe').onclick=e=>{if(!e.detail)observe(!g.observe)}
$('ask').onclick=()=>{g.dismiss();menu('guide')}
$('skip').onclick=()=>g.dismiss()
function setPrefs(){
 document.body.classList.toggle('quiet',g.prefs.reduce)
 keep(g.prefs);g.dismiss();changed=''
}
// Keep the actual panel, including open details and scroll position, while
// reading a card or consulting the map. Nothing here is persisted in saves.
function rememberPage(){
 const pane=$('menu'),nodes=Array.from(pane.children),y=pane.scrollTop,back=returnPage
 const focus=document.activeElement
 return ()=>{
  pane.hidden=false;pane.replaceChildren(...nodes);returnPage=back
  focus?.focus?.({preventScroll:true});pane.scrollTop=y
 }
}
function childPage(id,tab=false){
 // Tabs are peers. Keep a single return point when switching among them.
 menu(id,tab&&returnPage?returnPage:rememberPage())
}
function bookMap(...args){
 const back=rememberPage()
 openMap(...args)
 if(sheet)sheet.back=back
}
function extra(page,{eyebrow,title,para,go}){
 const ob=goal(g),p=g.prefs
 if(journal(page,g,{el,button,menu:childPage,close,openMap:bookMap,setPrefs,mobile:small(),back:returnPage}))return true
 if(page==='guide'){
  let key=JSON.stringify([g.at,g.s])
  if(key!==reportKey)hint=0
  reportKey=key
  const leg=directions(g),h=leg.hint
  eyebrow('羅盤　'+(hint+1)+' / 4　·　'+['觀察','關係','方向','下一步'][hint])
  title(hint<2?names[g.at]+' · 羅盤':ob.title)
  if(hint>=2&&leg.next)para('先到'+names[leg.next]+'　·　'+leg.line,'on')
  if(hint>=2&&h.index!=null)para('下一個機關　'+names[h.id],'note')
  para(h.lines[hint],'hint-card')
  const nextHint=()=>menu('guide',returnPage)
  if(hint<3)button(['想了解關係','指出方向','只看下一步'][hint],()=>{hint++;nextHint()},'word')
  if(hint<2)button('直接看下一步',()=>{hint=3;nextHint()})
  if(hint>=2){
   button('在地圖上看',()=>bookMap(0,leg.target))
   const next=leg.next
   if(next)button('看向'+names[next],()=>{close();g.faceTo(next)})
  }
  button('帶著提示走',()=>{close();say('羅盤 '+(hint+1)+' / 4 · '+h.lines[hint],10)})
  if(hint>0)button('回到觀察提示',()=>{hint=0;nextHint()})
  if(returnPage)button('‹ 返回',returnPage)
  go('回到旅程');return true
 }
 if(page==='prefs'){
  eyebrow('只改變引導，不影響旅程進度');title(['探索模式','標準模式','建築師模式'][p.mode])
  const modes=['探索','標準','建築師']
  para(['醒目的目標和主動提示。','逐步認識庭院，需要時再詢問羅盤。','收起目標與預演，保留地圖、觀察和手動提示。'][p.mode],'note')
  let pair=el('div','','pairs')
  function pref(label,fn){
   button(label,()=>{fn();setPrefs();menu('prefs')},'',pair)
  }
  for(let i=0;i<3;i++)pref((p.mode===i?'✓ ':'')+modes[i],()=>p.mode=i)
  pref('引導　'+(p.guide?'開':'略過'),()=>p.guide=!p.guide)
  pref('觀察　'+(p.toggle?'切換':'按住'),()=>p.toggle=!p.toggle)
  pref('減少動態　'+(p.reduce?'開':'關'),()=>p.reduce=!p.reduce)
  if(p.mode!==2){
   pref('目標　'+(p.track?'顯示':'隱藏'),()=>p.track=!p.track)
   pref('預演　'+(p.preview?'開':'關'),()=>p.preview=!p.preview)
   if(p.mode!==0)pref('主動提示　'+['關','偶爾','較常'][p.assist],()=>p.assist=(p.assist+1)%3)
  }
  para('輕點操作機關。長按看預演，鬆手不會執行。','note');go('回到旅程');return true
 }
 return false
}
export const ui={g,start,refresh,pins,paint,openMap,closeMap,mapCommand,menu,close,observe,command,say,redraw,get sheet(){return sheet},get paused(){return paused}}

function resize(){
 if(typeof getComputedStyle==='function'){
 let edge=getComputedStyle($('edges'));margin=['top','right','bottom','left'].map(x=>parseFloat(edge[x])||0)
 }
 let cap=quality===1?2500:quality===2?920:1640
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 ren.setPixelRatio(Math.min(devicePixelRatio,quality===1?2:1.55,cap/Math.max(innerWidth,innerHeight))*(quality?1:scale))
 ren.setSize(innerWidth,innerHeight,false);if(sheet){sheet.pivot=null;sheet.transition=null;fingers.clear();redraw()}
}
function duetStart(){
 const steps=search(initial,'a',(s,a)=>s.link&&!s.gear&&a.has('o')&&a.has('l')).list
 let s=initial,seen=new Set(['a'])
 for(const [id,index] of steps){s=options(s,id)[index].next;seen.add(id)}
 return {at:'l',s,count:steps.length,visited:[...seen]}
}
function start(fresh=false,origin){
 if(location.hash==='#duet'&&fresh){g.saved=duetStart();fresh=false}
 sound.start();g.start(fresh,origin);document.body.classList.toggle('quiet',g.prefs.reduce);last=performance.now();$('title').hidden=true;$('hud').hidden=false
 $('turns').hidden=true;$('undo').hidden=false;$('pins').hidden=false;changed='';hidden=false;hint=0;close()
 if(location.hash==='#duet'&&g.at==='l'&&!g.s.duet&&g.prefs.mode!==2)say('回初始鉸橋撥弦。兩輪接上用倒面，分開用左牆。',6)
}
// The late-game prototype has its own save slot and begins in a reachable
// component at the clutch. It never replaces a normal chapter save.
if(location.hash==='#duet'){
 if(!g.saved)g.saved=duetStart()
 button('回到一般旅程',()=>{location.hash='';location.reload()},'duet',$('title'))
}else button('試玩雙弦橋',()=>{location.hash='duet';location.reload()},'duet',$('title'))
$('third').onclick=()=>start()
$('third').textContent=location.hash==='#duet'?'進入雙弦橋':g.saved?'繼續第三章':'進入第三章'
for(let [btn,hash] of [['begin','I'],['part','II']])$(btn).onclick=()=>{location.hash=hash;location.reload()}
for(let id of ['begin','part','third'])$(id).disabled=false
$('help').ariaLabel='查看提示';$('overview').ariaLabel='俯瞰';$('pause').ariaLabel='暫停'
function status(){
 const s=g.s,r=zones[g.at]
 if(sidePath.includes(g.at)||g.at==='y')return s.water===2?'八刻壺 '+s.v8+'　五刻壺 '+s.v5+'　三刻壺 '+s.v3+'\n'+(s.v8===4&&s.v5===4?'鐘橋已開':'刻度目標　4   /   4   /   0'):'空心軸尚未充水'
 if(s.final)return '✦　初日'
 if(r===6)return wedgeRead(s,g.at)
 if(r===0)return readings(s).bridge
 if(r===1)return readings(s).moon
 if(r===2)return readings(s).garden
 if(r===3)return readings(s).house
 return '合軸   '+demands(s).filter(x=>x[1]).length+' / 6'
}
function el(tag,txt='',cls='',parent=$('menu')){
 let e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;parent.append(e);return e
}
function button(txt,fn,cls='',where){let b=el('button',txt,cls,where);b.onclick=fn;return b}
function command(i){
 if(paused)return
 cancelPress()
 if(g.observe)observe(false)
 const fit=fittingFor(g.s,g.at,i)
 if(fit&&!g.anim&&!g.ending&&!g.sight){
  if(!atLanding(g)){say('請靠近機關中央。',2);return}
  return menu('fitting/'+fit)
 }
 g.command(i);changed=''
}
function toggleSight(parallax=false){
 if(paused||g.anim||g.ending||g.pending)return
 release()
 if(g.sight)g.sight=null
 else beginSight(g,parallax===true)
 changed=''
}
function refresh(){
 let id=g.at,z=g.s.final?5:zones[id],a=g.anim
 const simple=compactHUD(g),travelling=(simple||g.s.small||intro(g)&&goal(g).stage===5&&!g.route.length)&&!atLanding(g)
 // The station only changes halfway across a bridge. Retire its device
 // message at the rim, even if the player immediately turns back.
 if(travelling&&(notice?.kind==='blocked'||notice?.kind==='result'))notice=null
 const showSurvey=!simple||narrowHUD(innerWidth,innerHeight)
 let k=[id,travelling,showSurvey,g.partner?.mode,g.count,!!a,!!g.ending,!!g.sight,g.survey,g.route.at(-1),g.memories.length,g.prefs.mode,g.prefs.guide].join('/')
 if(changed===k&&lastState===g.s)return
 changed=k;lastState=g.s
 $('number').textContent='第'+'一二三四五六七'[z]+'區'+'  ·  '+titles[z]
 $('name').textContent=regions[z];el('small','　'+names[id]+'  ›','',$('name'))
 $('meter').textContent=a?'':status()
 const align=$('align')
 align.hidden=z===6||!g.s.link||!!g.s.final||!!a||!!g.ending||!!g.sight
 if(!align.hidden)align.textContent='合軸 '+demands(g.s).filter(([,on])=>on).length+' / 6　查看條件'
 $('overview').classList.toggle('selected',g.survey);$('hud').classList.toggle('survey',g.survey)
 let dock=$('dock');dock.replaceChildren();readout=[]
 let acts=g.partner?.mode==='play'?[]:options(g.s,id)
 $('hud').classList.toggle('sighting',!!g.sight)
 if(g.ending)return
 if(g.sight){
  button('退出對景',toggleSight,'',dock)
 }else if(a){
  if(a.kind!=='final'&&a.kind!=='hinge')el('div','·   ✧   ·','dockmotion',dock)
 }else if(g.route.length)button('停下 · '+names[g.route.at(-1)],()=>{g.route=[];g.pending=null;say('已停止靠近。',1.6)},'',dock)
 else if(travelling)return
 else if(acts.length||g.s.study&&g.s.tank===1&&id==='f'){
  acts.forEach((a,i)=>{
   if(intro(g)&&id==='o'&&!g.s.roll&&i===0)return
   let b=button('',()=>{},a.blocked?'locked':'',dock)
   arm(b,i)
   el('b',acts.length===1?'ㄍ':'ㄆㄍㄑㄒ'[i],'',b);b.append(document.createTextNode(a.label))
   b.title=a.blocked||(fittingFor(g.s,id,i)?'打開對位盤':'長按預演')
   b.setAttribute('aria-disabled',String(!!a.blocked))
   const label=id==='g'?(i?'移水橋':'改水流'):a.label
   b.setAttribute('aria-label',label+'。'+b.title)
   readout.push({label,index:i,blocked:a.blocked,key:acts.length===1?'ㄍ':'ㄆㄍㄑㄒ'[i]})
  })
  if(id==='b'&&currentCourt(g.s)?.id===id){
   button('試落配重',()=>menu('court-trial'),'',dock)
   readout.push({label:'試落配重'})
  }
  if(id==='g'){
   const b=button('對景接橋',toggleSight,'',dock)
   b.setAttribute('aria-label','對景接橋，拖曳或按左右鍵對準河岸')
   readout.push({label:'對景接橋',short:'轉動視角',key:'ㄑ'})
  }
  if(g.s.study&&g.s.tank===1&&['g','f'].includes(id)){
   button('三環斜橋',()=>toggleSight(true),'',dock)
   readout.push({label:'三環斜橋',short:id==='f'?'高處眺望':'低處眺望',key:id==='f'?'ㄑ':'ㄒ'})
  }
 }else if(showSurvey&&!canRecord(g)&&!g.partner)button('俯瞰',survey,'',dock)
 if(!a&&!g.sight&&!g.route.length&&(canRecord(g)||g.partner)){
  const mode=g.partner?.mode
  const extra=(label,short,key,fn)=>{
   button(label,()=>{release();fn(g);changed=''},'',dock)
   readout.push({label,short,key})
  }
  if(!mode)extra('錄製殘影','合作折橋','ㄌ',recordPartner)
  else if(mode==='ready'){
   extra('回放','踩住雙環','ㄌ',playPartner)
   extra('重錄','重新計時','ㄏ',recordPartner)
   extra('離開','回到東壁','ㄕ',cancelPartner)
  }else extra('停止合作','回到東壁','ㄌ',cancelPartner)
 }
}
let tags={},shownAt,shownState,showUntil=0
function showStation(){
 showUntil=g.time+4
}
export function paint(){
 let labels=[]
 for(let [id,t] of Object.entries(tags))if(!t.hidden)labels.push([id,Math.round(parseFloat(t.mx)),Math.round(parseFloat(t.my)),t.textContent,t.className])
 let dock=$('dock')
 let acts=g.anim||g.ending?[]:readout.length?readout:Array.from(dock.children,b=>({label:b.textContent,quiet:b.textContent==='俯瞰'}))
 const simple=compactHUD(g)
 const title=simple?'手記 · 任務、圖鑑與提示':goal(g).title
 if($('track').title!==title){$('track').title=title;$('track').setAttribute('aria-label','任務　'+title)}
 const fresh=notice?.s===g.s&&notice.at===g.at&&g.time<=stamp&&
  (!simple||notice.kind!=='ambient'&&notice.kind!=='story')
 const caption=fresh?$('caption').textContent:'',blocked=fresh&&notice.kind==='blocked'
 if(shownAt!==g.at||shownState!==g.s){
  shownAt=g.at;shownState=g.s;showStation()
 }
 const resting=g.time>showUntil&&!caption&&!g.preview&&!g.survey&&!g.observe&&!g.anim&&
  !g.ending&&!g.sight&&!g.partner&&!g.dialDrag&&!g.offer
 $('hud').classList.toggle('resting',resting)
 let {svg,boxes}=g.sight?sightView(g,innerWidth,innerHeight,small(),margin):dial(g,innerWidth,innerHeight,small(),status(),partnerText(g)||caption,acts,labels,press,margin,blocked,resting)
 for(const control of ['guidebook','help'])$(control).hidden=!boxes.some(([id,x])=>id===control&&x>=0)
 pad.hidden=!boxes.some(([id,x])=>id==='wheelPad'&&x>=0)
 if(!pad.hidden)pad.setAttribute('aria-label',g.at==='room'?'轉動天文臺模型與房屋':['l','d'].includes(g.at)?'切換傳動':'左右拖曳一格預演，放開執行，移出取消')
 if(lastSvg!==svg||dock.previous!==dock.firstChild){
  dock.previous=dock.firstChild
  $('glass').innerHTML=lastSvg=svg
  for(let [k,x,y,w,h] of boxes){
   let b=k.startsWith('pin_')?tags[k.slice(4)]:k.startsWith('act')?dock.children[+k.slice(3)]:$(k)
   if(b&&b.bounds!==[x,y,w,h].join('/')){
    Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
    b.bounds=[x,y,w,h].join('/')
   }
  }
 }
 return {svg,boxes}
}
for(let id of Object.keys(names)){
 let tag=button(names[id],()=>{if(g.observe){g.inspect=id;return}if(!g.anim)openMap(0,id)},'pin',$('pins'))
 tag.hidden=true;tags[id]=tag
}
function pins(){
 const simple=compactHUD(g)
 let all=g.survey||g.observe,reach=area(g.edges,g.at),used=[],maxY=innerHeight-(small()?126:104)
 let open=g.edges.flatMap(([a,b])=>a===g.at?[b]:b===g.at?[a]:[])
 let order=Object.keys(names).sort((a,b)=>Number(reach.has(b))-Number(reach.has(a)))
 for(let id of order){
  let tag=tags[id];tag.hidden=true
  if(g.s.small||id==='pin')continue
  if(id==="wing"&&g.at==="fork"&&g.s.tilt===2&&!all)continue // Keep the recessed latch in view.
  if(simple||g.anim||g.ending||g.route.length||g.sight)continue
  if(!all&&(!open.includes(id)||g.speed>.35&&g.at!=='w'))continue
  if(!all&&intro(g)&&g.s.roll===1&&g.s.claw&&(id==='c'||g.at==='o'))continue
  if(!all&&g.at!=='w'&&g.prefs.track&&intro(g)&&goal(g).stage<5&&goal(g).id!==id)continue
  if(g.survey&&!g.observe&&!open.includes(id))continue
  if(all&&!reach.has(id)&&!g.visited.includes(id)&&!relationships(g).some(([a,b])=>a===id||b===id))continue
  if(g.prefs.mode===2&&!all)continue
  if(id==='end'&&!g.s.final||g.s.final&&!reach.has(id))continue
  let w=g.p[id],p=v(w.x,w.y,w.z),len=p.distanceTo(g.pos)
  if(!reach.has(id)&&len>42)continue
  let d=p.project(cam)
  let x=(d.x+1)*innerWidth*.5,y=(1-d.y)*innerHeight*.5-(all?14:23)
  let near=reach.has(id)
  if(!near&&(d.z>1||d.z< -1||Math.abs(d.x)>.93||Math.abs(d.y)>.89))continue
  let point=''
  if(!all&&y>maxY&&Math.abs(d.x)<.24)y=maxY
  if(d.z>1||d.z< -1)continue
  if(x<42)point='‹ ';else if(x>innerWidth-42)point=' ›';else if(y<55)point='↑ ';else if(y>=maxY)point='↓ '
  x=clamp(x,50,innerWidth-50);y=clamp(y,small()?122:111,maxY)
  if(!all&&Math.hypot(x-innerWidth/2,y-innerHeight*.54)<75)x+=x<innerWidth*.5?-85:85
  if(x<143&&y>innerHeight-150&&small())y=innerHeight-161
  let space=used.some(([a,b])=>Math.abs(x-a)<86&&Math.abs(y-b)<32)
  if(space&&near)y-=35
  if(used.some(([a,b])=>Math.abs(x-a)<86&&Math.abs(y-b)<32))continue
  used.push([x,y]);tag.hidden=false
  let label=id===g.at?'◆ '+names[id]:point===' ›'?names[id]+point:point+names[id]
  if(label!==tag.textContent)tag.textContent=label
  tag.className='pin '+(id===g.at?'here':near?'reach':'ghost')
  tag.mx=x;tag.my=y
 }
}
function release(){pointers.clear();tap=null;tabDown=false;cancelPress();if(g.observe)observe(false);g.keys={};g.stick=[0,0];$('stick').firstChild.style.transform=''}
let menuTrigger
function close(){
 paused=false;returnPage=null;$('menu').hidden=true;$('hud').inert=false
 last=performance.now();sound.pause(false);changed=''
 const trigger=menuTrigger
 menuTrigger=null
 if(trigger?.isConnected&&!trigger.hidden&&trigger.getClientRects().length)trigger.focus({preventScroll:true})
 else if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur()
}
function cycleFocus(e){
 const pane=$('menu')
 if(!paused||sheet||pane.hidden||e.code!=='Tab'||e.ctrlKey||e.altKey||e.metaKey)return false
 const items=[...pane.querySelectorAll('button,textarea,input,select,a[href],summary,[tabindex]')]
  .filter(el=>el.tabIndex>=0&&!el.disabled&&!el.closest('[hidden],[inert]')&&el.getClientRects().length)
 const i=items.indexOf(document.activeElement)
 if(i<0||(e.shiftKey?i===0:i===items.length-1)){
  e.preventDefault()
  const next=e.shiftKey?items.at(-1):items[0]
  ;(next||pane).focus()
 }
 return true
}
function survey(){
 if(!g.live||paused||g.ending||g.anim)return
 g.survey=!g.survey
 if(g.survey)say('金線是通路，紅色斷線是缺口。拖曳環視。',3.4)
 else say('',0)
}
function courtTrial(title,para,go){
 title('試落配重')
 const read=para('','note')
 read.setAttribute('aria-live','polite')
 const board=el('div','','trialRack')
 board.setAttribute('aria-hidden','true')
 const walls=[7,21],start={stone:2,copper:-1}
 let stone=start.stone,tilt=2
 function draw(){
  board.replaceChildren()
  for(let i=0;i<25;i++)el('span',i===stone?'●':walls.includes(i)?'■':'·','',board)
  read.textContent='重力 '+arrows[tilt]+'　'+(stone===2?'試石還在原位。':'試石沿箭頭滑到第一個擋塊或槽邊。')
 }
 const controls=el('div','','pairs')
 for(const [label,dir] of [['試向左翻',1],['試向右翻',-1]]){
  button(label,()=>{
   tilt=(tilt+dir+4)%4
   stone=fall({walls},start,tilt,0).stone
   draw()
  },'',controls)
 }
 draw()
 go('回到石槽')
}
function fittingMenu(kind,title){
 const fit=fittings[kind],index=kind==='i'?1:2
 title(fit.title)
 const panel=el('div','','fitting')
 el('p',fit.clue,'',panel)
 const target=el('div','','fittingTarget',panel)
 const targetLabels=kind==='i'?['實橋缺口','承口刻數']:['實橋窗記','軌道刻數','外側窗榫']
 const sockets=fit.target.map((value,i)=>{
  const [,labels]=fit.axes[i]
  const row=el('div','','fittingWitness',target)
  el('strong',targetLabels[i],'',row)
  return labels.map((label,j)=>el('span',j===value?'◇ '+label:'·',j===value?'socket':'',row))
 })
 let trial=kind==='room'?1:0
 const trialView=el('div','','fittingTarget fittingSample',panel)
 trialView.hidden=true
 const sample=el('p','','fittingTrial',panel)
 sample.setAttribute('aria-live','polite')
 button('推動試件',()=>{
  trialView.hidden=false
  trialView.replaceChildren()
  const setting=kind==='i'?[trial*3,0]:[0,0,trial]
  const [size,axis]=kind==='i'?[4,0]:[3,1]
  const marks=kind==='i'?['水下','水面']:['模型','實橋']
  const positions=[setting[axis],projectFitting(kind,setting)[axis]]
  positions.forEach((position,i)=>{
   const row=el('div','','fittingWitness',trialView)
   el('strong',marks[i],'',row)
   for(let j=0;j<size;j++)el('span',j===position?'●':'·',j===position?'contact':'',row)
  })
  sample.textContent=fit.trial[trial]+'。'+fit.trialResult[trial]
  trial=1-trial
 },'minor',panel)
 const chosen=Array(fit.axes.length).fill(null),readout=el('div','','fittingAxes',panel)
 const status=el('p','選好各項設定，就能試合一次。','fittingResult',panel)
 status.setAttribute('aria-live','polite')
 fit.axes.forEach(([label,labels],i)=>{
  const group=el('div','','fittingAxis',readout)
  group.setAttribute('role','group')
  group.setAttribute('aria-label',label)
  el('strong',label,'',group)
  const row=el('div','','fittingChoices',group)
  const buttons=labels.map((label,j)=>button(label,()=>{
   chosen[i]=j
   buttons.forEach((item,k)=>item.setAttribute('aria-pressed',String(j===k)))
   for(const axis of sockets)for(const cell of axis)cell.classList.remove('contact')
   check.disabled=chosen.includes(null)
   status.textContent=check.disabled?'還有設定未選。':'可以試合。'
  },'',row))
  for(const item of buttons)item.setAttribute('aria-pressed','false')
 })
 const check=button(fit.test,()=>{
  if(chosen.includes(null))return
  const result=fittingResult(kind,chosen)
  result.projected.forEach((value,i)=>sockets[i][value].classList.add('contact'))
  status.textContent=result.text
  if(!result.matches)return
  close()
  g.command(index);changed=''
 },'word',panel)
 check.disabled=true
 const footer=el('div','','pairs',panel)
 button('羅盤提示',()=>{
  const back=rememberPage()
  menu('guide',()=>{$('menu').dataset.page='fitting/'+kind;back()})
 },'',footer)
 button('收起對位盤',close,'',footer)
}
function menu(page='pause',back=null){
 if(!g.live)return
 if(sheet)closeMap()
 if(!paused)menuTrigger=document.activeElement?.closest?.('#hud')?document.activeElement:$('pause')
 returnPage=back
 g.sight=null
 paused=true;release();hidden=false;$('hud').hidden=false
 let pane=$('menu');pane.dataset.page=page;pane.hidden=false;pane.replaceChildren();pane.scrollTop=0
 $('hud').inert=true
 pane.tabIndex=-1
 pane.setAttribute('role','dialog');pane.setAttribute('aria-modal','true')
 pane.setAttribute('aria-label','旅程選單');pane.focus({preventScroll:true})
 if(page!=='win')sound.pause(true)
 const z=zones[g.at],s=g.s,m=milestone(s)
 let eyebrow=txt=>el('div',txt,'caps'),title=txt=>el('h2',txt),para=(txt,cls)=>el('p',txt,cls),go=txt=>button(txt,close,'word')
 if(page==='court-trial')return courtTrial(title,para,go)
 if(page.startsWith('fitting/'))return fittingMenu(page.slice(8),title)
 if(extra(page,{eyebrow,title,para,go}))return
 if(page==='win'){
  eyebrow('雲上天文臺 · 第三章')
  title('日出，從橋下升起')
  para(sunrise)
  if(g.memories.length)para(g.memories.includes('duet')?'雙弦橋的兩聲鐘響，一路跟到日出。':g.memories.length===2?'這一次，兩座花園都聽見了回音。':'遠方傳來一聲鐘響。')
  para(g.count+' 次操作　·　'+g.memories.length+' / 3 處星光回憶','note')
  go('停留在晨光裡');button('回到終演前',()=>{g.undo();close()});button('回到標題',()=>location.reload());return
 }
 if(page==='timing'){
  eyebrow('取樣幀數　'+timings.length);title('顯示效能')
  let a=timings.slice().sort((x,y)=>x-y)
  para((ren.soft?'軟體繪圖':'硬體加速繪圖')+'　'+$('view').width+' × '+$('view').height)
  if(a.length>1)para('最近 '+a.length+' 幀　'+(a.length*1000/a.reduce((s,i)=>s+i)).toFixed(1)+' 幀／秒\n中位間隔 '+a[Math.floor(a.length*.5)].toFixed(1)+' 毫秒　第 95 百分位 '+a[Math.floor(a.length*.95)].toFixed(1)+' 毫秒','on')
  else para('請先在世界中走動一會兒。')
  para('依頁面回呼間隔計算。不同視角、畫質與裝置的結果會不同。','note')
  button('清除樣本',()=>{timings.length=0;close()});go('回到旅程');return
 }
 if(page==='transfer'){
  eyebrow('第三章 · 攜帶旅程');title('存檔與讀檔')
  para('按「下載存檔」保留目前進度。要恢復舊進度，先選檔或貼上紀錄，再按「讀入並取代進度」確認。','note')
  let box=el('textarea','','savebox');box.value=JSON.stringify(g.saved);box.setAttribute('aria-label','旅程紀錄')
  button('選取紀錄',()=>{box.focus();box.select()})
  const pair=el('div','','pairs'),file=el('input')
  file.type='file';file.hidden=true;file.accept='.json,.txt,application/json,text/plain'
  button('下載存檔',()=>{
   const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(g.saved)],{type:'application/json'}))
   a.href=url;a.download='雲上天文臺-第三章-'+g.count+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  },'',pair)
  button('選擇檔案',()=>file.click(),'',pair)
  const warning=para('','on')
  warning.setAttribute('role','status')
  warning.setAttribute('aria-live','polite')
  warning.style.overflowWrap='anywhere'
  const pending='尚未讀入。請按「讀入並取代進度」確認。'
  box.oninput=()=>{warning.textContent=pending}
  file.onchange=async()=>{
   let entry=file.files?.[0]
   if(!entry)return
   apply.disabled=box.readOnly=true
   warning.textContent='正在開啟存檔…'
   try{
    if(entry.size>1048576)throw Error()
    box.value=await entry.text()
    warning.textContent='已選取「'+(entry.name||'存檔')+'」。'+pending
   }catch{
    box.value=''
    warning.textContent='無法開啟。請重新選擇不超過 1,048,576 位元組的存檔。'
   }
   apply.disabled=box.readOnly=false
   apply.scrollIntoView?.({block:'nearest'})
   file.value=''
  }
  const apply=button('讀入並取代進度',()=>{
   try{
    let copy=normalize(JSON.parse(box.value))
    const max={orbit:3,wheel:3,house:3,roll:2,lift:2,water:2,tank:2,rail:2,hook:2,v8:8,v5:5,v3:3}
    function restore(d){
     let q=d.s
     if(q.duet&&!q.link)throw Error()
     if(!Object.hasOwn(names,d.at)||!Object.keys(initial).every(k=>Number.isInteger(q[k])&&q[k]>=0&&q[k]<=(max[k]||1))||q.v8+q.v5+q.v3!==8)throw Error()
     const keys=Object.keys(initial).concat(courtFields(q,d.at),wedgeSaveKeys(q))
     if(d.at==='pin'&&(!q.small||!modelAligned(q)))throw Error()
     if(q.study){
      if(q.study!==1||q.mirror&&d.at!=='i'||q.small&&d.at!=='room'&&d.at!=='pin')throw Error()
      for(const k of Object.keys(workshop)){
       if(!Number.isInteger(q[k])||q[k]<0||q[k]>(k==='lens'?2:1))throw Error()
       keys.push(k)
      }
     }
     return {at:d.at,s:Object.fromEntries(keys.map(k=>[k,q[k]])),count:Number.isSafeInteger(d.count)&&d.count>=0?d.count:0}
    }
    const cur=restore(copy)
    if(!search(cur.s,cur.at,(u,a)=>u.final&&a.has('end')).list)throw Error()
    const stack=(copy.stack||[]).slice(-72).map(restore),marks={}
    for(let i=0;i<regions.length;i++)if(copy.marks?.[i])marks[i]=restore(copy.marks[i])
    g.saved={...cur,stack,marks,signals:knownSignals(copy),mem:['chime','z','duet'].filter(i=>copy.mem?.includes(i)),visited:Object.keys(names).filter(i=>copy.visited?.includes(i)),won:!!copy.won}
    start()
   }catch{warning.textContent='無法讀入。請檢查紀錄是否完整。'}
  })
  go('取消');return
 }
 if(page==='clock'){
  let seq=measure(s),step=seq?.[0]
  eyebrow('雙星鐘樓');title('八刻水，兩口鐘')
  para('將水在三壺之間傾倒，直到來源流空或另一壺裝滿。兩座大鐘各得四刻水時，三座浮鐘將接成橋。')
  para(status(),'on')
  if(step){let [i,k]=step;button('顯示一步',function(){this.textContent=names[i]+' · '+options(s,i)[k].label})}
  button('主線提示',()=>menu('guide'));go('回到旅程');return
 }
 if(page==='atlas'){
  eyebrow('星儀 · 操作次數　'+g.count)
  title(names[g.at]);para(z===6?goal(g).title:clues[m][0])
  if(!s.final){
   const text=[
    '牽引栓與倒庭共用一條齒軌。橋越過直立時，軌道才會移動。',
    '同齒時，月舟和水斗同向各走一格。逆齒使兩輪反向。輪軸分離時，西岸與東岸能互換正反面。',
    '西渠水重壓住上槽。北渠有水時，下槽才能灌滿。離開北渠後，槽裡的水仍在。',
    '直索和交叉索的進給方向相反。看彩窗裡的金線，交叉的那條還繞過天井。',
    '塔身落下兩層可帶走水斗一格，轉向跟著逆齒。接回月舟之後，兩者再次連動。'
   ][z]
   if(text)para(text,'note')
  }
  if(z!==6&&s.link&&!s.final){
   let box=el('div','','measures')
   for(let [what,ok] of demands(s))el('div',(ok?'✦　':'◇　')+what,ok?'on':'off',box)
  }else if(!s.final)para(status(),'on')
  if(g.visited.includes('u'))para('雙星鐘樓 '+(g.memories.includes('chime')?'✦':'◇')+'　棲星庭 '+(g.memories.includes('z')?'✦':'◇'),'note')
  if(s.link)para('雙弦合鳴 '+(g.memories.includes('duet')?'✦':'◇　走過下弦門與離合臺之間的雙弦橋。'),'note')
  if(s.gate&&!g.memories.includes('z'))para('花園舊銘文　逆齒牽起西庭。底閘開後，讓水指向北方，讓石槽停在南岸。','note')
  if(g.s.water===2&&(sidePath.includes(g.at)||g.at==='y'))button('浮鐘謎題',()=>menu('clock'));if(!g.anim)button('羅盤提示',()=>menu('guide'));go('繼續');return
 }
 if(page==='new'||page==='reset'){
  eyebrow('旅程回溯')
  title(page==='new'?'重新啟程？':'重返這一區的起點？')
  para(page==='new'?(location.hash==='#duet'?'雙弦橋試玩將從離合臺重來。一般旅程的進度會保留。':'第三章的旅程將從頭開始。前兩章的紀錄會保留。'):'整座星儀將還原到你第一次抵達這一區時的位置，回憶會保留。可以用復原返回。')
  button('確定',()=>{if(page==='new')start(true);else{g.rewind();close()}});go('取消');return
 }
 eyebrow('雲上天文臺 · 第三章')
 title(g.done?'初日之階':regions[z]);go('繼續旅程')
 para(small()?'左下搖桿行走。拖曳環視，雙指縮放。長按機關可預演。':'方向鍵移動，拖曳環視，滾輪縮放。按空白鍵俯瞰，按定位鍵觀察。\n快捷鍵依注音鍵位標示。ㄆ、ㄍ、ㄑ、ㄒ操作機關。\nㄩ地圖　ㄘ提示　ㄈ復原　ㄣ攝影\nㄔ任務　ㄨ圖鑑　ㄖ回看變化　ㄠ合軸','note')
 let pair=el('div','','pairs')
 const symbols={旅人:'journal',引導:'prefs',星儀:'map',俯瞰:'overview',朝向:'obj',略過:'close',鏡頭:'me',羅盤:'home',重置:'undo',聲音:'sound',畫質:'floor',顯示:'timing',攜帶:'transfer',重新:'undo',回到:'back'}
 const opt=(txt,cb)=>{
  const b=button(txt,cb,'',pair),id=symbols[txt.slice(0,2)]
  if(!id)return
  const icon=el('span','','menuIcon',b)
  icon.setAttribute('aria-hidden','true')
  icon.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24">'+glyph(id,12,12)+'</svg>'
 }
 if(!g.anim&&!g.ending){
  opt('查看站況',()=>{close();showStation()})
  opt('觀察機關',()=>{close();observe(true)})
 }
 opt('旅人手記',()=>menu('journal'));opt('機關圖鑑',()=>menu('book'))
 opt('操作紀錄',()=>menu('history'));opt('引導與操作',()=>menu('prefs'))
 if(!g.anim&&!g.ending){
  opt('星儀地圖',()=>openMap());opt('俯瞰',()=>{close();survey()})
  opt('朝向目標',()=>{const {target,next}=directions(g);if(next){close();g.faceTo(next)}else openMap(1,target)})
  if(intro(g))opt('略過引導',()=>{g.prefs.guide=false;setPrefs();close();say('已收起引導。可在暫停選單重新開啟。',3)})
 }
 opt('鏡頭歸中',()=>{g.centre();g.survey=false;close()})
 if(!g.anim&&!g.ending){
  opt('羅盤提示',()=>menu('guide'));opt('重置此區',()=>menu('reset'))
 }
 opt('聲音　'+(sound.muted?'關':'開'),()=>{sound.mute();menu()})
 opt('畫質　'+['自動','精細','流暢'][quality],()=>{quality=(quality+1)%3;timings.length=0;try{localStorage.setItem('eidolon.living.quality',quality)}catch{}shadows(quality===1?2048:1024);resize();menu()})
 opt('顯示效能',()=>menu('timing'));if(!g.anim&&!g.ending)opt('存檔與讀檔',()=>menu('transfer'))
 opt('重新開始',()=>menu('new'));opt('回到標題',()=>location.reload())
 if(g.stack.length&&!g.anim&&!g.ending)button('復原上次操作',()=>{g.undo();close()})
}
$('chapter').onclick=()=>menu('journal');$('overview').onclick=survey;$('undo').onclick=()=>g.undo();$('help').onclick=()=>menu(g.anim?'pause':g.s.water===2&&(sidePath.includes(g.at)||g.at==='y')?'clock':'guide')
// The map disappears on pointerup. Safari can send the matching click to the
// control underneath it. A new pointerdown or keyboard activation is independent.
$('pause').onpointerdown=()=>{closingMapTap=false}
$('pause').onclick=e=>{
 if(closingMapTap&&e?.detail){closingMapTap=false;return}
 menu()
}
addEventListener('keydown',e=>{
 if(cycleFocus(e))return
 if(e.target?.tagName==='TEXTAREA'&&e.code!=='Escape')return
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 let k=e.code
 if(sheet){
  if(['Escape','KeyM'].includes(k))closeMap()
  else if(k==='Equal'||k==='NumpadAdd')mapCommand('plus')
  else if(k==='Minus'||k==='NumpadSubtract')mapCommand('minus')
  else if(k==='KeyR')mapCommand('home')
  else if(k.startsWith('Arrow')){sheet.yaw+=(k==='ArrowLeft'?.13:k==='ArrowRight'?-.13:0);sheet.pitch=clamp(sheet.pitch+(k==='ArrowUp'?.12:k==='ArrowDown'?-.12:0),-1.47,1.47);redraw()}
  return
 }
 if(e.target===$('chapter')&&k==='Enter'){menu('journal');return}
 if(!g.live){if(['Enter','Space'].includes(k)&&e.target.tagName!=='BUTTON'){e.preventDefault();start()}return}
 if(!paused&&g.sight){
  if(k==='Escape'||k==='KeyF')toggleSight()
  else if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k)){e.preventDefault();g.keys[k]=true}
  return
 }
 if(k==='Escape'){if(g.preview)cancelPress();else if(g.observe)observe(false);else if(paused&&returnPage)returnPage();else paused?close():menu();return}
 if(paused)return
 if(k==='Space'){e.preventDefault();survey();return}
 if(k==='Tab'&&!g.anim){e.preventDefault();tabDown=true;observe(g.prefs.toggle?!g.observe:true);return}
 if(k==='KeyX'&&(canRecord(g)||g.partner)){
  release()
  if(!g.partner)recordPartner(g)
  else if(g.partner.mode==='ready')playPartner(g)
  else cancelPartner(g)
  return
 }
 if(g.partner?.mode==='ready'&&k==='KeyC')return recordPartner(g)
 if(g.partner&&k==='KeyG')return cancelPartner(g)
 if(k==='KeyP'){$('hud').hidden=hidden=!hidden;return}
 if(k==='KeyH'&&!g.anim)return menu('guide')
 if(k==='KeyJ')return menu('book')
 if(k==='KeyT')return menu('journal')
 if(k==='KeyL'&&g.s.link&&!g.s.final&&!g.anim)return menu('stars')
 if(k==='KeyB'&&!g.anim){
  if(g.result)return openMap(0,null,g.result)
  const last=lastAction(g)
  return last?openMap(0,null,{...forecast(last.s,last.id,last.index,last.access),applied:true}):menu('history')
 }
 if(k==='KeyM')return openMap()
 if(k==='KeyZ')return g.undo()
 if(k==='KeyR'){g.centre();g.survey=false;return}
 if(k==='KeyQ'||k==='KeyE')return command(k==='KeyQ'||options(g.s,g.at).length===1?0:1)
 if(g.s.study&&g.s.tank===1&&(k==='KeyF'&&g.at==='f'||k==='KeyV'&&g.at==='g'))return toggleSight(true)
 if(k==='KeyF'&&g.at==='g')return toggleSight()
 if(k==='KeyF'||k==='KeyV'){let i=k==='KeyF'?2:3;if(options(g.s,g.at)[i])command(i);return}
 g.keys[k]=true
})
addEventListener('keyup',e=>{if(e.code==='Tab'&&tabDown){tabDown=false;if(!g.prefs.toggle)observe(false)}g.keys[e.code]=false})
addEventListener('blur',()=>{g.sight=null;release()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&g.live&&!paused)menu()})
let pointers=new Map(),tap=null,spread=0
const distance=()=>{let [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
let canvas=$('view')
canvas.onpointerdown=e=>{
 if(!g.live||paused)return
 if(g.sight){
  if(!g.sight.drag){
   canvas.setPointerCapture(e.pointerId);g.sight.held=true;g.sight.drag={id:e.pointerId,x:e.clientX}
  }
  return
 }
 cancelPress();let p={x:e.clientX,y:e.clientY,id:e.pointerId,len:0};pointers.set(p.id,p);canvas.setPointerCapture(p.id)
 tap=pointers.size===1?p:null
 if(!tap)spread=distance()
}
canvas.onpointermove=e=>{
 if(paused)return
 if(g.sight){
  const drag=g.sight.drag
  if(drag?.id===e.pointerId){
   steerSight(g.sight,(drag.x-e.clientX)*.004)
   drag.x=e.clientX
  }
  return
 }
 let p=pointers.get(e.pointerId);if(!p)return
 let dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;p.len+=Math.hypot(dx,dy)
 if(pointers.size>1){let d=distance();g.zoom=clamp(g.zoom*Math.max(1,spread)/Math.max(1,d),6.2,33);spread=d;g.survey=false}
 else if(tap&&p.len>5){g.manual=true;g.yaw-=.006*dx;g.pitch=clamp(g.pitch+.005*dy,.09,1.39)}
}
canvas.onpointercancel=e=>{if(g.sight?.drag?.id===e.pointerId)toggleSight()}
canvas.onpointerup=e=>{
 if(g.sight?.drag?.id===e.pointerId){g.sight.held=false;g.sight.drag=null;return}
 if(tap?.id!==e.pointerId||tap.len>=7||paused)return
 // A tabletop tap uses exactly the same power, rope and end stops as Q.
 if(g.at==='room'&&g.s.study&&!g.s.small&&!g.anim&&!g.pending&&!g.observe&&!g.survey&&
    !g.route.length&&atLanding(g)){
  const ray=new T.Raycaster()
  ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},cam)
  if(ray.intersectObject(g.city.workshop.model,true).length)return command(0)
 }
 g.click(e.clientX,e.clientY)
}
canvas.onlostpointercapture=e=>{canvas.onpointercancel(e);pointers.delete(e.pointerId);if(tap?.id===e.pointerId)tap=null}
canvas.onwheel=e=>{if(paused||g.sight)return;g.manual=true;g.survey=false;g.zoom=clamp(g.zoom+e.deltaY*.015,6.2,33)}
let stick=$('stick')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
function steer(e){
 if(!stick.hasPointerCapture(e.pointerId))return
 let b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,d=Math.max(27,Math.hypot(x,y))
 g.stick=[x/d,y/d];stick.firstChild.style.transform='translate('+x/d*27+'px,'+y/d*27+'px)'
}
stick.onpointermove=steer;stick.onlostpointercapture=()=>{g.stick=[0,0];stick.firstChild.style.transform=''}
function frame(now){
 if(sheet)mapFrame(now)
 if(g.live&&!paused&&!g.preview&&now>last&&now-last<2500){
  timings.push(now-last);if(timings.length>180)timings.shift()
 }
 let dt=clamp((now-last)/1000,0,.2);last=now
 if(!paused&&g.preview){paint()}
 else if(!paused){
  g.step(dt)
  if(counter%5===0)g.city.detail(quality===2||!quality&&(ren.soft||scale<.86),g.foot)
  g.photo(!counter||counter%(ren.soft?6:quality===2?4:!quality&&small()?2:1)===0)
  if(g.live){
   if(g.time>stamp)$('caption').style.opacity=0
   refresh();pins();paint()
   if(g.done){g.done=false;menu('win')}
  }
  frames++;counter++
  if(now-next>1900){
   let fps=frames*1000/(now-next)
   if(!quality&&g.live&&counter>12){
    let r=clamp(scale*(fps<29?.86:fps>54?1.09:1),ren.soft?.49:.63,1)
    if(Math.abs(r-scale)>.03){scale=r;resize()}
   }
   frames=0;next=now
  }
 }
}
shadows(quality===1?2048:quality===2||small()?1024:1536);resize();addEventListener('resize',resize);runFrames(frame)
