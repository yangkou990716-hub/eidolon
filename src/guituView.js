import {contacts,floors} from './guituTakes.js'
import {homeNames} from './guitu.js'
import {names,options,search,zones} from './instrument.js'

const titles=['','留步','逆岔','讓路','回擺','倒懸','引渡','雙聲','歸燈']
const clues=['',
 '鉸橋兩頭都斷了。牆上有兩枚環。',
 '近岔有銅痕，來時的橋上有另一道。',
 '橫梁下只容一人。承石旁多了一塊落腳處。',
 '兩岸的拉索繞在同一根軸上。',
 '逆齒朝著岔口。','空臺和岸邊共用一條索。','兩枚栓隔著一段空槽。','左索臺有來時的銅痕。中銷只容一人。']
const why=['',
 '腳步會停在錄製結束的地方。兩枚環各牽著對面的橋。',
 '腳步跟著岔橋換岸。另一人要壓著來時的橋。',
 '有人停在承石上時，窄口過不去。踩過和停住不同。',
 '站在拉索的另一端，同一段腳步會把橋拉回來。',
 '岔口容不下兩個人。占住原路，才會把影子送到逆齒。',
 '牽索岸有繩頭，懸錘下有止輪。影子踩住止輪就轉不動了。',
 '從移臺走到前栓，才能把重量留在那裡。另一道腳步要從側栓出發。',
 '腳步要從合流橋穿過中銷，隨橋換到另一岸。留下中間的路。']
export const onReturn=(s,at)=>!!s.home&&!s.link&&zones[at]===4
export function reading(s){
 const {origin,from,to,ghost}=contacts(s)
 if(s.home===8&&s.pawl>=2)return ['右索有人守住了','左索帶回了舊橋面','兩岸都扣住了','燈還暗著。迴流臺就在腳下。'][s.pawl-2]
 if(s.home===7&&s.pawl&&!origin&&!from)return '雙聲 · 前栓有人守著'
 if(origin)return '錄製中 · 從'+names[origin]+'出發'
 const title=titles[s.home]
 if(ghost)return title+' · 殘影在'+names[ghost]
 if(from)return title+' · '+names[from]+' → '+names[to]
 return title+' · '+clues[s.home]
}
export function returnHint(s,at){
 const step=search(s,at,u=>u.home!==s.home||u.link).list?.[0]
 if(!step)return
 const [id,index]=step
 return {id,index,lines:[clues[s.home],why[s.home],reading(s),'在'+names[id]+'選擇「'+options(s,id)[index].label+'」。']}
}
export function filterReturn(shown,s){
 for(const id in homeNames)if(!liveRing(s,id))shown.delete(id)
}
export const liveRing=(s,id)=>!!s.home&&!s.link&&floors[s.home]?.includes(id)&&
 !(s.home===8&&s.pawl===5&&id!=='blade')
export function returnLinks(s){
 if(!s.home||s.link||s.home===8&&s.pawl===5)return []
 const {from,to,ghost}=contacts(s),links=[]
 if(s.home===7&&s.pawl)links.push(['raft','relay','前段腳步',true])
 if(from&&to)links.push([from,to,'錄下的腳步',!!ghost])
 if(to&&ghost&&to!==ghost)links.push([to,ghost,'回放落點',true])
 return links
}
const ringNotes={
 out:'東壁的腳步能留下來。',tab:'牆上的高環繫著側邊的橋。',sideTab:'低環的銅索繞向東壁。',
 turn:'橋面翻過去，牆就成了路。',part:'橋轉過去，齒痕也跟著走。',inlet:'近岔的銅痕在橋面上。',sill:'遠岔背面有一道閘。',
 beam:'擋桿下只能站一個人。',cove:'窄口旁的石臺能容下一人。',stall:'支架一動，橫梁就會移位。',
 catcher:'兩端的索都繞過這裡。',low:'低處的繩頭隨上方的索擺動。',high:'高處的索能把橋拉回來。',
 knock:'懸槌在兩岸的繩頭之外。',heel:'背軸把橋面的重量送到岔口。',spur:'外臂會隨岔口收起。',
 tooth:'逆齒跟著岔口轉動。',axis:'橋的另一面通往懸錘。',brake:'岸上還繫著引渡臺的纜繩。',
 weight:'止輪藏在懸錘下。',raft:'移臺下有一層較低的橋。',relay:'前栓承住側橋。',
 peg:'側索的另一端垂在後栓。',shoe:'兩條索都繃緊時，橋才穩。',blade:'橋面翻回來，兩側的索才看得清。',
 eye:'中銷只容得下一人。',westPin:'左索的銅痕朝著合流橋。',eastPin:'右索穿過對面的鎖舌。'
}
export function returnBook(s,base){
 if(!s.home)return base
 const book={...base}
 for(const [id,note] of Object.entries(ringNotes)){
  const read=q=>{
   if(!liveRing(q,id))return '已離開這段路'
   const {origin,from,to,ghost}=contacts(q)
   if(ghost===id||q.home===7&&q.pawl&&id==='relay')return '殘影在這裡'
   if(origin===id)return '正在錄製'
   if(from===id)return '錄製起點'
   if(to===id)return '錄製終點'
   return titles[q.home]
  }
  book[id]=['在雙環間錄製腳步，走到另一端再回放。',note,read]
 }
 return book
}
export function feedback(s,n,result){
 const h=s.home
 if(n.home!==h)return result('接橋',clues[n.home])
 const {from,to,ghost}=contacts(n)
 if(n.writing)return result('錄製中','走到想停下的雙環，再收錄腳步。')
 if(s.writing)return from?result('收錄腳步',reading(n)):result('取消錄製','雙環空了。')
 if(h===8){
  if(n.pawl!==s.pawl)return result('歸燈',['橋面轉向左岸。','橋面轉向右岸。','腳步穿過中銷。左岸垂下一條索。','橋面轉回來了。右索仍扣著。','同一串腳步，這次踏在左岸。','對岸還沒亮。只剩中銷了。'][n.pawl])
  if(ghost)return result('回放',ghost==='eye'?'中銷被堵住了。兩側都沒有路。':'殘影在'+names[ghost]+'。合流橋的索還鬆著。')
 }
 if(h===2&&n.pawl===2)return result('轉接','你踩住了來時的橋。影子把另一頭帶到遠岔。')
 if(h===2&&n.pawl!==s.pawl&&s.pawl!==2)return result('轉橋','橋板轉向'+(n.pawl?'遠岔。':'近岔。')+'銅痕還在同一面。')
 if(h===3&&n.pawl!==s.pawl)return result('移梁',['橫梁降回原位。','橫梁升起了。支架與遠岔之間的路收起了。','擋桿讓開了，橋接上接索臺。'][n.pawl])
 if(h===5&&n.pawl===2)return result('鎖住逆齒','影子壓住了逆齒，倒懸橋能翻面了。')
 if(h===6&&s.pawl!==n.pawl&&!n.writing)return result('移臺',
  ['止輪扣回軌道。','止輪鬆開了。移臺靠向懸錘。','移臺降到下層。繩子還在舊岸。'][n.pawl])
 if(h===7&&s.pawl!==n.pawl)return result('雙聲',['前段已收回。','前栓托住了側橋，第一道腳步留在這裡。','後栓扣住了。橋在兩道腳步之間接上了。'][n.pawl])
 if(!ghost)return result('收回殘影',reading(n))
 let note='殘影停在'+names[ghost]+'。'
 if(h===1)note+=ghost==='tab'?'側環臺那頭接上了。':ghost==='sideTab'?'東壁那頭接上了。':'兩枚環都空著。'
 if(h===2)note+=ghost!=='sill'?'遠岔的閘沒動。':to==='inlet'?'銅痕吻合了。來時的橋還翹著。':'腳步踩在光面。背面的銅痕還空著。'
 if(h===3)note+=ghost==='beam'?'它堵住了窄口。':from==='sill'&&ghost==='cove'?'承石響了一聲。窄口空出來了。':'遠岔的索沒有帶動讓石。'
 if(h===4)note+=n.pawl===2?'橋擺回來了。背軸接上了。':n.pawl===1?'兩岸接起來了，橋還能往回擺。':
  from!=='catcher'?'接索臺的繩子還鬆著。':'腳下的環和殘影沒壓在一起。'
 if(h===5)note+=n.pawl?'原路被你擋住了。逆齒轉向橋側。':ghost==='tooth'?'踩到了齒座，岔口卻沒轉。':'岔口仍朝向橋心。'
 if(h===6)note+=from==='brake'&&ghost==='weight'?(n.pawl?'懸錘拉住了空臺。':'懸錘把止輪壓住了。'):ghost==='raft'?'移臺上多了一個人。岸上的繩子鬆了。':'繩子要從牽索岸拉起。'
 if(h===7)note+=!s.pawl?'前索沒繃緊。':ghost==='shoe'?'你和影子擠在後栓上。':'側栓下還有一段空槽。'
 return result('回放',note)
}
