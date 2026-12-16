// 所有通路判斷來自同一份插槽定義。catalog 只用來找斷點，絕不交給碰撞或自動行走。
import {initial,names,zones,regions,options,poses,bridges,path,area,mod,milestone,clues,ready,flow,demands,nextStep,search,vessels,measure} from './instrument.js'
export const ids=Object.keys(names)
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export const upName=r=>['正面','左壁','倒面','右壁'][mod(Math.round(r))]
export const has=(arr,i,j)=>arr.some(([a,b])=>i===a&&j===b||i===b&&j===a)
const cfg='eidolon.wayfinding.preferences'
export const defaults={mode:1,track:true,guide:true,preview:true,assist:1,toggle:false,reduce:false}
export function preferences(){
 let s={...defaults,reduce:!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
 try{
  let data=JSON.parse(localStorage.getItem(cfg)||'{}')
  for(let k in s)if(typeof s[k]===typeof data[k]&&(typeof s[k]!=='number'||[0,1,2].includes(data[k])))s[k]=data[k]
 }catch{}
 return s
}
export function keep(o){try{localStorage.setItem(cfg,JSON.stringify(o))}catch{}}
export const tools={
 o:'人和橋一起轉動，原本的牆會變成地面。',c:'牽引栓能把倒庭的齒軌接上橋軸。',a:'日銷能鎖住整座星儀的主軸。',
 n:'月舟沿軌道公轉，也能翻到底面。',l:'這裡控制月舟和水斗輪的離合。',u:'水斗在輪上升降。裝滿時無法越過輪頂。',p:'從這裡把泉水裝進水斗。',j:'這根空心軸將水壓送往高塔。',t:'水壓推升螺旋塔，出口也跟著轉。',d:'這組齒輪改變連動方向。',
 g:'轉動分水盤，改變水流方向。',m:'渡槽沿南北兩條河床移動。',r:'蓄水池能在水流中斷後保留壓力。',h:'這座橋能翻到水面下。',k:'下層水槽跟著渡槽移動，也能靠虹吸升降。',x:'底閘能釋放蓄水池的壓力。',e:'水車把水流轉為遠方的動力。',
 room:'外殼繞軸旋轉，內室能獨立翻面。',key:'繩索的繞法控制房屋進給方向。',bolt:'配重透過繩索牽動天窗。',turn:'鉸橋把東壁與歸途接起來。',hub:'迴流臺控制舊廊的傳動鏈。',
 y:'壺裡的水量決定浮鐘的高度。',cup5:'一次倒到來源空，或另一邊滿。',cup3:'三刻水會托起小浮鐘。'
}
export const intro=g=>g.prefs?.guide!==false&&g.prefs?.mode!==2&&!g.visited?.includes('n')&&!g.s.link&&!g.s.final&&!g.s.water&&zones[g.at]===0
export function goal(g){
 const {s,at}=g
 let make=(id,title,note='',stage=0)=>({id,title,note,stage,region:regions[s.final?5:zones[id]]})
 if(s.final)return make('end',g.won?'日心已亮':'沿天階走到日心')
 if(s.sun)return make('o','升起初日')
 if(intro(g)){
  if(!s.roll&&at==='a')return make('o','走到初始鉸橋','用搖桿或方向鍵，沿金線走向橋心。',1)
  if(!s.roll)return make('o',s.claw?'重新回到側面':'試著翻轉鉸橋','站在橋上，輕點「翻轉」。',2)
  if(s.roll===2&&!s.claw)return make('o','找回側廊','這一面沒有接上。轉回去看看。',3)
  if(!s.claw&&at==='o')return make('w','沿著原來的牆走','現在，側廊就在腳下。',3)
  if(!s.claw&&at==='w')return make('c','找出發光的牽引栓','按住「觀察」，看看亮起的石道。',3)
  if(!s.claw)return make('c','試試牽引栓','掛鉤時，留意銅鏈的另一端。',4)
  if(s.roll===1)return make('b','把倒庭接回長橋',at==='c'?'打開地圖，看看銅鏈接到了哪裡。':'牽引栓已連上橋軸。',5)
  return make('n','穿過倒庭，前往月舟','倒庭歸位了。遠處就是青銅星室。',6)
 }
 if(vessels.includes(at)&&s.water===2&&(s.v8!==4||s.v5!==4))return make('y','支線 · 把八刻水平分','離開三壺即可回到主線。')
 if(!s.claw)return make('b','尋找倒庭入口')
 if(!s.water)return make('p','尋找水源，讓高塔恢復水壓')
 if(s.water===1)return make('j','把水送進空心軸')
 if(!s.tank)return make('r','在西渠留下水壓')
 if(!s.gate)return make('x','打開花園下方的底閘')
 if(!s.link&&!flow(s).power&&zones[at]<=2)return make('e','恢復北渠水車的動力')
 if(!s.hook&&!s.shutter)return make('key','尋找雙穹室的曲柄')
 if(!s.shutter)return make('bolt','打開屋頂的百葉窗')
 if(!s.link)return make('hub','穿過東窗，接回舊迴廊')
 if(!ready(s))return make('a','讓長橋與天穹合軸', '已合軸 '+demands(s).filter(x=>x[1]).length+' / 6')
 return make('a','回到白石長橋，扣上日銷')
}
export function observation(s){
 const m=milestone(s)
 if(m===1&&!s.gear)return '輪軸已分離。留意月舟和水斗各自的位置。'
 if(m===1&&s.water)return '滿斗的重量會影響行進方向。'
 if(m===1&&s.reverse)return '逆齒已接上，月舟和水斗會反向轉動。'
 return clues[m][1]
}
export function hints(g){
 let {s,at}=g,ob=goal(g),step
 if(s.final)return {id:'end',lines:['最後的光在長橋上方。','橋升起後，側廊已經成為天階。','前往日心。','沿著天階走到盡頭。']}
 const jars=vessels.includes(at)&&s.water===2&&(s.v8!==4||s.v5!==4)
 if(jars)step=measure(s)?.[0]
 else if(intro(g)){
  if(!s.roll)step=['o',1]
  else if(!s.claw&&s.roll===2)step=['o',0]
  else if(!s.claw)step=['c',0]
  else if(s.roll===1)step=['o',1]
 }
 step??=nextStep(s,at).list?.[0]||search(s,at).list?.[0]
 if(!step)return {id:at,lines:Array(4).fill('這個位置沒有可用的操作，試著復原。')}
 const [id,index]=step,a=options(s,id)[index]
 const look=jars?'留意三座浮鐘的刻度。':ob.stage===1?'金色嵌線通往橋心。':ob.stage===2?'看看橋後那道直立的石廊。':ob.stage===5?'同一座橋還有另一面。':observation(s)
 let relation=tools[id]||'比較上下兩側的齒軌。'
 if(id==='o'&&s.claw&&!s.link)relation='掛鉤後，橋轉向倒面時會牽動倒庭。'
 if(id==='n'&&s.gear)relation=s.reverse?'逆齒讓月舟和水斗反向轉動。':'輪軸還接著，月舟和水斗會一起走。'
 return {id,index,lines:[look,relation,(at===id?'觀察腳下的':'前往')+names[id]+'。',(at===id?'在這裡':names[id]+' · ')+'選擇「'+a.label+'」。']}
}
const connections=[
 ['c','o','牽引栓控制橋軸','c'],['o','b','橋軸牽動倒庭','c'],['n','u','月舟與水斗輪','n'],['l','n','離合臺控制輪軸','l'],['j','t','中軸供應塔身水壓','j'],['d','u','逆齒改變輪向','d'],['g','m','分水盤調度渡槽','g'],['m','r','西渠供水給蓄池','r'],['m','e','北渠帶動水車','e'],['m','k','上下槽一同移動','k'],['r','x','蓄池供壓給底閘','x'],['e','room','水車驅動雙穹室','room'],['key','room','曲柄牽動軌座','key'],['bolt','room','配重牽動百葉窗','bolt'],['hub','arc','迴流臺架起星弧','hub'],['hub','t','傳動鏈連往螺旋塔','hub'],['y','tower8','壺水托起浮鐘','y'],['cup5','tower5','壺水托起浮鐘','cup5'],['cup3','tower3','壺水托起浮鐘','cup3']
]
export function relationships(g){
 const s=g.s,f=flow(s),active=[s.claw,s.claw,s.gear,s.gear,s.water===2,s.reverse,1,f.south,f.power,1,s.gate||s.tank,f.power,s.hook,s.shutter,s.link,s.link,1,1,1]
 const rel=connections.flatMap(([a,b,t,key],i)=>g.visited.includes(key)?[[a,b,t,!!active[i]]]:[])
 if(s.link){
  rel.push(['l','o',s.gear?'雙輪咬合 · 倒弦':'雙輪分離 · 左弦',true])
  rel.push(['v','l','雙弦橋',!!s.duet])
 }
 return rel
}
function obstacle(g,a,b){
 const {s,p}=g,edge=[a,b].sort().join('/')
 if(edge==='b/o'&&!s.claw)return '牽引尚未接合'
 if(edge==='door/i'&&!flow(s).power)return '水車缺少動力'
 if(['i/k','k/x'].includes(edge)&&!s.tank)return '下槽缺少水壓'
 if(edge==='room/out'&&!s.shutter)return '東窗尚未開啟'
 if(edge==='cup5/y'&&s.water!==2)return '中軸沒有水壓'
 if(edge==='arc/v'&&!s.link)return '迴廊尚未架起'
 let u=p[a],v=p[b]
 if(mod(u.r-v.r))return '兩面的重力方向不同'
 if(Math.abs((v.y-u.y)*Math.cos(u.r*Math.PI/2)-(v.x-u.x)*Math.sin(u.r*Math.PI/2))>.1)return '兩端高度不同'
 return '機關的接點尚未對齊'
}
export function plan(g,id){
 const {edges,p,at,pos,s}=g,reach=area(edges,at)
 let to=id,gap,reason=''
 if(!reach.has(id)){
  const possible=bridges(s,p,true),open=[]
  for(let [a,b] of possible){
   if(reach.has(a)===reach.has(b))continue
   if(!reach.has(a))[a,b]=[b,a]
   const rest=path(possible,b,id)
   if(!rest||rest.some(x=>reach.has(x)))continue
   open.push({a,b,score:rest.length*10000+dist(p[b],p[id])+dist(pos,p[a])*.25})
  }
  const best=open.sort((a,b)=>a.score-b.score)[0]
  if(best){to=best.a;gap=[to,best.b];reason=obstacle(g,...gap)}
  else{to=at;reason='目前沒有可抵達的接點'}
 }
 const route=path(edges,at,to)
 let meters=0,last=pos
 for(let i=0;i<route.length;i++){
  let q=p[route[i]]
  if(!i&&route.length>1&&dist(pos,q)+dist(pos,p[route[1]])<dist(q,p[route[1]])+.11)continue
  meters+=dist(last,q);last=q
 }
 return {id,to,route,gap,reason,ok:reach.has(id),meters,seconds:Math.ceil(meters/5.1)}
}
export function localModel(g,mode=0,region=zones[g.at]){
 const {s,at,p,edges}=g,reach=area(edges,at),all=bridges(s,p,true),rel=relationships(g)
 const known=new Set([...g.visited,...reach])
 for(const [a,b] of rel){known.add(a);known.add(b)}
 const shown=new Set()
 if(mode===0){
  shown.add(at)
  for(let i of reach)if(path(edges,at,i).length<=3)shown.add(i)
  for(let [a,b] of all)if(a===at||b===at)shown.add(a===at?b:a)
  if(intro(g)&&goal(g).stage<=2){shown.clear();shown.add('a');shown.add('o')}
  if(intro(g)&&g.s.claw){shown.add('o');shown.add('b')}
 }else if(mode===1){
  for(let i of ids)if(zones[i]===region)shown.add(i)
  for(let [a,b] of edges)if(zones[a]===region||zones[b]===region){shown.add(a);shown.add(b)}
 }else if(mode===2)for(let i of ids)shown.add(i)
 else {shown.add(at);for(let [a,b] of rel){shown.add(a);shown.add(b)}}
 if(!s.final&&mode!==2)shown.delete('end')
 const both=([a,b])=>shown.has(a)&&shown.has(b)
 return {shown,known,reach,links:edges.filter(both),gaps:all.filter(e=>both(e)&&!has(edges,...e)&&(known.has(e[0])||known.has(e[1]))),rel:rel.filter(both)}
}
export function deltaOf(s,next){
 const d={}
 for(let k of Object.keys(initial))if(next[k]!==s[k]){
  let n=next[k]-s[k]
  if(['orbit','house','wheel'].includes(k)&&Math.abs(n)===3)n=-Math.sign(n)
  d[k]=n
 }
 return d
}
// 動畫與預演共用的連續軌跡。
export function interpolate(s,a,f,u){
 let p={...s}
 for(let k in a.delta)p[k]+=a.delta[k]*f
 const ease=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
 if(a.kind==='final'){p.roll=2*ease((u-.28)/.5);p.final=ease((u-.1)/.57)}
 if(a.kind==='vault'){p.orbit=s.orbit+(s.orbit===3?2:-2)*f;p.vaultY=19*Math.sin(Math.PI*f)**2}
 if(a.kind==='balance')p.wheel=s.wheel+a.delta.wheel*ease((f-.16)/.84)
 return p
}
export function forecast(s,id,index){
 const a=options(s,id)[index]
 if(!a?.next)return {blocked:a?.blocked||'這裡沒有機關。'}
 const old=poses(s),p=poses(a.next),edges=bridges(a.next,p),prev=bridges(s,old),delta=deltaOf(s,a.next)
 const moving=ids.filter(i=>['x','y','z','a','r'].some(k=>p[i][k]!==old[i][k]))
 const removed=prev.filter(e=>!has(edges,...e)),added=edges.filter(e=>!has(prev,...e))
 const affected=[...new Set([id,...moving,...removed.flatMap(e=>e.slice(0,2)),...added.flatMap(e=>e.slice(0,2))])]
 const track=Array.from({length:17},(_,i)=>poses(interpolate(s,{...a,delta},i/16,i/16)))
 const dy=p[id].y-old[id].y
 let note=added.length?'接通 '+added.map(([a,b])=>names[a===id?b:b===id?a:b]).join('、'):removed.length?'斷開 '+removed.map(([a,b])=>names[a===id?b:a]).join('、'):moving.filter(i=>i!==id).map(i=>names[i]).join('、')
 const effects={c:a.next.claw?'倒庭的齒軌接上橋軸':'倒庭齒軌分離',l:a.next.gear?'月舟與水斗一起轉':'月舟與水斗分離',p:a.next.water?'水斗增重':'水斗變輕',j:'螺旋塔獲得水壓',r:'蓄水池留住水壓',d:'水斗連動方向改變',key:'改變房屋進給方向',a:'日銷狀態改變'}
 if(a.kind==='duet')note='雙弦橋接通下弦門與離合臺'
 else if(!note)note=effects[id]||a.label
 if(dy)note+=(dy>0?' · 升':' · 降')+Math.abs(Math.round(dy))+' 米'
 return {...a,id,old,p,edges,delta,affected,added,removed,track,note}
}
