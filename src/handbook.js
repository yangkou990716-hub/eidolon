import {returnBook,liveRing} from './guituView.js'
import {names,regions,zones,options,path,demands} from './instrument.js'
import {goal,forecast,intro,directions,relationships} from './navigation.js'
import {book as baseBook,lessons,stories,lastAction,outcome,purpose,journey} from './guide.js'
import {alignment} from './alignment.js'
import {plates} from './plates.js'

export function journal(page,g,{el,button,menu,close,openMap,setPrefs,mobile,back}){
 if(!['journal','book','lessons','history','notes','links','stars'].includes(page)&&!page.startsWith('entry/'))return false
 const {s,at,prefs}=g,ob=goal(g),busy=g.anim||g.ending
 const book=returnBook(s,baseBook)
 const seen=Object.keys(book).filter(id=>g.visited.includes(id))
 const leg=directions(g),trail=journey(g)
 const count=demands(s).filter(([,ok])=>ok).length
 const taskIds=[...new Set([ob.id,...leg.route.filter(id=>id!==at||!book[id]),...Object.keys(names).filter(id=>ob.title.includes(names[id]))])]
 const activeIds=new Set([at,...taskIds])
 const panel=el('section','','fieldbook')
 const add=(tag,label='',cls='',target=panel)=>el(tag,label,cls,target)
 const btn=(label,fn,cls='',target=panel)=>button(label,fn,cls,target)
 const row=()=>add('div','','bookRow')
 const photo=(id,target)=>{
  if(!plates[id])return add('div',book[id][1],'note',target)
  const image=add('img','','',target)
  image.alt=names[id]+'的遊戲實景'
  image.src=plates[id]
 }
 const chip=(text,target)=>add('small',text,'chip',target)
 const mast=add('div','','bookHead')
 if(back)btn('‹ 返回',back,'minor',mast)
 add('strong',page==='stars'?'合軸星盤':'旅人手記','',mast)
 btn('回到遊戲',close,'resume',mast)
 const tabs=add('nav','','bookTabs')
 for(const [id,label] of [['journal','任務'],['book','圖鑑'],['notes','故事'],['links','關係'],['history','操作紀錄']]){
  const active=page===id||id==='book'&&page.startsWith('entry/')||id==='journal'&&['lessons','stars'].includes(page)
  const tab=btn(label,()=>menu(id,true),active?'current':'',tabs)
  tab.setAttribute('aria-pressed',String(active))
  tab.setAttribute('aria-label',({book:'機關圖鑑',history:'操作紀錄',notes:'旅途故事',links:'機關關係'})[id]||label)
 }
 function fact(label,body){
  const p=add('div','','fact')
  add('b',label,'',p);add('div',body,'',p)
 }
 const sub=title=>add('h3',title)
 const destination=(id,target)=>{
  if(busy)return
  btn('在地圖上看',()=>openMap(id===leg.target?0:1,id),'',target)
  const route=path(g.edges,at,id)
  if(route?.length>1){
   const next=route[1]
   btn('看向'+names[next],()=>{close();g.faceTo(next)},'accent',target)
  }
 }
 const identify=(ids,label)=>{
  const choices=ids.filter(id=>purpose[id])
  if(!choices.length)return
  sub(label)
  const group=add('div','','lookups')
  for(const id of choices)btn(names[id]+(seen.includes(id)?' ›':book[id]?' · 預覽':' · 地標'),()=>menu('entry/'+id),'minor',group)
 }
 const tutorial=()=>{
  const done=g.visited.includes('n')||s.water||s.link||s.final
  const now=done?8:goal({...g,prefs:{...prefs,guide:true,mode:1}}).stage
  const list=add('ol','','steps')
  for(const [i,text] of lessons.entries()){
   const state=i+1<now?'complete':i+1===now?'now':'later'
   const item=add('li','',state,list)
   add('b',state==='complete'?'✓':String(i+1),'',item)
   add('div',s.court!=null&&i===6?'翻橋讓配重落座，沿金線走到月舟':s.study&&i===5?'選導軌，讓配重落在菱形壓板':text,'',item)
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
  if(leg.next)add('p','步行　'+leg.line,'routeLine',hero)
  if(!ob.stage&&leg.hint.index!=null)chip('下一個機關　'+names[leg.target],hero)
  if(ob.note)add('small',ob.note,'',hero)
  if(!busy){
   destination(leg.target,row())
   btn('卡住了？看逐步提示',()=>menu('guide'),'minor')
  }
  if(s.link&&!s.final)btn('合軸 '+count+' / 6　查看六項條件 ›',()=>menu('stars'),'accent')
  identify(taskIds,'任務地點')
  const latest=trail[0]
  const story=btn('',()=>menu('notes'),'op')
  add('strong','旅途故事 · '+latest.title,'',story)
  add('small',latest.text+' '+latest.reason,'',story)
  if(intro(g))tutorial()
  else{
   btn('重看新手任務',()=>menu('lessons'),'minor')
   if(s.link){
    sub('雙弦橋　·　可選探索')
    if(g.memories.includes('duet'))fact('已收集','雙弦合鳴　兩岸的鐘聲沿著你走過的青銅弦，同時抵達。')
    if(!s.final&&!s.sun){
     if(!s.duet)add('p','回初始鉸橋撥弦，輪軸咬合時用倒面，分離時用左牆。')
     else{
      add('p','下弦門和離合臺之間有一座青色雙線橋。走到對岸就能聽到合鳴，不用繞過星弧和迴流臺。')
      destination((g.crossing??at)==='v'?'l':'v',row())
     }
    }
   }
  }
  const mechanism={
   o:'導軌在左牆時可調整。菱形壓板連接倒庭。日銷的倒影左右相反，逆齒會再反轉一次。',
   n:'在兩輪刻度上左右拖曳，放開轉一格。移出刻度可取消。離合臺能切換傳動。',
   u:'滿斗到空心軸上方時，可以拉開斗底，也可以走上岸灌水。',
   r:'蓄壓後可留在這裡借水壓拉槽，也能走回分水盤分開調節。',
   g:'蓄壓後，分水盤和北渠各有一個眺望點。從不同高度觀察三環，鎖定的斜橋能走。',
   f:'高處和低處的近環位置不同。對不齊時回分水盤從低處看。',
   i:'水上和水下共用一根支架。返回時，托住的一端會留在上方。',
   room:'屋頂的藍穹和東窗的金線是兩個地標。模型和外牆一起轉，只有縮小才能抽窗榫。',
   out:s.home?'雙環記得你走過的腳步。你可以在腳下重錄，殘影會一直等。':'選玩殘影。由東壁出發，十秒內走到歸途鉸橋，稍等再折橋。回放時提早站上雙環，能一起接上迴廊。'
  }[at]
  if(s.study&&mechanism)fact('觀察',mechanism)
  if(seen.includes(at))btn('認識這裡的'+names[at],()=>menu('entry/'+at),'accent')
  btn('機關關係',()=>menu('links'),'minor')
  btn('操作紀錄',()=>menu('history'),'minor')
 }else if(page==='notes'){
  sub('旅途故事')
  for(const {id,title,text} of trail){
   const group=add('article','','story')
   chip(regions[zones[id]]+'　／　'+names[id],group)
   add('h3',title,'',group)
   add('p',text,'',group)
   if(seen.includes(id))btn('回看'+names[id],()=>menu('entry/'+id),'minor',group)
   const memories={n:['chime','duet'],g:['z']}[id]||[]
   for(const key of memories)if(g.memories.includes(key))add('p',{
    chime:'雙星鐘樓 · 我舉起手，天上的星也舉起了手。',
    duet:'雙弦合鳴 · 下弦門和離合臺的鐘聲沿著青銅弦，同時抵達。',
    z:'棲星庭 · 原來每一盞星光，都有人在等。'
   }[key],'memory',group)
  }
 }else if(page==='links'){
  sub('機關關係')
  const all=relationships(g)
  const related=all.filter(([a,b])=>activeIds.has(a)||activeIds.has(b))
  const render=(links,target)=>{for(const [a,b,text,on] of links){
   const group=add('article','','linkRow',target)
   chip(names[a]+' → '+names[b],group)
   add('p',text+(on?'　· 連動中':'　· 未連動'),'',group)
  }}
  if(related.length)render(related,panel)
  else add('p','附近還沒有發現連動的機關。')
  if(!busy&&all.length)btn('在地圖查看完整關係圖',()=>openMap(3),'accent')
  if(all.length>related.length){
   const more=add('details')
   add('summary','其他已發現的關係　'+(all.length-related.length),'',more)
   render(all.filter(r=>!related.includes(r)),more)
  }
 }else if(page==='stars'&&s.link&&!s.final){
  sub('合軸 '+count+' / 6')
  add('p',s.sun&&s.study?'日銷已扣上。回初始鉸橋，比對水中日銷和齒向。':s.sun?'日銷已扣上。回初始鉸橋，轉動初日。':count===6?'六星已亮。回白石長橋，扣上日銷。':'點選機關名稱，在地圖上查看位置。')
  const last=lastAction(g)
  if(last){
   const f=forecast(last.s,last.id,last.index,last.access)
   if(f.changes.length)fact('上次',f.label+' · '+f.changes.map(c=>c.detail).join('。'))
  }
  if(prefs.mode!==2&&prefs.preview)for(const [index,a] of options(s,at).entries()){
   if(!a.next)continue
   const f=forecast(s,at,index)
   if(f.changes.length)fact('預演',a.label+' · '+f.changes.map(c=>c.detail).join('。'))
  }
  for(const item of alignment(s)){
   const group=add('article','','starRow')
   add('strong',(item.ok?'✦ 已達成　':'◇ 尚缺　')+item.label,item.ok?'complete':'',group)
   add('p','目前　'+item.now,'',group)
   add('p','目標　'+item.target,'',group)
   if(!item.ok)add('p','尚缺　'+item.missing.join('、'),'missing',group)
   const buttons=add('div','','lookups',group)
   if(!busy)for(const id of item.ids)btn(names[id]+' ↗',()=>openMap(1,id,null,true),'minor',buttons)
  }
 }else if(page==='book'){
  identify(taskIds.filter(id=>!seen.includes(id)),'任務預覽 · 未計入走訪')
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
   const f=forecast(last.s,last.id,last.index,last.access),desc=book[last.id]
   sub(names[last.id]+' · '+f.label)
   if(desc)fact('前後',desc[2](last.s)+' → '+desc[2](s))
   fact('結果',f.note)
   for(const change of f.changes)fact('合軸',change.detail)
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
  if(!seen.includes(id)){
   if(!taskIds.includes(id)||!purpose[id]){add('p','暫無這個地點的紀錄。');return true}
   sub(names[id]+' · '+regions[zones[id]])
   if(plates[id]){
    const frame=add('div','','detailCrop')
    photo(id,frame)
    chip('局部預覽 · 尚未走訪',frame)
   }else chip('地圖路標',panel)
   add('p',purpose[id])
   if(!busy&&!book[id])destination(id,row())
   if(!back)btn('回任務',()=>menu('journal'),'minor')
   return true
  }
  const [use,why,read]=book[id],banner=add('div','',plates[id]?'banner':'')
  if(plates[id])photo(id,banner)
  chip(regions[zones[id]]+'　／　'+names[id],banner)
  if(purpose[id])add('p',purpose[id])
  fact('現在',read(s));fact('操作',use);fact('影響',s.study&&['o','c'].includes(id)?'掛鉤後，配重要落在菱形壓板上，倒庭才會接橋。回到左牆可以換軌。':why)
  if(!busy&&(!s.home||book[id]===baseBook[id]||liveRing(s,id)))destination(id,row())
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
