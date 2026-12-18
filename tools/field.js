// Included in the opt-in test build only. No player identifiers or saved games.
const tenth=n=>Math.round(n*10)/10
export function summary(times){
 if(!times.length)return null
 const a=times.slice().sort((a,b)=>a-b)
 return {幀數:a.length,FPS:tenth(a.length*1000/a.reduce((n,d)=>n+d,0)),
  P50毫秒:tenth(a[Math.floor(a.length*.5)]),P95毫秒:tenth(a[Math.floor(a.length*.95)]),
  超過50毫秒:a.filter(t=>t>50).length,最慢毫秒:tenth(a.at(-1))}
}
export function recorder(start){
 let prev=null,key='',hiddenAt=null,hidden=0,playing=0,checkpointAt=null
 const mark={},events=[],groups=new Map(),buffers=new Set()
 let lastAt,still=null,firstPause=null,exit=null
 const periods=new Map()
 let lastPeriod,lastActivity
 const controls={地圖:0,提示:0,圖鑑:0,預演:0,回看:0}
 function opened(name,now,station){
  if(hiddenAt!==null||checkpointAt!==null)return
  if(Object.hasOwn(controls,name))controls[name]++
  event(name,now,station)
 }
 function seconds(now){return tenth(Math.max(0,(hiddenAt??now)-start-hidden)/1000)}
 function note(name,now){
  if(hiddenAt===null&&checkpointAt===null&&!(name in mark))mark[name]=seconds(now)
 }
 function event(name,now,station){
  if(hiddenAt!==null||checkpointAt!==null)return
  events.push({事件:name,秒數:seconds(now),站位:station})
  note(name,now)
 }
 function interrupt(){prev=null}
 function checkpoint(now){checkpointAt??=seconds(now);interrupt()}
 function visibility(isHidden,now){
  if(isHidden)hiddenAt??=now
  else if(hiddenAt!==null){hidden+=now-hiddenAt;hiddenAt=null}
  interrupt()
 }
 function frame(now,g,scene,quality,direction,size){
  if(hiddenAt!==null)return
  // Charge each interval to the previous onscreen activity. Pauses,
  // background time and checkpoint jumps have no behavioural samples.
  if(checkpointAt===null){
   if(prev!==null&&now>prev)lastPeriod[lastActivity]+=now-prev
   if(!periods.has(scene))periods.set(scene,{走路:0,機關演出:0,停留:0})
   lastPeriod=periods.get(scene)
   lastActivity=g.anim?'機關演出':g.speed>.09?'走路':'停留'
  }
  // Station names change halfway across the span. Count an arrival
  // only when the traveller reaches the actual platform.
  const dock=g.p?.[g.at],landed=!dock||Math.hypot(g.pos.x-dock.x,g.pos.y-dock.y,g.pos.z-dock.z)<=Math.sqrt(g.ground?.[g.at]?.rr??2.6**2)+1e-6
  if(g.odometer>.1)note('移動',now)
  if(g.s.roll===1&&!g.anim)note('翻橋',now)
  if(checkpointAt===null){
   if(g.at==='w'&&!g.s.claw&&landed){
    note('側廊',now)
    if(g.speed<.09)still??=seconds(now)
    else if(still!==null){firstPause??=tenth(seconds(now)-still);still=null}
   }else if(lastAt==='w'&&g.at!=='w'&&!exit){
    exit=g.at==='o'?'回到鉸橋':g.at==='c'?'往牽引栓':'離開側廊'
    note('離開側廊',now)
   }
   if(g.at!=='w'||landed)lastAt=g.at
  }
  if(g.at==='c'&&landed)note('牽引栓',now)
  if(g.s.claw&&!g.anim)note('掛鉤',now)
  if(g.at==='o'&&landed&&g.s.claw)note('掛鉤後回橋',now)
  if(g.at==='n'&&landed)note('月舟',now)
  if(!g.anim&&g.s.gear===0)note('分離輪軸',now)
  if(!g.anim&&g.s.water===1)note('成功取水',now)
  if(g.s.study&&!g.anim){
   if(g.s.roll===2&&g.s.claw)note(g.s.channel?'菱板接橋':'圓板未接橋',now)
   if(g.s.water===2)note('供塔',now)
   if(g.s.tank)note('蓄壓',now)
   if(g.s.mirror)note('進入倒影',now)
   if(g.s.brace)note('托起橋面',now)
   if(g.s.small)note('進入模型',now)
   if(g.s.latch)note('抽出窗榫',now)
   if(g.s.lens)note('三環斜橋',now)
   if(g.s.final)note('初日',now)
  }
  if(g.s.duet)note('開啟雙弦橋',now)
  if(g.memories?.includes('duet'))note('走完雙弦橋',now)
  if(g.sight)note('開啟對景',now)
  if(g.anim?.sight)note('對景接橋',now)
  const next=[scene,quality,direction,size].join(' · ')
  if(prev!==null&&now>prev){
   playing+=now-prev
   if(key===next){
    const group=groups.get(key)
    group.times.push(now-prev)
    group.sizes.add(size)
   }
  }
  buffers.add(size)
  if(!groups.has(next))groups.set(next,{times:[],sizes:new Set([size])})
  key=next;prev=now
 }
 function report(now){
  return {首次切換場景秒數:checkpointAt,前景秒數:seconds(now),操作畫面秒數:tenth(playing/1000),首次到達秒數:{...mark},
   首次側廊停步秒數:firstPause,首次側廊出口:exit,主動查看次數:{...controls},事件紀錄:events.slice(),
   分區秒數:[...periods].map(([區域,p])=>({區域,走路:tenth(p.走路/1000),機關演出:tenth(p.機關演出/1000),停留:tenth(p.停留/1000)})),
   緩衝尺寸:[...buffers],場景:[...groups].filter(([,g])=>g.times.length).map(([name,g])=>
    ({場景:name,尺寸:[...g.sizes],...summary(g.times)}))}
 }
 return {note,opened,event,frame,visibility,report,interrupt,checkpoint}
}
export function enableField(ui,ren,names,zones,quality,stops,build){
 const $=id=>document.getElementById(id),g=ui.g
 const device=new URLSearchParams(location.search).get('mode')==='device'
 const title=$('title'),view=$('view'),start=$('third')
 const element=(parent,tag,label,cls='')=>{
  const node=document.createElement(tag)
  node.textContent=label;node.className=cls;parent.append(node);return node
 }
 const button=(parent,label,fn,cls='')=>{
  const b=element(parent,'button',label,cls);b.onclick=fn;return b
 }
 let run,session=0,answers,lastPage
 const questions=[
  ['首次卡點',['未觀察','無卡點','操作不清楚','找不到路','看不懂名詞','知道目標但解不出謎']],
  ['首次迷路',['未觀察','未迷路','白石長橋','初始鉸橋','側廊','牽引栓','倒庭','其他']],
  ['回答前翻選單',['未觀察','有','沒有']],
  ...['能預測月舟換岸與翻面','能預測水流和渡槽的差別','能預測虹吸下沉','能分辨通路與裝飾','能指出翻橋後的新路','能解釋掛鉤的影響','能用圖鑑說明機關','提示有幫助','能說出捷徑兩端','能比較對景與按鍵操作'].map(q=>[q,['未觀察','能','不能']])
 ]
 $('part').hidden=$('begin').hidden=true
 start.textContent=device?'開始實機測試':'開始試玩'
 element(title,'p','本頁只在記憶體記錄機關操作、分區時間、觀察紀錄與幀率。重新整理即清除，不上傳、不改正式進度。從暫停選單查看結果。','trialNote')
 const clock=()=>performance.now()
 function begin(){
  run=recorder(clock())
  answers={};lastPage=null
  session++
 }
 const scene=device&&new URLSearchParams(location.search).get('scene')
 const garden=scene==='garden',moon=scene==='moon'
 function jump(snap){
  run.checkpoint(clock())
  g.partner=null;g.stack=[];g.marks={};g.memories=[];g.visited=snap.visited.slice()
  g.resetTo(snap);g.intro=0;g.visit(g.at);g.save();ui.close()
 }
 if(garden)start.textContent='試玩花園對景'
 if(moon)start.textContent='試玩月舟連動'
 if(g.rehearsal)start.textContent='試玩雙弦橋'
 start.onclick=()=>{
  ui.start(true);begin()
  if(g.rehearsal)return
  if(moon)jump(stops.月舟)
  if(garden){
   jump(stops.懸河花園)
   g.say('選「對景接橋」，左右拖曳，把準星對準另一岸的環。',7)
  }
 }
 document.addEventListener('visibilitychange',()=>run?.visibility(document.hidden,clock()))
 function sample(now){
  if(!run&&g.live)begin()
  if(run&&g.live&&!ui.paused&&!g.preview){
   const scene=g.anim?.kind==='hinge'&&g.at==='o'?'翻橋':['庭院','青銅星室','花園','雙穹室','歸途','終章'][zones[g.at]]
   run.frame(now,g,scene,quality(),innerWidth>innerHeight?'橫向':'直向',view.width+' × '+view.height)
  }else run?.interrupt()
  requestAnimationFrame(sample)
 }
 requestAnimationFrame(sample)
 function show(){
  const panel=$('menu')
  panel.replaceChildren()
  element(panel,'div','E I D O L O N   /   '+(device?'實機':'試玩'),'caps')
  element(panel,'h2','本次紀錄')
  const r=run.report(clock())
  const data={版本:build,類型:device?'實機':g.rehearsal?'雙弦橋':'試玩',繪圖:ren.soft?'WASM':'WebGL 2',最後站位:names[g.at],...r}
  if(device){
   const ua=navigator.userAgent
   data.iOS=ua.match(/OS ([0-9_]+)/)?.[1]?.replaceAll('_','.')||'請手填'
   data.瀏覽器=ua.match(/(?:Version|Chrome|CriOS|Firefox)\/[0-9.]+/)?.[0]||'請手填'
  }
  // Optional post-play observations. Never infer comprehension from input.
  if(!device)data.觀察紀錄=answers
  const report=()=>JSON.stringify(data,null,2)
  element(panel,'p','前景 '+r.前景秒數+' 秒　·　'+names[g.at]+'　·　'+data.繪圖,'on')
  element(panel,'p',Object.entries(r.首次到達秒數).map(([k,v])=>k+' '+v+' 秒').join('　')||'尚未到達里程碑。','logline')
  const results=element(panel,'div','','trialResults')
  for(const row of r.場景){
   element(results,'div',row.場景+'　'+row.幀數+' 幀','on')
   element(results,'div',row.FPS+' FPS　P50 '+row.P50毫秒+' ms　P95 '+row.P95毫秒+' ms')
  }
  if(!device){
   const section=element(panel,'details','','trialResults')
   element(section,'summary','試玩後填寫觀察紀錄')
   element(section,'p','請匿名記下玩家對「你在找什麼？為什麼要往前走？」的原話。可留白，請勿填姓名或聯絡資訊。')
   element(section,'p','操作前問「你覺得接下來會發生什麼？」操作後再問「你是怎麼想出來的？」請分開記錄。')
   element(section,'p','先問「現在要去哪？哪個東西能動？動了影響哪裡？」記下第一次注意到的東西、誤解和是否翻選單。')
   for(const stage of ['首次翻橋後','懸河花園','導軌預測','導軌推理','倒影預測','倒影推理','模型預測','模型推理','現在要去哪','哪個東西能動','動了影響哪裡','首次觀察與誤解']){
    const prompt=stage+'原話',label=element(section,'label',stage)
    const input=element(label,'textarea','','savebox')
    input.maxLength=240;input.value=answers[prompt]||''
    input.oninput=()=>{answers[prompt]=input.value.slice(0,240)}
   }
   for(const [prompt,choices] of questions){
    const row=element(section,'label',prompt)
    const picker=element(row,'select','')
    for(const text of choices)element(picker,'option',text)
    picker.value=answers[prompt]||choices[0]
    picker.onchange=()=>{answers[prompt]=picker.value}
   }
  }
  const pair=element(panel,'div','','pairs')
  const copy=button(pair,'複製結果',async()=>{
   try{await navigator.clipboard.writeText(report());copy.textContent='已複製'}
   catch{const area=element(panel,'textarea','','savebox');area.readOnly=true;area.value=report();area.focus();area.select()}
  })
  button(pair,'下載 JSON',()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([report()],{type:'application/json'}))
   a.download='eidolon-'+(device?'device':'trial')+'-'+session+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),15000)
  })
  button(panel,'繼續旅程',ui.close,'word')
  if(device){
   element(panel,'p',r.首次切換場景秒數===null?'請先連續玩開場 15 分鐘。切換場景後只統計效能。':'已切換場景。初見計時已停止，效能仍會繼續統計。','note')
   const list=element(panel,'div','','pairs')
   for(const [label,snap] of Object.entries(stops))button(list,label,()=>jump(snap))
  }
  panel.scrollTop=0
 }
 // Menu hooks are installed only in the generated trial copy.
 g.onFieldCommand=label=>run?.event(label,clock(),names[g.at])
 g.onFieldRestart=begin
 g.onFieldClose=()=>{lastPage=null}
 g.onFieldMenu=page=>{
  if(!run)return
  run.interrupt()
  if((page==='guide'||page==='clock')&&lastPage!==page)run.opened('提示',clock(),names[g.at])
  lastPage=page
  if(page==='book')run.opened('圖鑑',clock(),names[g.at])
  if(!device&&page==='pause'){
   // Only a human observer can confirm understanding. Never infer it from a move.
   const controls=element($('menu'),'div','','pairs')
   for(const label of ['理解連動','找不到路','不懂機關','操作不清楚']){
    button(controls,'記錄'+label,()=>{
     run.event(label,clock(),names[g.at])
     ui.close()
    })
   }
  }
  if(page==='pause'||page==='win')button($('menu'),'本次紀錄',show,'word')
 }
 g.onFieldMap=preview=>{lastPage=null;run?.interrupt();run?.opened(!preview?'地圖':preview.applied?'回看':'預演',clock(),names[g.at])}
}
