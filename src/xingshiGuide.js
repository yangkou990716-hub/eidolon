import {stage,stations} from './xingshi.js'
import {search,options,names} from './instrument.js'

const facts=[
 null,
 ['內盤四、外盤六','內盤到二時先過橋，去換外圈的小齒。',s=>'內盤 '+s.driver+'　外盤 '+s.ring+'　每齒走'+s.ratio+'格'],
 ['橋面二、擋梁一、銷二','雙索會輪流牽梁、牽兩端、只牽橋。銷在橋上。',s=>'橋 '+s.hoist+'　梁 '+s.beam+'　銷 '+s.pin+'　'+['牽梁','雙索','牽橋'][s.clutch]],
 ['北岸對準第二刻','先翻外岸棘爪。反向時奇刻跨兩岸，偶刻跨一岸。',s=>['南','東','北','西'][s.arm]+'岸　偏心 '+s.camber+'　'+(s.pawl?'逆行':'順行')],
 ['青銅斗停在第五刻','進水兩刻，洩水一刻。砝碼也會把人往下帶。',s=>'水 '+s.load+'　砝碼 '+s.ballast+'　下沉 '+s.drop],
 ['第四刻向空心軸送水','二刻開側橋。順齒帶斗兩格，逆齒退一格。水口可單轉。',s=>'水口 '+s.drum+'　斗在'+['底部','取水口','最高點','空心軸'][s.wheel]+(s.reverse?'　逆齒':'　順齒')],
 ['升八刻，缺口對二','第四刻有螺母。螺距只改高度，逆轉能修正缺口。',s=>'高度 '+s.height+'　缺口 '+s.notch+'　螺距 '+s.pitch],
 ['沿金線回到塔頂','門邊有一盞剛擦過的油燈。',()=> '缺口接上了逆齒廊。']
]
const cache=new WeakMap()
export function starGoal(s,at){
 const k=stage(s)
 if(!k)return
 let hit=cache.get(s)
 if(hit?.at===at)return hit
 const [title,note,read]=facts[k]
 const [id,index]=k===7?['t',1]:search(s,at,u=>stage(u)>k).list[0]
 const line=read(s),act=options(s,id)[index]
 hit={at,id,index,title:at===id?title:'走到'+names[id],note:line,
  lines:[title,line,note,names[id]+' · 選擇「'+act.label+'」。']}
 cache.set(s,hit)
 return hit
}
export function starResult(s,next){
 if(s.driver!=null&&!s.sluice&&!s.lift&&next.lift===1)
  return {short:'斗落一格',note:'斗落到底。塔升到中層。',links:[['u','t']]}
 if(s.driver!=null&&!s.sluice&&!s.lift&&s.wheel!==next.wheel&&s.orbit===2&&s.flip)
  return {short:'空斗換位',note:'塔腳絞輪只牽水斗。斗在'+['底刻','取水口','最高點','空心軸'][next.wheel]+'。',links:[['t','u']]}
 const k=stage(s),after=stage(next)
 if(k===7&&!after)return
 if(k||after){
  const [,clue,read]=facts[after||k]
  return {short:'',note:read(next)+'。'+clue,links:[]}
 }
}
export const starBook=Object.fromEntries(Object.keys(stations).map((id,i)=>{
 const [title,clue,read]=facts[[2,2,3,3,4,5,6,4,5,6][i]]
 return [id,[title,clue,s=>s.driver==null?'尚未抵達':read(s)]]
}))

// Leave the optional compass intact. On the landing itself ask about
// the observable motion before revealing any suggested destination.
export function prediction(s,at){
 if(s.driver==null||s.sluice||s.lift)return
 if(at==='t'){
  if(!s.water)return '空心軸裡還沒有水。'
  if(s.gear)return '絞輪和月舟共用一根軸。'
  return ['斗已觸底。塔靠什麼升起？','斗懸在取水口。繩子繃緊了。','斗越過塔索了。','斗在繩子的另一側。'][s.wheel]
 }
 if(at==='l')return s.gear?'兩針一起走。哪一針該留下？':'水斗停住了。船能走多遠？'
 if(at==='n'){
  if(s.water===2)return '塔在北岸。船底的金線朝哪裡？'
  if(s.orbit===1&&s.flip&&!s.wheel)return
  if(s.gear)return s.orbit===3&&!s.flip?'西岸有一對能分開的齒。':'船走一格，水斗會停在哪裡？'
  return s.wheel?'水斗沒到底。哪裡能牽動它？':'水斗停在底部。船在哪一面？'
 }
 if(at==='u'&&s.water===2)return s.wheel?'船在下面。哪一轉能搭上？':'斗底和船舷一樣高了。'
}
