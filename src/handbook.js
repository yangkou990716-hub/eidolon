import {names,regions,zones,options,path,demands} from './instrument.js'
import {goal,forecast,intro} from './navigation.js'
import {book,lessons,stories,lastAction,outcome} from './guide.js'
import {plates} from './plates.js'

export function journal(page,g,{el,button,menu,close,openMap,setPrefs,mobile}){
 if(!['journal','book','lessons','history'].includes(page)&&!page.startsWith('entry/'))return false
 const {s,at,prefs}=g,ob=goal(g),busy=g.anim||g.ending
 const seen=Object.keys(book).filter(id=>g.visited.includes(id)||id===at)
 const panel=el('section','','fieldbook')
 const add=(tag,label='',cls='',target=panel)=>el(tag,label,cls,target)
 const btn=(label,fn,cls='',target=panel)=>button(label,fn,cls,target)
 const row=()=>add('div','','bookRow')
 const photo=(id,target)=>{
  const image=add('img','','',target)
  image.alt=names[id]+'的遊戲實景'
  image.src=plates[id]
 }
 const chip=(text,target)=>add('small',text,'chip',target)
 const mast=add('div','','bookHead')
 add('strong','旅人手記','',mast)
 btn('回到遊戲',close,'resume',mast)
 const tabs=add('nav','','bookTabs')
 for(const [id,label] of [['journal','任務'],['book','機關圖鑑'],['history','操作紀錄']]){
  const active=page===id||id==='book'&&page.startsWith('entry/')||id==='journal'&&page==='lessons'
  btn(label,()=>menu(id),active?'current':'',tabs).setAttribute('aria-pressed',String(active))
 }
 function fact(label,body){
  const p=add('div','','fact')
  add('b',label,'',p);add('div',body,'',p)
 }
 const sub=title=>add('h3',title)
 const destination=(id,target)=>{
  if(busy)return
  btn('在地圖上看',()=>openMap(1,id),'',target)
  const route=path(g.edges,at,id)
  if(route?.length>1){
   const next=route[1]
   btn('看向'+names[next],()=>{close();g.faceTo(next)},'accent',target)
  }
 }
 const tutorial=()=>{
  const done=g.visited.includes('n')||s.water||s.link||s.final
  const now=done?8:goal({...g,prefs:{...prefs,guide:true,mode:1}}).stage
  const list=add('ol','','steps')
  for(const [i,text] of lessons.entries()){
   const state=i+1<now?'complete':i+1===now?'now':'later'
   const item=add('li','',state,list)
   add('b',state==='complete'?'✓':String(i+1),'',item)
   add('div',text,'',item)
  }
  if(!done&&prefs.mode!==2)btn(prefs.guide?'略過新手任務':'重新開啟新手任務',()=>{
   prefs.guide=!prefs.guide
   if(prefs.guide)prefs.track=true
   setPrefs();menu('journal')
  },'minor')
 }
 if(page==='lessons'){
  sub('新手任務')
  add('p',(mobile?'左下搖桿走路，拖曳空白處轉頭。':'用 WASD 走路，拖曳畫面轉頭。')+(prefs.preview&&prefs.mode!==2?'長按機關看預演，關閉預演後再點才會執行。':'可以在引導設定開啟操作預演。'))
  tutorial()
 }else if(page==='journal'){
  const hero=add('div','','objective')
  chip(ob.stage?'新手任務　'+ob.stage+' / '+lessons.length:ob.note?'長期目標':'目前任務',hero)
  add('strong',ob.title,'',hero)
  const target=ob.nearby||ob.id,route=path(g.edges,at,target)
  const line=route?.length>1?'下一站　'+names[route[1]]:route?'你在'+names[at]:'目標的路還沒接通。先觀察附近的機關。'
  add('p',ob.note&&!ob.stage?'附近線索　'+ob.note:ob.note||line,'',hero)
  if(ob.note&&route?.length>1)add('small',line,'',hero)
  if(ob.cue)add('small',ob.cue,'',hero)
  if(!busy){
   destination(target,row())
   btn('卡住了？看逐步提示',()=>menu('guide'),'minor')
  }
  if(intro(g))tutorial()
  else{
   btn('重看新手任務',()=>menu('lessons'),'minor')
   if(s.link){
    sub('雙弦橋　·　可選探索')
    if(g.memories.includes('duet'))fact('已收集','雙弦合鳴　兩岸的鐘聲沿著你走過的青銅弦，同時抵達。')
    if(!s.final&&!s.sun){
     if(!s.duet)add('p','回初始鉸橋撥弦，兩輪相連時用倒面，分開時用左牆。')
     else{
      add('p','下弦門和離合臺之間有一座青色雙線橋。走到對岸就能聽到合鳴，不用繞過星弧和迴流臺。')
      destination((g.crossing??at)==='v'?'l':'v',row())
     }
    }
   }
   if(s.link&&!s.final){
    sub('扣上日銷前，確認這六件事')
    for(const [label,ok] of demands(s))add('p',(ok?'✓　':'○　')+label,ok?'complete':'')
   }
  }
  if(seen.includes(at))btn('認識這裡的'+names[at],()=>menu('entry/'+at),'accent')
  btn('旅途故事與機關關係',()=>menu('notes'),'minor')
 }else if(page==='book'){
  sub('走訪過的機關與地點　'+seen.length+' / '+Object.keys(book).length)
  const gallery=add('div','','bookGrid')
  for(const id of [at,...seen.slice().reverse()].filter((id,i,ids)=>seen.includes(id)&&ids.indexOf(id)===i)){
   const tile=btn('',()=>menu('entry/'+id),'tile',gallery)
   photo(id,tile)
   add('strong',names[id],'',tile)
   add('small',(id===at?'目前位置 · ':'')+book[id][2](s),'',tile)
  }
  if(!seen.length)add('p','走到第一個機關時，這裡就會出現它的照片。')
 }else if(page==='history'){
  const last=lastAction(g)
  if(last){
   const f=forecast(last.s,last.id,last.index),desc=book[last.id]
   sub(names[last.id]+' · '+f.label)
   if(desc)fact('前後',desc[2](last.s)+' → '+desc[2](s))
   fact('結果',f.note)
   for(const [label,links] of [['接通',f.added],['斷開',f.removed],['連動',f.links]]){
    if(links.length)fact(label,links.map(([a,b])=>names[a]+' → '+names[b]).join('、'))
   }
   if(!busy)btn('在地圖上看變化',()=>openMap(0,null,{...f,applied:true}),'accent')
  }else add('p','這裡會顯示最近一次機關操作的結果。')
  if(!busy&&options(s,at).length&&prefs.mode!==2&&prefs.preview){
   sub('現在可以做什麼')
   for(const [k,a] of options(s,at).entries()){
    const line=btn('',()=>{if(a.next)openMap(0,null,forecast(s,at,k))},'op')
    add('strong',a.label+(a.next?'　預演 ›':'　暫時不能用'),'',line)
    add('small',a.blocked||'預計效果　'+outcome(s,at,a).short,'',line)
    if(!a.next)line.disabled=true
   }
  }
 }else{
  const id=page.slice(6)
  if(!seen.includes(id))return true
  const [use,why,read]=book[id],banner=add('div','','banner')
  photo(id,banner)
  chip(regions[zones[id]]+'　／　'+names[id],banner)
  fact('現在',read(s));fact('操作',use);fact('影響',why)
  if(!busy)destination(id,row())
  if(id===at)btn('看這裡的操作和結果',()=>menu('history'),'minor')
  if(stories[id]){
   const more=add('details')
   add('summary','閱讀這裡的故事','',more)
   add('p',stories[id],'',more)
  }
  btn('回機關圖鑑',()=>menu('book'),'minor')
 }
 return true
}
