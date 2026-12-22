import {isEchoNotch} from './echo-notch-rules.js'
import {isEchoWell,echoWellText} from './echo-well-rules.js'
// 所有通路判斷來自同一份插槽定義。catalog 只用來找斷點，絕不交給碰撞或自動行走。
import {gardenWater,initial,names,zones,regions,options,poses,bridges,path,area,mod,milestone,clues,ready,flow,demands,nextStep,search,vessels,measure} from './instrument.js'
import {manual,lesson,outcome,wheelClue,purpose,pinReading} from './guide.js'
import {shifts} from './alignment.js'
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
export const tools=manual
export const intro=g=>g.prefs?.guide!==false&&g.prefs?.mode!==2&&!g.visited?.includes('n')&&!g.s.link&&!g.s.final&&!g.s.water&&(zones[g.at]===0||!!g.boarding)
// Location clues describe the mechanism without prescribing a button.
function dockCue(s,at){
 if(s.link)return
 if(at==='n'){
  if(!s.water&&s.gear)return '離合臺在西側倒面'
  if(s.water<2)return s.orbit===3&&!s.flip&&!s.wheel?'西岸可直達東側正面':'水斗輪接東側正面'
  if(!s.lift)return '螺旋塔在北側正面'
 }
 if(at==='u')return s.water===2?'月舟在水斗輪底部':s.water?'滿斗可從底部繞行':'轉動水斗輪換岸'
 if(at==='t'&&s.water===2&&s.lift<2)return '花園在螺旋塔頂層'
}
// The old chapter objective remains yours when you leave this district.
// Inside, describe this foothold; do not point at an unvisited socket or
// guess a route from a mechanism flag. A recallable empty arm is not a bridge.
const wedgeScenes={
 trussSill:['看石柱和索腳','兩根石柱托著同一座貨架。'],
 trussLoad:['比較貨架兩端','貨重壓在兩個支點上；看兩邊哪一端先下沉。'],
 trussJaw:['比較叉口與梁底','沿梁邊看黃銅叉：叉口兩側和叉頂留的是不同的空隙。'],
 trussLower:['沿棧邊找支點','看板端底下的實榫；後方的木路未必和這塊板同高。'],
 trussWall:['看壁面上的索腳','這裡以石壁當地面。沿腳下那一面找索腳，不必拿天際當水平。'],
 trussAnchor:['比較楔口的兩側','楔口夾得緊，不表示中間還留著能穿過的空間。'],
 trussUpper:['看上楔的落腳面','索上的受力和腳下的支撐是兩件事。'],
 trussCurl:['看鉸座靠哪一面','同一個鉸座在兩面之間轉動。'],
 trussPocket:['看吊舌和實槽','沿索看吊舌的高度，和眼前真正接上的踏面相比。'],
 trussSight:['看盤邊的接縫','高盤轉過石肋時，遠處木板的高度不會跟著變。'],
 trussSaddle:['看岩肋外的實光','光路折過實鏡，不會跟著你的目線轉。'],
 trussNorth:['看兩支落腳','比較兩支實棧何處接住。接住一頭，不等於另一頭也有支撐。']
}
function wedgeClue(g){
 const {at,s,edges}=g,base=wedgeScenes[at];if(!base)return null
 if(g.anim||g.pending)return ['機件還在移動','等它停住，再比較相鄰踏面的高度。']
 const open=other=>has(edges,at,other)
 if(at==='trussSill'){
  if(open('trussNorth')&&open('trussSaddle'))return ['兩邊實棧都接住','落腳的兩處高低不同。先看兩支各由什麼托住。']
  if(open('trussNorth'))return ['北肩踏面接住','這一支上升；較低那片未接。']
  if(open('trussSaddle'))return ['石肋側踏面接住','這一支維持同層；北肩還未接。']
  return ['看兩個承口','直軸與橫軸各守自己的方向，舊過庭棧可以照走。']
 }
 if(at==='trussSight'){
  if(open('trussJaw'))return ['金邊踏板連到盤邊','沿盤緣看，金邊踏板和臺面接在一起。']
  if(open('trussLower'))return ['看盤旁的落腳面','近側板端接住盤緣，遠處跨過的木路不等於另一個出口。']
  if(s.trussView===2)return ['護欄外的木路較低','前後都有橫欄。木板看似對齊，其實在圓臺下方。']
 }
 if(at==='trussPocket'){
  if(open('trussJaw'))return ['吊舌扣住低嘴側','吊舌扣住這一側的槽，另一個吊槽沒有接上。']
  if(open('trussLower'))return ['吊舌扣住底榫側','吊舌扣住這一側的槽，另一個吊槽沒有接上。']
 }
 if(at==='trussCurl'){
  if(open('trussWall'))return ['踏板貼著石壁','腳下和壁面同向；隔層的地面不是第二個出口。']
  if(open('trussLoad'))return ['踏板靠上貨架側','只有靠貨架這側的板端接住，壁面的口不在腳下。']
  if(open('trussSill'))return ['踏板靠上地門側','只有地門這側的板端接住，壁面的口不在腳下。']
 }
 return base
}
export function goal(g){
 const {s,at}=g
 let make=(id,title,note='',stage=0)=>({id,title,note,stage,region:regions[s.final?5:zones[id]]})
 const local=wedgeClue(g);if(local)return {...make(at,...local),wedge:true}
 if(isEchoWell(at)){
  if(isEchoNotch(at)){
   const face=s.echoFace?'echoWall':'echoToe'
   const dock=s.echoShunt===1?'echoFootSocket':s.echoShunt===2?'echoSideSocket':face
   return make((s.echoShunt===1&&!s.echoFace||s.echoShunt===2&&s.echoFace)?dock:face,
    s.echoShunt?'看哪一面真正接上':'觀察同一雙孔與兩道管',echoWellText[at])
  }
  if(at==='echoExit'&&s.echoLatch&&!g.visited?.includes('echoPivot')&&!s.echoFace)return make('echoPivot','沿新接頭看同一對孔','也可以直接返回伏鐘門，不必先解新井。')
  if(s.echoLatch)return make(g.visited?.includes('echoExit')?'echoSill':'echoExit',g.visited?.includes('echoExit')?'可以從原伏鐘門回青銅星室':'走過已接上的聲箍棧',echoWellText[at])
  if(!s.echoPitch)return make('echoFork','看看兩道回響',echoWellText[at])
  if(at==='echoGauge')return make('echoGauge','量鐘會比對上層的反響',echoWellText[at])
  if(s.echoPitch===1&&!s.echoDeck)return make('echoLift','帶低聲試鳴芯臺',echoWellText[at])
  return make('echoGauge','親到上層量鐘臺',echoWellText[at])
 }
 if(s.final)return make('end',g.won?'日心已亮':'沿天階走到日心')
 if(s.study&&s.sun)return make('o','讓配重扣住日銷','水中左右相反，逆齒會再反一次。')
 if(s.sun)return make('o','到初始鉸橋按「轉動初日」')
 if(intro(g)){
  const task=lesson(g)
  return {...make(task.id,task.title,task.note,task.stage),index:task.index}
 }
 if(g.rehearsal&&s.duet&&!g.memories?.includes('duet')&&s.claw){
  if(at==='o'&&s.roll!==2)return make('o','翻到倒面，回到下弦門')
  if(at==='v'||at==='l')return make((g.crossing??at)==='l'?'v':'l','走完雙弦橋，聽兩岸合鳴','沿青色雙線走到對岸的圓臺。')
  if(area(g.edges,at).has('v'))return make('v','走到下弦門，尋找青色雙線')
 }
 if(g.rehearsal&&s.link&&!s.duet&&!s.sun&&s.claw){
  if(at==='o'&&s.roll)return make('o','試著撥弦，開啟雙弦橋',s.gear?'輪軸咬合，要在倒面撥弦。':'輪軸分離，要在左牆撥弦。')
  if(at==='o')return make('o','按「翻轉」回到左牆')
  if(area(g.edges,at).has('o'))return make('o','回初始鉸橋，試著撥弦','輪軸的狀態會決定哪一面能撥弦。')
 }
 if(vessels.includes(at)&&s.water===2&&(s.v8!==4||s.v5!==4))return make('y','支線 · 把八刻水平分','離開三壺即可回到主線。')
 if(!s.claw&&!s.link)return make('c','找到牽引栓，按「掛鉤」')
 if(s.study&&at==='o'&&s.claw&&!s.link&&s.roll===1)return make('o','讓配重落在菱形壓板')
 if(s.study&&at==='o'&&s.claw&&!s.link&&s.roll===2&&!s.channel)
  return make('o','找能壓住倒庭的凹槽','配重離開壓板後才能改道。')
 if(s.study&&at==='i'&&!s.gate){
  const {inlet,raised}=gardenWater(s)
  if(s.mirror)return make('i',raised?'浮回水面查看實橋':'讓橋影托住缺口','實橋的缺口在哪一端？')
  if(raised)return make('k','走過浮起的橋','沿金線走到槽底。')
  if(inlet)return make('i','找水下完整的橋影','記住斷橋缺口下方的刻紋。')
 }
 if(s.study&&at==='room'&&(s.small||s.shutter&&!s.latch))
  return make('room',s.latch?'回到東窗前':s.small?'比對東窗和金線':'找出東窗的卡榫','橋和窗要在同一層，模型裡才碰得到窗榫。')
 if(!s.water)return make('p','到取水口取水',zones[at]===1?wheelClue(s,at):'')
 if(s.study&&s.water===1&&at==='u'&&s.wheel===3)return make('u','讓水落進下方的空心軸')
 if(s.water===1)return make('j','把水送進空心軸',wheelClue(s,at))
 if(!s.tank&&s.valve&&['g','m','r','f','s','e'].includes(at))
  return make('g','在分水盤把水引向西渠',s.slide?'水和渡槽都在北側。':'渡槽已接到蓄水池，水還流向北渠。')
 if(!s.tank)return make('r','把水引到西渠，存進蓄水池')
 if(!s.gate)return make('x','打開花園下方的底閘',observation(s))
 if(!s.link&&!flow(s).power&&zones[at]<=2)return make('e','讓北渠通水，帶動水車')
 if(!s.hook&&!s.shutter)return make('key','找到壁上曲柄，接好繩索')
 if(!s.shutter)return make('bolt','放下配重，打開東窗')
 if(s.study&&at==='hub'&&!s.link)return make('hub','三銷全落，接通迴廊',pinReading(s))
 if(!s.link)return make('hub','穿過東窗，架起迴廊')
 if(!ready(s))return make('a','把六個機關調到正確位置', '已完成 '+demands(s).filter(x=>x[1]).length+' / 6。'+observation(s))
 return make('a','回到白石長橋，扣上日銷')
}
export function observation(s){
 const m=milestone(s)
 if(m===1||m===7){
  const drive=s.gear?(s.reverse?'輪軸咬合，逆齒讓兩輪反向轉動。':'輪軸咬合，月舟和水斗同轉。'):'輪軸已分離，月舟不帶動水斗。'+(s.reverse?'逆齒仍在。':'')
  return drive+(s.water===1?'滿斗太重，過不了最高點。':'')
 }
 if(m===3)return (flow(s).north?'北渠通水。':'北渠沒有水。')+'槽底在'+(s.slide?'北側':'南側')+(s.siphon?'下層。':'上層。')
 return clues[m][1]
}
export function hints(g){
 let {s,at}=g,ob=goal(g),step
 if(ob.wedge)return {id:at,lines:[ob.note,'把腳下這一面當作水平，比較兩端的高度。','先沿現有踏面看到板端；遠處重疊的輪廓不一定相接。','可以在原地換個角度比較，不用先改機關。']}
 if(isEchoWell(at))return {id:ob.id,lines:[echoWellText[at],ob.title,'此支線可沿真路回伏鐘門。','從機關正中央操作。']}
 if(s.final)return {id:'end',lines:['最後的光在長橋上方。','橋升起後，側廊已經成為天階。','前往日心。','沿著天階走到盡頭。']}
 // The rehearsal ends at the far dock, even if the main puzzle now
 // recommends operating a different mechanism. This is a walking hint.
 if(g.rehearsal&&s.duet&&!s.sun&&!g.memories?.includes('duet')&&['v','l'].includes(ob.id)){
  return {id:ob.id,lines:['聽聽橋兩端的鐘聲。','雙弦橋把下弦門和離合臺直接連起來。','找青色雙線，不必繞過星弧和迴流臺。','走到'+names[ob.id]+'的圓臺上。']}
 }
 const jars=vessels.includes(at)&&s.water===2&&(s.v8!==4||s.v5!==4)
 if(jars)step=measure(s)?.[0]
 else if(g.rehearsal&&s.link&&!s.duet&&s.claw&&!s.sun&&area(g.edges,at).has('o')){
  const face=s.gear?2:1
  step=['o',s.roll===face?2:s.roll<face?1:0]
 }else if(intro(g)){
  if(!s.roll)step=['o',1]
  else if(!s.claw&&s.roll===2)step=['o',0]
  else if(!s.claw)step=['c',0]
  else if(s.roll===1)step=['o',s.study&&!s.channel?2:1]
  else if(s.study&&s.roll===2&&!s.channel)step=['o',0]
 }
 step??=nextStep(s,at).list?.[0]||search(s,at).list?.[0]
 if(!step)return {id:at,lines:Array(4).fill('這個位置沒有可用的操作，試著復原。')}
 const [id,index]=step,a=options(s,id)[index]
 if(s.study){
  if(id==='hub'&&!s.link)return {id,index,lines:[
   '三枚插銷都落下，迴廊才會接通。目前是 '+pinReading(s)+'。',
   '左右索都會翻動中銷，中索只翻動中銷。翻兩次就會回到原位。',
   '先看兩側還有哪些銷升著，再算中銷會翻幾次。',
   '迴流臺 · 選擇「'+a.label+'」。'
  ]}
  const cue=({
   o:s.sun?['水裡的日銷和實物左右相反。','看投影選另一側。逆齒會把落點再反轉一次。']:s.claw&&!s.link?['兩條槽各通向一塊壓板。','讓配重落在刻有倒庭菱紋的壓板。只有左牆能換軌。']:null,
   i:['哪一端的橋只在水裡看得見？','現世的缺口朝槽底。倒影中的支架托起同一端的實橋。'],
   room:s.small||s.shutter&&!s.latch?['對照模型東窗與外面金線的方向。','東牆、軌底、朝外時，縮小才能抽出窗榫。']:null,
   r:s.tank===1?['水已儲存，另一根繩子連著渡槽。','池旁的回水管可以同時推動閘門和渡槽。']:null,
   u:s.water===1&&s.wheel===3?['空心軸在正下方。','斗底的拉環可以隔空放水。']:null
  })[id]
  if(cue)return {id,index,lines:[...cue,'觀察'+names[id]+'的刻線。',names[id]+' · 選擇「'+a.label+'」。']}
 }
 const look=g.rehearsal&&s.link&&!s.duet&&id==='o'?(s.gear?'輪軸咬合時，在倒面撥弦。':'輪軸分離時，在左牆撥弦。'):ob.stage?ob.note:jars?'留意三座浮鐘的刻度。':observation(s)
 // Never borrow the manual's button instructions for a relationship hint.
 const relation={
  o:'橋面和腳下的重力一起變。掛鉤後，倒面才會牽動倒庭。',
  c:'銅鏈的另一端連著橋軸。',n:s.water===2?'月舟的方位和正反面決定出口。':wheelClue(s,'n'),
  l:'西岸的銅鏈決定水斗會不會跟著月舟走。',
  u:s.water===1?'從底部也能到另一側。':'水斗兩側是取水口和空心軸，底部才接月舟。',
  p:'泉水就在岸邊，水斗能把它帶走。',j:'空心軸把水壓傳到螺旋塔。',
  t:'塔的每一層都接向不同的出口。',d:'齒輪方向也影響降塔時的捲輪。',
  g:'水流和渡槽要在同一側才會通水。',m:'渡槽與下方的槽底共用軌道。',
  r:'蓄水池能在河道改變後保留水壓。',k:'槽底和渡槽一起平移，底閘在南側下層。',
  x:'底閘靠蓄水池的水壓開啟。',h:'橋的兩面分別通往水車和倒影廳。',
  room:'繩索接上時，內外朝向會影響軌道的移動方向。',
  key:'兩種繞法的移動方向相反。',bolt:'配重和東窗由同一條繩索牽動。',
  turn:'橋的另一面接向迴流臺。',hub:'塔身的落差能帶動水斗，齒向決定方向。',
  a:'六項條件都滿足時，日銷才能固定橋軸。'
 }[id]||(jars?'水會流到來源空或對方滿。':'比較上下兩側的齒軌。')
 return {id,index,lines:[look,relation,(at===id?'觀察腳下的':'前往')+names[id]+'。',(at===id?'在這裡':names[id]+' · ')+'選擇「'+a.label+'」。']}
}
// One walkable leg, ending at the compass action. The puzzle search is
// memoized per immutable game state, never run in the per-frame draw loop.
const legs=new WeakMap()
export function directions(g){
 const {s,at,edges}=g,ob=goal(g)
 const cached=legs.get(g)
 if(cached?.s===s&&cached.edges===edges&&cached.at===at&&cached.title===ob.title&&cached.note===ob.note&&cached.stage===ob.stage&&cached.id===ob.id)return cached.leg
 const hint=hints(g)
 // Keep the tutorial's intermediate landings (including boarding), even
 // when the next puzzle operation would be several platforms farther on.
 const station=ob.stage?ob.id:hint.id
 const route=path(edges,at,station)||[at]
 const next=route[1],target=route.at(-1)
 const line=route.map(i=>names[i]).join(' → ')
 const local={
  g:s.tank?'比較水流與渡槽的方向':'對照水流與西渠',
  k:s.gate?'把槽底帶回北側':s.siphon?'找南側下層的水門':s.slide?'讓槽底降到水門高度':'先找能取水的河道',
  h:s.garden?'找回上層的水車':'找通往橋下的路',
  room:s.hook?'留意繩索的移動方向':'找牆上的另一個出口',
  echoFork:'看各管口的深淺振紋',echoLift:s.echoDeck?'鳴芯臺與圍廊同高':'看低管能不能托住這層',echoGauge:'看量鐘膜上有幾道痕',
  x:'用儲存的水壓開閘',hub:s.link?(s.lift===2&&!s.gear?'比較降塔的兩種結果':'觀察螺旋塔的高度'):s.study?'三銷全落接橋　'+pinReading(s):'找接回長橋的路'
 }
 const cue=ob.wedge?ob.title:next?'可走到 · '+names[next]:dockCue(s,at)||local[at]||'觀察 · '+names[at]
 const leg={route,next,target,line,cue,hint}
 legs.set(g,{s,at,edges,title:ob.title,note:ob.note,id:ob.id,stage:ob.stage,leg})
 return leg
}
const connections=[
 ['c','o','牽引栓控制橋軸','c'],['o','b','橋軸牽動倒庭','c'],['n','u','月舟與水斗輪','n'],['l','n','離合臺控制輪軸','l'],['j','t','空心軸供應塔身水壓','j'],['d','u','逆齒改變輪向','d'],['g','m','分水盤調度渡槽','g'],['m','r','西渠供水給蓄池','r'],['m','e','北渠帶動水車','e'],['m','k','上下槽一同移動','k'],['r','x','蓄池供壓給底閘','x'],['e','room','水車驅動雙穹室','room'],['key','room','曲柄牽動軌座','key'],['bolt','room','配重牽動百葉窗','bolt'],['hub','arc','迴流臺架起星弧','hub'],['hub','t','傳動鏈連往螺旋塔','hub'],...vessels.map((id,i)=>{const bell=['tower8','tower5','tower3'][i];return [id,bell,names[id]+'托起'+names[bell],id]})
]
export function relationships(g){
 const s=g.s,f=flow(s),active=[s.claw,s.claw,s.gear,s.gear,s.water===2,s.reverse,1,f.south,f.power,1,s.gate||s.tank,f.power,s.hook,s.shutter,s.link,s.link,1,1,1]
 const rel=connections.flatMap(([a,b,t,key],i)=>g.visited.includes(key)?[[a,b,t,!!active[i]]]:[])
 if(s.link){
  rel.push(['l','o',s.gear?'雙輪咬合 · 倒弦':'雙輪分離 · 左弦',true])
  rel.push(['v','l','雙弦橋',!!s.duet])
 }
 if(g.visited.includes('echoSill'))rel.push(['j','echoSill','原空心軸供井內餘壓',s.water===2])
 if(g.visited.includes('echoFork'))rel.push(['echoFork','echoLift','一深低紋供鳴芯臺',s.echoPitch===1])
 if(g.visited.includes('echoGauge'))rel.push(['echoGauge','echoRest','量鐘回響退開聲箍',!!s.echoLatch])
 return rel
}
// The skylight has two independent sockets. Derive the visible reason
// from the live state, never from a remembered hint or the last action.
export function skylightReason(s,a,b){
 const edge=[a,b].sort().join('/')
 if(edge==='door/i'){
  if(s.mirror)return '人在倒影側，天窗接的是實橋'
  if(!flow(s).power)return '水車沒轉，天窗前的路還沒接上'
 }
 if(edge==='door/room'){
  if(s.small)return '人在模型內，天窗接的是原屋'
  if(s.house&&s.rail)return '房屋已轉向並移軌，沒對準天窗'
  if(s.house)return '房屋轉到'+['','西牆','地底','東牆'][s.house]+'，沒對準天窗'
  if(s.rail)return '房屋在第'+(s.rail+1)+'軌，沒對準天窗'
  if(s.inside)return '內室已翻面，入口朝外'
 }
 return ''
}
// The graph changes station at mid-span, before a real landing. Don't
// throw the next mechanism's controls over the bridge at that instant.
export function atLanding(g){
 const q=g.p[g.at],p=g.pos
 return (p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2<=g.ground[g.at].rr+.0001
}
// A narrow phone has no permanent overview button in its top row.
export const narrowHUD=(w,h)=>w<625&&!(h<510&&w>=540)
export function compactHUD(g){
 return !intro(g)&&!g.rehearsal&&!g.partner&&!g.s.final&&!g.ending&&!g.anim&&
  !g.sight&&!g.survey&&!g.observe&&!g.preview&&!g.pending&&!g.offer
}
export function focusCue(g,leg,near){
 const {s,at}=g
 const walk=(label,target=leg?.target)=>({kind:'walk',label,target})
 const use=label=>({kind:'use',label})
 const block=label=>({kind:'blocked',label})
 if(near&&at==='hub'&&s.study&&!s.link)return use('三銷全落接橋　'+pinReading(s))
 if(!leg)return {kind:'journal',label:'任務、圖鑑與提示'}
 if(!near){
  const p=g.p[at],dest=leg.next&&g.p[leg.next]
  // Are we still walking onto this landing, or leaving it?
  const heading=dest&&(g.pos.x-p.x)*(dest.x-p.x)+(g.pos.y-p.y)*(dest.y-p.y)+(g.pos.z-p.z)*(dest.z-p.z)>0
  const landing=heading?leg.next:at
  return walk('走到'+names[landing],landing)
 }
 if(at==='door'){
  const gap=skylightReason(s,'door','room')||skylightReason(s,'i','door')
  if(gap)return block(gap)
  return leg.next==='i'?walk('走回倒影廳','i'):walk('穿過天窗，進入雙穹室','room')
 }
 if(at==='i'){
  if(s.study&&!s.gate&&s.mirror)return use(gardenWater(s).raised?'倒影側 · 浮回水面查看實橋':'倒影側 · 對照缺口的刻紋')
  const reason=skylightReason(s,'i','door')
  // Don't displace the earlier reflection puzzle with a distant objective.
  if(reason&&(s.mirror||s.gate||!s.study||g.pos.x<g.p.i.x-1.2))return block(reason)
  if(!reason&&leg.next!=='k'&&leg.next!=='h'){
   const gap=skylightReason(s,'door','room')
   return gap?block(gap):walk('穿過天窗，進入雙穹室','room')
  }
  if(!leg.next)return use('比較實橋和水中的橋影')
 }
 if(at==='room'&&s.small)return block(skylightReason(s,'door','room'))
 if(at==='g'){
  if(!s.slide&&s.valve)return use('水流向北渠，渡槽已接到蓄水池')
  if(flow(s).south)return use(s.tank?'西渠通水，蓄水池已蓄壓':'西渠通水，蓄水池可以蓄水')
  return use(flow(s).north?'水流和渡槽都通往北渠':'水流向西渠，渡槽在北')
 }
 if(leg.next)return walk(leg.cue)
 // At a device with no situational cue, say what it moves instead of
 // repeating the Observe button. The long bridge's entry is story, not use.
 if(leg.cue==='觀察 · '+names[at]){
  const what=at==='a'?(options(s,at).length?'長橋中央的日銷能鎖住主軸':''):purpose[at]?.replace(/。$/,'')
  if(what)return use(what)
 }
 return use(leg.cue)
}
function obstacle(g,a,b){
 const {s,p}=g,edge=[a,b].sort().join('/')
 if(edge==='echoExit/echoRest')return '量鐘臺尚未退開聲箍'
 if(s.study&&edge==='b/o'&&s.claw&&!s.channel)return '倒庭壓板沒有配重'
 if(s.study&&edge==='i/k'&&!s.brace)return '水下支架未托起橋面'
 if(s.study&&edge==='out/room'&&!s.latch)return '東窗的模型卡榫還沒鬆開'
 if(edge==='b/o'&&!s.claw)return '牽引尚未接合'
 const gap=skylightReason(s,a,b)
 if(gap)return gap
 if(['i/k','k/x'].includes(edge)&&!s.tank)return '下槽缺少水壓'
 if(edge==='room/out'&&!s.shutter)return '東窗尚未開啟'
 if(edge==='cup5/y'&&s.water!==2)return '空心軸沒有水壓'
 if(edge==='arc/v'&&!s.link)return '迴廊尚未架起'
 let u=p[a],v=p[b]
 if(mod(u.r-v.r))return '兩面的重力方向不同'
 if(Math.abs((v.y-u.y)*Math.cos(u.r*Math.PI/2)-(v.x-u.x)*Math.sin(u.r*Math.PI/2))>.1)return '兩端高度不同'
 return '機關的接點尚未對齊'
}
// Length on the collision support (two landings + ramp), not the air
// chord between platform centres nor the sawtooth motion of a rendered foot.
function spanLength(l,from,to,side=0){
 const low=Math.min(from,to),high=Math.max(from,to),flat=high-low
 if(flat<1e-7)return Math.abs(side)
 if(l.kind!=='stair')return Math.hypot(flat,side)
 const ramp=Math.max(0,Math.min(high,l.distance-l.stop)-Math.max(low,l.start))
 const cross=side/flat,rise=l.rise/l.length
 return (flat-ramp)*Math.hypot(1,cross)+ramp*Math.hypot(1,cross,rise)
}
// The engine registers the next station halfway over a span. Only claim a
// landing when the feet actually enter its supporting footprint.
export function occupiedLane(g,next=null,includePier=false){
 const f=g.ground?.[g.at],pos=g.pos
 if(!f||!pos||!includePier&&atLanding(g))return null
 let present=null,score=Infinity
 for(const l of f.lanes){
  const u=(pos.x-l.a.x)*l.co+(pos.y-l.a.y)*l.si,w=pos.z-l.a.z
  const t=u*l.dx+w*l.dz,side=Math.abs(w*l.dx-u*l.dz)
  if(t<-.001||t>l.distance+.001||side>l.width/2-.45)continue
  const rise=l.kind==='stair'?l.rise*Math.max(0,Math.min(1,(t-l.start)/l.length)):0
  const h=(pos.y-l.a.y)*l.co-(pos.x-l.a.x)*l.si
  if(Math.abs(h-rise)>.12)continue
  const direct=l.a.id===next||l.b.id===next,weight=(direct?0:10)+side+Math.abs(h-rise)
  if(weight<score){score=weight;present={l,t:Math.min(l.distance,Math.max(0,t)),side,direct}}
 }
 return present
}
function surveyLength(g,route){
 if(!route.length||!g.ground?.[g.at])return null
 const f=g.ground[g.at],pos=g.pos,next=route[1],present=occupiedLane(g,next,true)
 let sum=dist(pos,f.p),i=1
 if(present){
  const {l,t,side,direct}=present,end=direct?next:g.at
  sum=spanLength(l,t,l.b.id===end?l.distance:0,side);if(direct)i=2
 }
 for(;i<route.length;i++){
  const a=route[i-1],b=route[i],l=g.ground[a]?.lanes.find(edge=>edge.a.id===b||edge.b.id===b)
  sum+=l?spanLength(l,0,l.distance):dist(g.p[a],g.p[b])
 }
 return sum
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
 let meters=surveyLength(g,route)
 // Pure graph simulators do not instantiate collision decks.
 if(meters==null){
  meters=0;let last=pos
  for(let i=0;i<route.length;i++){
   let q=p[route[i]]
   if(!i&&route.length>1&&dist(pos,q)+dist(pos,p[route[1]])<dist(q,p[route[1]])+.11)continue
   meters+=dist(last,q);last=q
  }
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
 for(let k of Object.keys(s))if(next[k]!==s[k]){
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
 if(a.kind==='balance-pair'){
  // Two independent pawls resolve in sequence, with a visible flat pause
  // between them; the second keeps the actual clockwise/inverse bearing.
  p.lift=s.lift-ease(f/.38)-ease((f-.48)/.52)
  p.wheel=s.wheel+a.dir*(ease((f-.12)/.29)+ease((f-.57)/.40))
 }
 return p
}
export function forecast(s,id,index,access){
 const a=options(s,id,access)[index]
 if(!a?.next)return {blocked:a?.blocked||'這裡沒有機關。'}
 const old=poses(s),p=poses(a.next),edges=bridges(a.next,p),prev=bridges(s,old),delta=deltaOf(s,a.next)
 const moving=ids.filter(i=>['x','y','z','a','r'].some(k=>p[i][k]!==old[i][k]))
 const removed=prev.filter(e=>!has(edges,...e)),added=edges.filter(e=>!has(prev,...e))
 const effect=outcome(s,id,a)
 const affected=[...new Set([id,...moving,...effect.links.flat(),...removed.flatMap(e=>e.slice(0,2)),...added.flatMap(e=>e.slice(0,2))])]
 const track=Array.from({length:17},(_,i)=>poses(interpolate(s,{...a,delta},i/16,i/16)))
 const changes=shifts(s,a.next)
 const lost=changes.filter(item=>item.lost).map(item=>item.label)
 const note=lost.length?'合軸 · '+lost.join('、')+'。'+effect.note:effect.note
 return {...a,...effect,note,changes,id,old,p,edges,delta,affected,added,removed,track,moving}
}
