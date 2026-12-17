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
  if(g.odometer>.1)note('移動',now)
  if(g.s.roll===1&&!g.anim)note('翻橋',now)
  if(g.at==='c')note('牽引栓',now)
  if(g.s.claw&&!g.anim)note('掛鉤',now)
  if(g.at==='o'&&g.s.claw)note('掛鉤後回橋',now)
  if(g.at==='n')note('月舟',now)
  if(!g.anim&&g.s.gear===0)note('分離輪軸',now)
  if(!g.anim&&g.s.water===1)note('成功取水',now)
  const next=[scene,quality,direction].join(' · ')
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
  return {首次切換場景秒數:checkpointAt,前景秒數:seconds(now),操作畫面秒數:tenth(playing/1000),首次到達秒數:{...mark},觀察紀錄:events.slice(),
   緩衝尺寸:[...buffers],場景:[...groups].filter(([,g])=>g.times.length).map(([name,g])=>
    ({場景:name,尺寸:[...g.sizes],...summary(g.times)}))}
 }
 return {note,event,frame,visibility,report,interrupt,checkpoint}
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
 let run,session=0
 $('part').hidden=$('begin').hidden=true
 start.textContent=device?'開始實機測試':'開始試玩'
 element(title,'p','本頁只在記憶體記錄操作里程碑與幀率。重新整理即清除，不上傳、不改正式進度。從暫停選單查看結果。','trialNote')
 const clock=()=>performance.now()
 function begin(){
  run=recorder(clock())
  session++
 }
 start.onclick=()=>{ui.start(true);begin()}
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
  const data={版本:build,類型:device?'實機':'試玩',繪圖:ren.soft?'WASM':'WebGL 2',最後站位:names[g.at],...r}
  if(device){
   const ua=navigator.userAgent
   data.iOS=ua.match(/OS ([0-9_]+)/)?.[1]?.replaceAll('_','.')||'請手填'
   data.瀏覽器=ua.match(/(?:Version|Chrome|CriOS|Firefox)\/[0-9.]+/)?.[0]||'請手填'
  }
  const report=JSON.stringify(data,null,2)
  element(panel,'p','前景 '+r.前景秒數+' 秒　·　'+names[g.at]+'　·　'+data.繪圖,'on')
  element(panel,'p',Object.entries(r.首次到達秒數).map(([k,v])=>k+' '+v+' 秒').join('　')||'尚未到達里程碑。','logline')
  const results=element(panel,'div','','trialResults')
  for(const row of r.場景){
   element(results,'div',row.場景+'　'+row.幀數+' 幀','on')
   element(results,'div',row.FPS+' FPS　P50 '+row.P50毫秒+' ms　P95 '+row.P95毫秒+' ms')
  }
  const pair=element(panel,'div','','pairs')
  const copy=button(pair,'複製結果',async()=>{
   try{await navigator.clipboard.writeText(report);copy.textContent='已複製'}
   catch{const area=element(panel,'textarea','','savebox');area.readOnly=true;area.value=report;area.focus();area.select()}
  })
  button(pair,'下載 JSON',()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([report],{type:'application/json'}))
   a.download='eidolon-'+(device?'device':'trial')+'-'+session+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),15000)
  })
  button(panel,'繼續旅程',ui.close,'word')
  if(device){
   element(panel,'p',r.首次切換場景秒數===null?'請先連續玩開場 15 分鐘。切換場景後只統計效能。':'已切換場景。初見計時已停止，效能仍會繼續統計。','note')
   const list=element(panel,'div','','pairs')
   for(const [label,snap] of Object.entries(stops))button(list,label,()=>{
    run.checkpoint(clock())
    g.stack=[];g.marks={};g.memories=[];g.visited=snap.visited.slice()
    g.resetTo(snap);g.intro=0;g.visit(g.at);g.save();ui.close()
   })
  }
  panel.scrollTop=0
 }
 // Menu hooks are installed only in the generated trial copy.
 g.onFieldMenu=page=>{
  if(!run)return
  run.interrupt()
  if(page==='guide'||page==='clock')run.event('提示',clock(),names[g.at])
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
 g.onFieldMap=()=>{run?.interrupt();run?.event('地圖',clock(),names[g.at])}
}
