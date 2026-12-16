import {normalize} from './migration.js'
import {dial} from './overlay.js'
import {v,cam,ren,shadows,clamp,H} from './world.js'
import {Passage} from './passage.js'
import {sidePath,vessels,measure,names,zones,regions,titles,milestone,clues,flow,area,options,nextStep,demands,ready,path,initial,search,mod} from './instrument.js'
import * as sound from './echo.js'
const $=id=>document.getElementById(id),small=()=>innerWidth<760||matchMedia('(pointer: coarse)').matches
let margin=[0,0,0,0],lastSvg,readout=[],press=-1
let stamp=0,quality=0,scale=ren.soft?.65:1,paused=false,hidden=false,counter=0,changed='',hint=0,reportKey='',epoch=0
let last=performance.now(),next=last,frames=0
const timings=[]
let lastQuality=0
try{quality=clamp(parseInt(localStorage.getItem('eidolon.living.quality'))||0,0,2)}catch{}
function say(text,sec=4){
 $('caption').textContent=text;$('caption').style.opacity=text?1:0;stamp=g.time+sec
}
const g=new Passage(say)
function resize(){
 if(typeof getComputedStyle==='function'){
 let edge=getComputedStyle($('edges'));margin=['top','right','bottom','left'].map(x=>parseFloat(edge[x])||0)
 }
 let cap=quality===1?2500:quality===2?920:1640
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 ren.setPixelRatio(Math.min(devicePixelRatio,quality===1?2:1.55,cap/Math.max(innerWidth,innerHeight))*(quality?1:scale))
 ren.setSize(innerWidth,innerHeight,false)
}
function start(fresh=false){
 sound.start();g.start(fresh);last=performance.now();$('title').hidden=true;$('hud').hidden=false
 $('turns').hidden=true;$('undo').hidden=false;$('pins').hidden=false;changed='';hidden=false;hint=0;close()
}
$('third').onclick=()=>start()
$('third').textContent=g.saved?'繼續第三章':'進入第三章'
for(let [btn,hash] of [['begin','I'],['part','II']])$(btn).onclick=()=>{location.hash=hash;location.reload()}
for(let id of ['begin','part','third'])$(id).disabled=false
$('help').ariaLabel='提示 H';$('overview').ariaLabel='俯瞰 Space';$('pause').ariaLabel='暫停 Esc'
function status(){
 const s=g.s,r=zones[g.at],f=flow(s)
 if(sidePath.includes(g.at)||g.at==='y')return s.water===2?'八刻壺 '+s.v8+'　五刻壺 '+s.v5+'　三刻壺 '+s.v3+'\n'+(s.v8===4&&s.v5===4?'鐘橋已開':'刻度目標　4   /   4   /   0'):'空心軸尚未充水'
 if(s.final)return '✦　初日'
 if(r===0)return ['正面','側面','倒面'][s.roll]+'   ·   '+(s.claw?'牽引已接合':'牽引已分離')+(s.sun?'   ·   日銷已扣上':'')
 if(r===1)return '月舟 '+['南','東','北','西'][s.orbit]+'／'+(s.flip?'正':'倒')+'   ·   '+(s.gear?(s.reverse?'逆向連動':'同向連動'):'分軸')+'\n水斗 '+['下','泉','頂','軸'][s.wheel]+'   ·   '+['空斗','已裝水','中軸已充水'][s.water]+'   ·   塔 '+(s.lift+1)+'F'
 if(r===2)return (s.valve?'北渠':'西渠')+'   ·   '+(f.south||f.north?'通水':'斷流')+'   ·   '+['蓄池空置','蓄壓已封存','底閘已開'][s.tank]+'\n水車'+(f.power?'運轉':'靜止')+(s.siphon?'　·　下槽充水':'')
 if(r===3)return ['天頂','西壁','地底','東壁'][s.house]+'   ·   '+(s.inside?'朝外':'朝內')+'   ·   軌位 '+(s.rail+1)+' / 3\n'+(s.hook===2?'交叉索 · 向外進給':s.hook?'直索 · 向內進給':'曲柄已分離')+'   ·   '+(s.shutter?'東窗開啟':'東窗關閉')
 return '合軸   '+demands(s).filter(x=>x[1]).length+' / 6'
}
function el(tag,txt='',cls='',parent=$('menu')){
 let e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;parent.append(e);return e
}
function button(txt,fn,cls='',where){let b=el('button',txt,cls,where);b.onclick=fn;return b}
function command(i){if(!paused){g.command(i);changed=''}}
function refresh(){
 let id=g.at,z=g.s.final?5:zones[id],a=g.anim
 let k=[id,g.count,!!a,g.survey,g.route.at(-1),g.memories.length].join('/')
 if(changed===k)return
 changed=k
 $('number').textContent=['I','II','III','IV','V','VI'][z]+'  ·  '+titles[z]
 $('name').textContent=regions[z];el('small','　'+names[id]+'  ›','',$('name'))
 $('meter').textContent=a?'':status()
 $('overview').classList.toggle('selected',g.survey);$('hud').classList.toggle('survey',g.survey)
 let dock=$('dock');dock.replaceChildren();readout=[]
 let acts=options(g.s,id)
 if(a){
  if(a.kind!=='final'&&a.kind!=='hinge')el('div','·   ✧   ·','dockmotion',dock)
 }else if(g.route.length)button('停下 · '+names[g.route.at(-1)],()=>{g.route=[];g.pending=null},'',dock)
 else if(acts.length){
  acts.forEach((a,i)=>{
   let b=button('',()=>{press=-1;command(i)},a.blocked?'locked':'',dock)
   b.onpointerdown=()=>press=i;b.onpointerleave=b.onpointercancel=b.onpointerup=()=>press=-1
   el('b',acts.length===1?'E':['Q','E','F','V'][i],'',b);b.append(document.createTextNode(a.label))
   b.title=a.blocked||a.label
   readout.push({label:a.label,blocked:a.blocked,key:acts.length===1?'E':['Q','E','F','V'][i]})
  })
 }else{
  let exits=g.edges.filter(e=>e[0]===id||e[1]===id).map(e=>e[0]===id?e[1]:e[0])
  if(exits.length===1)button('前往  ·  '+names[exits[0]],()=>g.go(exits[0]),'',dock)
  else button('俯瞰路線',survey,'',dock)
 }
}
let tags={}
export function paint(){
 let labels=[]
 for(let [id,t] of Object.entries(tags))if(!t.hidden)labels.push([id,Math.round(parseFloat(t.mx)),Math.round(parseFloat(t.my)),t.textContent,t.className])
 let dock=$('dock')
 let acts=g.anim?[]:readout.length?readout:Array.from(dock.children,b=>({label:b.textContent}))
 let {svg,boxes}=dial(g,innerWidth,innerHeight,small(),status(),g.time<=stamp?$('caption').textContent:'',acts,labels,press,margin)
 if(lastSvg!==svg){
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
 let tag=button(names[id],()=>{if(!g.anim&&g.go(id)&&g.survey)survey()},'pin',$('pins'))
 tag.hidden=true;tags[id]=tag
}
function pins(){
 let all=g.survey,reach=area(g.edges,g.at),used=[],maxY=innerHeight-(small()?126:104)
 let open=g.edges.flatMap(([a,b])=>a===g.at?[b]:b===g.at?[a]:[])
 let order=Object.keys(names).sort((a,b)=>Number(reach.has(b))-Number(reach.has(a)))
 for(let id of order){
  let tag=tags[id];tag.hidden=true
  if(g.anim||g.ending||g.route.length)continue
  if(!all&&(!open.includes(id)||g.speed>.35))continue
  if(id==='end'&&!g.s.final||g.s.final&&!reach.has(id))continue
  let w=g.p[id],p=v(w.x,w.y,w.z),len=p.distanceTo(g.pos)
  if(!reach.has(id)&&len>42)continue
  let d=p.project(cam)
  let x=(d.x+1)*innerWidth*.5,y=(1-d.y)*innerHeight*.5-(all?14:23)
  let near=reach.has(id)
  if(!near&&(d.z>1||d.z< -1||Math.abs(d.x)>.93||Math.abs(d.y)>.89))continue
  let point=''
  if(!all&&y>maxY&&Math.abs(d.x)<.24)y=maxY
  if(d.z>1||d.z< -1){if(all)continue;x=innerWidth*.5;y=maxY+9}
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
function release(){g.keys={};g.stick=[0,0];$('stick').firstChild.style.transform=''}
function close(){paused=false;$('menu').hidden=true;last=performance.now();sound.pause(false);changed='';if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur()}
function survey(){
 if(!g.live||paused||g.ending||g.anim)return
 g.survey=!g.survey
 if(g.survey)say('金色地名可直接步行。拖曳可環視，灰色地名尚未接通。',4.7)
 else say('',0)
}
function menu(page='pause'){
 if(!g.live)return
 paused=true;release();hidden=false;$('hud').hidden=false
 let pane=$('menu');pane.hidden=false;pane.replaceChildren()
 if(page!=='win')sound.pause(true)
 const z=zones[g.at],s=g.s,m=milestone(s)
 let eyebrow=txt=>el('div',txt,'caps'),title=txt=>el('h2',txt),para=(txt,cls)=>el('p',txt,cls),go=txt=>button(txt,close,'word')
 if(page==='win'){
  eyebrow('E I D O L O N   ·   I I I . 1')
  title('日出，從橋下升起')
  para('最初，他們造了一座橋，讓城裡的人能看見星星。後來，橋的另一面也有人點起了燈。')
  if(g.memories.length)para(g.memories.length===2?'這一次，兩座花園都聽見了回音。':'遠方傳來一聲鐘響。')
  para(g.count+' 次操作　·　'+g.memories.length+' / 2 處星光回憶','note')
  go('停留在晨光裡');button('回到終演前',()=>{g.undo();close()});button('回到標題',()=>location.reload());return
 }
 if(page==='timing'){
  eyebrow('F R A M E   /   '+timings.length);title('顯示效能')
  let a=timings.slice().sort((x,y)=>x-y)
  para((ren.soft?'WASM 軟體繪圖':'WebGL 2')+'　'+$('view').width+' × '+$('view').height)
  if(a.length>1)para('最近 '+a.length+' 幀　'+(a.length*1000/a.reduce((s,i)=>s+i)).toFixed(1)+' FPS\n中位間隔 '+a[Math.floor(a.length*.5)].toFixed(1)+' ms　P95 '+a[Math.floor(a.length*.95)].toFixed(1)+' ms','on')
  else para('請先在世界中走動一會兒。')
  para('依頁面回呼間隔計算。不同視角、畫質與裝置的結果會不同。','note')
  button('清除樣本',()=>{timings.length=0;close()});go('回到旅程');return
 }
 if(page==='transfer'){
  eyebrow('S A V E   /   I I I');title('攜帶旅程')
  para('可複製這段紀錄到另一個檔案，或貼入第三章的舊紀錄。讀入後會取代本頁進度。','note')
  let box=el('textarea','','savebox');box.value=JSON.stringify(g.saved);box.setAttribute('aria-label','旅程紀錄')
  button('選取紀錄',()=>{box.focus();box.select()})
  let warning=para('','note')
  button('讀入並取代進度',()=>{
   try{
    let copy=normalize(JSON.parse(box.value)),q=copy.s
    if(!names[copy.at]||!Object.keys(initial).every(k=>Number.isInteger(q[k])&&q[k]>=0&&q[k]<=({orbit:3,wheel:3,house:3,roll:2,lift:2,water:2,tank:2,rail:2,hook:2,v8:8,v5:5,v3:3}[k]||1))||q.v8+q.v5+q.v3!==8)throw Error()
    if(!search(q,copy.at,(u,a)=>u.final&&a.has('end')).list)throw Error()
    g.saved={s:q,at:copy.at,count:Math.max(0,Number(copy.count)||0),mem:['chime','z'].filter(i=>copy.mem?.includes(i)),visited:Object.keys(names).filter(i=>copy.visited?.includes(i)),won:!!copy.won}
    start()
   }catch{warning.textContent='無法讀入。請檢查紀錄是否完整。'}
  })
  go('取消');return
 }
 if(page==='clock'){
  let seq=measure(s),step=seq?.[0]
  eyebrow('T H E   T W I N   B E L L S');title('八刻水，兩口鐘')
  para('將水在三壺之間傾倒，直到來源流空或另一壺裝滿。兩座大鐘各得四刻水時，三座浮鐘將接成橋。')
  para(status(),'on')
  if(step){let [i,k]=step;button('顯示一步',function(){this.textContent=names[i]+' · '+options(s,i)[k].label})}
  button('主線提示',()=>menu('guide'));go('回到旅程');return
 }
 if(page==='guide'){
  if(reportKey!==JSON.stringify([g.at,s]))hint=0
  reportKey=JSON.stringify([g.at,s])
  eyebrow('C O M P A S S   /   '+(hint+1))
  title(clues[m][0]);para(clues[m][1])
  if(hint>0)para(clues[m][2])
  if(hint>1){
   let result=nextStep(s,g.at),step=result.list?.[0]
   if(step){
    let [i,k]=step,a=options(s,i)
    para('下一步　'+names[i]+'　·　'+a[k].label,'on')
    button('走到'+names[i],()=>{close();g.go(i)})
   }else if(s.final)button('沿著天階走',()=>{close();g.go('end')})
   else para('可使用復原回到前一刻。')
  }else button(hint?'只看下一步':'再給一點提示',()=>{hint++;menu('guide')})
  button('查看星儀與通路',()=>menu('atlas'));go('回到旅程');return
 }
 if(page==='atlas'){
  eyebrow('M E R I D I A N   /   '+g.count)
  title(names[g.at]);para(clues[m][0])
  if(!s.final){
   const text=[
    '牽引栓與倒庭共用一條齒軌。橋越過直立時，軌道才會移動。',
    '同齒時，月舟和水斗同向各走一格。逆齒使兩輪反向。分軸時，西岸與東岸能互換正反面。',
    '西渠水重壓住上槽。北渠有水時，下槽才能灌滿。離開北渠後，槽裡的水仍在。',
    '直索和交叉索的進給方向相反。看彩窗裡的金線，交叉的那條還繞過天井。',
    '塔身落下兩層可帶走水斗一格，轉向跟著逆齒。接回月舟之後，兩者再次連動。'
   ][z]
   if(text)para(text,'note')
  }
  if(s.link&&!s.final){
   let box=el('div','','measures')
   for(let [what,ok] of demands(s))el('div',(ok?'✦　':'◇　')+what,ok?'on':'off',box)
  }else if(!s.final)para(status(),'on')
  if(!g.anim){
   let near=[...area(g.edges,g.at)].filter(i=>i!==g.at)
   if(near.length){
    para('沿目前相連的路步行前往','note')
    const pairs=el('div','','pairs')
    for(let id of near)button(names[id],()=>{close();g.go(id)},'',pairs)
   }
  }
  if(g.visited.includes('u'))para('雙星鐘樓 '+(g.memories.includes('chime')?'✦':'◇')+'　棲星庭 '+(g.memories.includes('z')?'✦':'◇'),'note')
  if(s.gate&&!g.memories.includes('z'))para('花園舊銘文　逆齒牽起西庭。底閘開後，讓水指向北方，讓石槽停在南岸。','note')
  if(g.s.water===2&&(sidePath.includes(g.at)||g.at==='y'))button('浮鐘謎題',()=>menu('clock'));if(!g.anim)button('羅盤提示',()=>menu('guide'));go('繼續');return
 }
 if(page==='new'||page==='reset'){
  eyebrow('R E W I N D')
  title(page==='new'?'重新啟程？':'重返這一區的起點？')
  para(page==='new'?'第三章的旅程將從頭開始。前兩章的紀錄會保留。':'整座星儀將還原到你第一次抵達這一區時的位置，回憶會保留。可以用復原返回。')
  button('確定',()=>{if(page==='new')start(true);else{g.rewind();close()}});go('取消');return
 }
 eyebrow('E I D O L O N   /   I I I . 1')
 title(g.done?'初日之階':regions[z]);go('繼續旅程')
 para(small()?'點地名或地面行走，左下搖桿移動。拖曳環視，雙指縮放。':'WASD 移動　拖曳環視　滾輪縮放　點地面行走\nQ / E / F / V 操作　空白鍵俯瞰　H 提示　Z 復原　P 攝影','note')
 let pair=el('div','','pairs')
 const opt=(txt,cb)=>button(txt,cb,'',pair)
 opt('星儀與通路',()=>menu('atlas'))
 opt('鏡頭歸中',()=>{g.centre();g.survey=false;close()})
 if(!g.anim&&!g.ending){
  opt('羅盤提示',()=>menu('guide'));opt('重置此區',()=>menu('reset'))
 }
 opt('聲音　'+(sound.muted?'關':'開'),()=>{sound.mute();menu()})
 opt('畫質　'+['自動','精細','流暢'][quality],()=>{quality=(quality+1)%3;timings.length=0;try{localStorage.setItem('eidolon.living.quality',quality)}catch{}shadows(quality===1?2048:1024);resize();menu()})
 opt('顯示效能',()=>menu('timing'));if(!g.anim&&!g.ending)opt('攜帶旅程',()=>menu('transfer'))
 opt('重新開始',()=>menu('new'));opt('回到標題',()=>location.reload())
 if(g.stack.length&&!g.anim&&!g.ending)button('復原上次操作',()=>{g.undo();close()})
}
$('chapter').onclick=()=>menu('atlas');$('overview').onclick=survey;$('undo').onclick=()=>g.undo();$('help').onclick=()=>menu(g.anim?'pause':g.s.water===2&&(sidePath.includes(g.at)||g.at==='y')?'clock':'guide');$('pause').onclick=()=>menu()
addEventListener('keydown',e=>{
 if(e.target?.tagName==='TEXTAREA'&&e.code!=='Escape')return
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 let k=e.code
 if(e.target===$('chapter')&&k==='Enter'){menu('atlas');return}
 if(!g.live){if(['Enter','Space'].includes(k)&&e.target.tagName!=='BUTTON'){e.preventDefault();start()}return}
 if(k==='Escape'){paused?close():menu();return}
 if(paused)return
 if(k==='Space'){e.preventDefault();survey();return}
 if(k==='KeyP'){$('hud').hidden=hidden=!hidden;return}
 if(k==='KeyH'&&!g.anim)return menu('guide')
 if(k==='KeyM')return menu('atlas')
 if(k==='KeyZ')return g.undo()
 if(k==='KeyR'){g.centre();g.survey=false;return}
 if(k==='KeyQ'||k==='KeyE')return command(k==='KeyQ'?0:1)
 if(k==='KeyF'||k==='KeyV'){let i=k==='KeyF'?2:3;if(options(g.s,g.at)[i])command(i);return}
 g.keys[k]=true
})
addEventListener('keyup',e=>g.keys[e.code]=false)
addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&g.live&&!paused)menu()})
let pointers=new Map(),tap=null,spread=0
const distance=()=>{let [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
let canvas=$('view')
canvas.onpointerdown=e=>{
 if(!g.live||paused)return
 let p={x:e.clientX,y:e.clientY,id:e.pointerId,len:0};pointers.set(p.id,p);canvas.setPointerCapture(p.id)
 tap=pointers.size===1?p:null
 if(!tap)spread=distance()
}
canvas.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p)return
 let dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;p.len+=Math.hypot(dx,dy)
 if(pointers.size>1){let d=distance();g.zoom=clamp(g.zoom*Math.max(1,spread)/Math.max(1,d),6.2,33);spread=d;g.survey=false}
 else if(tap&&p.len>5){g.manual=true;g.yaw-=.006*dx;g.pitch=clamp(g.pitch+.005*dy,.09,1.39)}
}
canvas.onpointerup=e=>{if(tap?.id===e.pointerId&&tap.len<7&&!paused)g.click(e.clientX,e.clientY)}
canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);if(tap?.id===e.pointerId)tap=null}
canvas.onwheel=e=>{g.survey=false;g.zoom=clamp(g.zoom+e.deltaY*.015,6.2,33)}
let stick=$('stick')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
function steer(e){
 if(!stick.hasPointerCapture(e.pointerId))return
 let b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,d=Math.max(27,Math.hypot(x,y))
 g.stick=[x/d,y/d];stick.firstChild.style.transform='translate('+x/d*27+'px,'+y/d*27+'px)'
}
stick.onpointermove=steer;stick.onlostpointercapture=()=>{g.stick=[0,0];stick.firstChild.style.transform=''}
function frame(now){
 if(g.live&&!paused&&now>last&&now-last<2500){
  timings.push(now-last);if(timings.length>180)timings.shift()
 }
 let dt=clamp((now-last)/1000,0,.2);last=now
 if(!paused){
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
 requestAnimationFrame(frame)
}
shadows(quality===1?2048:quality===2||small()?1024:1536);resize();addEventListener('resize',resize);requestAnimationFrame(frame)
