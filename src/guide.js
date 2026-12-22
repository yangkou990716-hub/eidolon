import {inPool,reading,pools} from './garden.js'
import {currentCourt,arrows} from './xuanshi.js'
// Read only the current puzzle state. Photos never determine progress or routes.
import {reflectedSlot,flow,names,bridges,ready,vessels,capacities,options} from './instrument.js'
const compass=['南','東','北','西'],bucket=['底部','取水口','最高點','空心軸']
const side=['正面','左牆','倒面'],house=['屋頂','西牆','地底','東牆']
const ropes=['已鬆開','直繞','交叉繞索']
const water=['空斗','已裝水','空心軸已充水']
const tower=['底層','中層','頂層']
const jars=s=>'八刻壺 '+s.v8+' ／ 五刻壺 '+s.v5+' ／ 三刻壺 '+s.v3
const moon=s=>compass[s.orbit]+'側、'+(s.flip?'正面':'倒面')
// These two bearings stay in the same frame even when the player's floor flips.
export function wheels(s){
 return {boat:moon(s).replace('側、',''),bucket:bucket[s.wheel],coupling:coupling(s)}
}
// One vocabulary for the clutch, its buttons ("分離輪軸" / "咬合輪軸") and
// every readout: meter, wheel panel, forecasts and the star chart (#24).
export const coupling=s=>s.gear?(s.reverse?'輪軸咬合 · 逆齒反向':'輪軸咬合 · 同向'):(s.reverse?'輪軸分離 · 逆齒':'輪軸分離')
const garden=s=>{
 const f=flow(s)
 return ['水流向'+(s.valve?'北渠':'西渠'),'渡槽在'+(s.slide?'北':'南'),f.south||f.north?'通水':'斷流']
}
// Meter lines for the bronze chamber and the garden. They use the same
// names as the buttons that change each part.
export function readings(s){
 const f=flow(s)
 return {
  moon:'月舟 '+wheels(s).boat+'   ·   '+coupling(s)+'\n水斗在'+bucket[s.wheel]+'   ·   '+water[s.water]+'   ·   螺旋塔'+tower[s.lift],
  bridge:'初始鉸橋'+side[s.roll]+'   ·   '+(s.claw?'已掛鉤':'未掛鉤')+(s.sun?'   ·   日銷已扣上':''),
  house:room(s)+'\n'+(s.hook===2?'交叉繞索 · 向外進給':s.hook?'直繞 · 向內進給':'曲柄已鬆開')+'   ·   '+(s.shutter?'東窗開啟':'東窗關閉'),
  garden:inPool(s)?reading(s)+'\n對準 '+reading(s,true):garden(s).join('   ·   ')+'\n'+['蓄水池空','蓄水池已封存水壓','底閘已開'][s.tank]+'   ·   水車'+(f.power?'運轉':'停止')+'   ·   槽底'+(s.siphon?'下層':'上層')
 }
}
export function wheelClue(s,at){
 if(at==='p'&&s.water===1)return '水已裝好。回到水斗輪，把水轉到另一岸。'
 if(s.water===1)return '滿斗過重，過不了最高點。空心軸在另一側。'
 if(at==='l')return s.gear?'離合臺能分開兩輪，讓水斗留在原位。':'兩輪已分開。回月舟換岸，水斗會留在'+bucket[s.wheel]+'。'
 if(at==='n'&&s.gear&&s.orbit===3&&!s.flip)return '已接上離合臺。那裡的機關能讓兩輪分開。'
 if(at==='n'&&!s.gear&&s.orbit===3&&!s.flip&&!s.wheel)return '輪軸分開了。西岸多了一條直通東側正面的航線。'
 if(at==='u'||at==='p'||at==='j'){
  if(s.wheel===1)return '水斗已靠上取水口，岸邊有路。'
  return '水斗在'+bucket[s.wheel]+'。取水口和空心軸分別在兩側。'
 }
 if(s.orbit===1&&s.flip&&!s.wheel)return '東側正面的月舟已接上底部的水斗。'
 if(at==='n'&&s.gear&&!s.reverse&&!s.water)return '兩輪同轉，間距不變。西側倒面的離合臺能讓兩輪分開。'
 if(s.gear)return (s.reverse?'逆齒讓兩輪反向轉。':'兩輪同轉，間距不變。')+'兩端要在東側正面和底部相接。'
 return '輪軸已分離。月舟換岸時，水斗會留在'+bucket[s.wheel]+'。'
}
const pins=[['pinLeft','左'],['pinMiddle','中'],['pinRight','右']]
export const pinReading=s=>pins.map(([key,name])=>name+(s[key]?'↓':'↑')).join('　')
const pump=s=>flow(s).power?'水車運轉':'水車停止'
const room=s=>house[s.house]+'、'+(s.inside?'朝外':'朝內')+'、軌道第 '+(s.rail+1)+' 格'
const open=(s,a,b)=>bridges(s).some(([i,j])=>i===a&&j===b||i===b&&j===a)
const jug=['站上要倒水的壺，選要倒進哪一壺。','每次倒到來源空或對方滿。倒成 4、4、0 就能走上鐘橋。',jars]
// How to use it, consequence, live readout. The list is also the discovery order.
export const book={
 a:['沿橋上的金線走到大圓環下。','回程時，六項條件都完成才能扣上日銷，啟動最後一座橋。',s=>s.final?'天階已開':s.sun?'日銷已扣上':!s.link?'去程':ready(s)?'可扣上日銷':'還有機關沒對齊'],
 o:['站上圓環下的平台，按「翻轉」或「轉回」。','每次轉 90°。左牆能通往側廊，掛鉤後再翻到倒面，才會接上倒庭。',s=>s.final?'已升起':s.sun?'日銷已扣上':side[s.roll]+' · '+(s.claw?'已掛鉤':'未掛鉤')],
 w:['把初始鉸橋翻到左牆，沿金線走。','跟著青色菱形去牽引栓，金色雙環指向初始鉸橋。',s=>s.final?'已變成天階':s.roll===1?'接通鉸橋':'未接通鉸橋'],
 c:['在側廊盡頭按「掛鉤」。要解除就按「脫鉤」。','掛鉤會把橋軸連到倒庭。回初始鉸橋再翻一次，倒庭才會移過來。',s=>s.final?'天階已接通':s.claw?'已掛鉤':'未掛鉤'],
 b:['從初始鉸橋的倒面走過來。','接上後就能從這裡走到下弦門。',s=>open(s,'o','b')?'接通初始鉸橋':'未接通初始鉸橋'],
 v:['沿倒庭的金線走到門口。','月舟停在南側倒面時可以上船。',s=>s.duet?'雙弦橋已開':open(s,'v','n')?'月舟已靠岸':'月舟不在岸邊'],
 n:['「順行換岸」和「逆行換岸」去相鄰岸。「翻舟換面」只換正反面。','兩輪連動時，換岸會帶動水斗。到西側倒面的離合臺能分開兩輪。分開後，水斗在底部時可從西側倒面或東側正面「越軸換岸」。',moon],
 l:['按「分離輪軸」或「咬合輪軸」。','分開後可單獨轉水斗輪。接上後移動月舟，水斗也會移動。',s=>coupling(s)],
 u:['分離輪軸後，站上水斗按「順轉」或「逆轉」。','每次轉一格，能把水從取水口送到空心軸。滿斗不能越過最高點。',s=>bucket[s.wheel]+' · '+water[s.water]],
 p:['讓水斗停在取水口，走到岸上按「裝水」。','水會留在水斗裡。再按「放水」能清空水斗。',s=>water[s.water]],
 j:['帶滿水的水斗來，走到岸上按「灌入空心軸」。','供水後，螺旋塔就能升降。',s=>water[s.water]],
 t:['站在塔上按「上升」或「下降」。','每次移動一層。底層接月舟，中層接逆齒廊，頂層接花園。',s=>tower[s.lift]+' · '+(s.water===2?'有水壓':'缺水壓')],
 d:['按「逆齒」讓兩輪反向轉，按「順齒」恢復。','改變兩輪連動和降塔捲輪的方向，也影響棲星庭入口。',s=>s.reverse?'反向':'同向'],
 g:['「水流轉向北渠」或「水流轉向西渠」只改水流。「對景接橋」移動渡槽，對準岸邊的環後放開。','西渠通往蓄水池，北渠通往水車。也可直接用「渡槽往北移」或「渡槽往南移」移槽。',s=>(s.valve?'北渠':'西渠')+(flow(s).south||flow(s).north?'通水':'沒對準')],
 m:['按「渡槽往南移」或「渡槽往北移」移動渡槽。','渡槽和下方的槽底一起移動，接通不同的路。',s=>s.slide?'在北側':'在南側'],
 r:['西渠通水時，按「封存水壓」。','蓄水後可以切換水路，底閘還能用這份水壓。',s=>['尚未蓄水','已儲存水壓','水壓已釋放'][s.tank]],
 e:['把水引到北渠，讓渡槽接上北渠，再打開底閘。','水車運轉時，倒影廳能通往天窗，房屋也能旋轉。',pump],
 h:['站上花園鉸橋，按「翻橋」。','正面接水車，倒面接下層的倒影廳。',s=>s.garden?'連到倒影廳':'連到水車'],
 k:['在槽底按「虹吸下沉」吸水降到下層，按「回灌升起」回到上層。','南北移動時，上方渡槽也會跟著移動。下沉後能對準底閘。',s=>(s.slide?'北側':'南側')+' · '+(s.siphon?'下層':'上層')],
 x:['先在蓄水池存水，再到這裡按「釋放水壓」。','底閘打開後，只要北渠通水，水車就會轉。',s=>s.gate?'已開啟':'未開啟'],
 room:['用「轉動房屋」換出口方向，用「翻轉內室」換腳下的面。','接好繩索後，轉動房屋也會移動它。翻轉內室能反過來移動。',room],
 key:['選「直繞」或「交叉繞索」接上曲柄。','兩種繞法的移動方向相反。鬆開後，房屋只旋轉。',s=>ropes[s.hook]],
 bolt:['走到配重旁，按「放下配重」。','打開東窗。用交叉繞索時，房屋還會一起移到東窗。',s=>s.shutter?'東窗已開':'東窗關閉'],
 turn:['站上橋面，按「折回」。','在東壁和迴流臺之間切換出口。',s=>s.return?'連到迴流臺':'連到東壁'],
 hub:['有拉索時，讓三枚插銷同時落下。左右索各帶動同側銷和中銷，中索只動中銷。','迴廊接通離合臺、星弧和下弦門。降塔時也能帶著水斗轉一格。',s=>s.link?'迴廊已開 · 塔在'+tower[s.lift]:s.study?pinReading(s):'按「架起迴廊」接回舊路'],
 y:jug,cup5:jug,cup3:jug
}
export const manual=Object.fromEntries(Object.entries(book).map(([k,[use]])=>[k,use]))
Object.assign(manual,{
 lotus:'俯翻或仰翻，對照白菱與青針。',shade:'沿刻痕撥影輪，回頭看實岸。',bank:'提閘或闔閘，留意水面下的變化。'
})
export const lessons=['走到初始鉸橋中央','預演「翻轉」，再翻到左牆','沿左牆走到側廊','走到牽引栓，按「掛鉤」','原路回到初始鉸橋','再按「翻轉」接上倒庭','走過倒庭和下弦門，登上月舟']
export function lesson(g){
 const {s,at}=g
 const approachingCorner=at==='w'&&g.pos&&g.p?.w&&(s.claw?g.pos.y-g.p.w.y:g.pos.z-g.p.w.z)>2.6
 const task=(stage,id,title,note,index)=>({stage,id,title,note,index})
 if(!s.roll){
  if(at==='a'||at==='o'&&g.pos&&g.p&&Math.hypot(g.pos.x-g.p.o.x,g.pos.z-g.p.o.z)>Math.sqrt(g.ground?.o?.rr??2.6**2))
   return task(s.claw?5:1,'o','走到初始鉸橋中央','沿著金線走到大圓環下。')
  return task(s.claw?5:2,'o',s.claw?'按「翻轉」回到左牆':'按「翻轉」讓左牆變地板',g.prefs.preview===false?'輕點「翻轉」，左牆就能走。':'長按「翻轉」先看結果。關掉預演，再輕點操作。',1)
 }
 if(!s.claw){
  if(s.roll===2)return task(3,'o','按「轉回」回到左牆','還沒掛鉤，倒庭不會移過來。',0)
  if(approachingCorner)return task(3,'w','走到側廊的圓臺再轉彎','先沿金線走到圓臺，再找青色菱形。')
  if(at==='o')return task(3,'w','沿左牆走到側廊','剛才的牆變成地板了。沿亮起的路走。')
  if(at==='w')return task(4,'c','走到側廊盡頭的牽引栓','在圓臺轉向青色菱形。金色雙環指回橋的路。')
  return task(4,'c','按「掛鉤」連上倒庭','這裡只接上銅鏈，回橋翻轉才會開路。',0)
 }
 if(s.roll===1){
  if(at==='o'&&g.pos&&g.p?.o&&(g.pos.z-g.p.o.z)**2+(g.pos.y-g.p.o.y)**2>(g.ground?.o?.rr??2.6**2)+.0001)
   return task(5,'o','沿金線回初始鉸橋','走到大圓環下，觀察兩條導軌。')
  if(approachingCorner)return task(5,'w','回到側廊的圓臺再轉彎','維持方向就能過彎，也可以轉向金色雙環。')
  if(at==='c'||at==='w')return task(5,'o',at==='c'?'穿過側廊，回初始鉸橋':'沿金線回初始鉸橋',s.study?'銅鏈掛好了。回橋觀察兩條導軌和壓板。':'已掛鉤。回到橋上再翻一次，倒庭才會移過來。')
  if(s.study)return task(6,'o','讓配重落在菱形壓板','配重沿凹槽滑落，菱形壓板連到倒庭。')
  return task(6,'o','再按「翻轉」接上倒庭','倒庭會移到橋邊，左牆的路會斷開。',1)
 }
 if(s.study&&!s.channel)return task(6,'o','觀察配重的落點','圓板沒有接橋。回到左牆才能調整導軌。')
 return task(7,'n',at==='o'?'走過新接上的倒庭':at==='b'?'穿過下弦門':'走上月舟','沿金線走，穿過倒庭和下弦門。')
}
// Explain actual state deltas, including remote mechanisms that don't move yet.
export function outcome(s,id,a){
 const n=a.next
 if(!n)return {short:'條件未滿',note:a.blocked,links:[]}
 const result=(short,note,links=[])=>({short,note,links})
 if(inPool(s)||inPool(n)){
  if(!inPool(n))return result('','水路回到泉眼。')
  if(n.bloom)return result('',n.under?'水紋合攏。翻回實岸。':'水紋合攏。走回泉眼。')
  return result('',pools[n.pool]+' · '+reading(n))
 }
 const board=currentCourt(s)
 if(id==='o'&&currentCourt(n))return result('接上倒庭','腳印通到橋下。走到倒庭，看看石槽。')
 if(board?.id===id){
  if(id==='fork'&&n.stop)return result('側橋落下','一顆石頭落座了。走過側橋，去轉另一道閘。')
  if(id==='wing'&&s.stop<5)return result('側閘轉開','兩道青銅齒縮回去了。白石落座就鎖住。')
  if(id==='reed'&&n.stop)return result('箭橋翻下','白石穿過箭口。順金箭頭過橋，橋只往前。')
  if(!currentCourt(n))return result('金線接到下弦門','門邊有兩道燈油印。沿金線走到月舟。')
  if(n.court!==s.court)return result('壓板落下','金線接到'+currentCourt(n).title+'。')
  const moved=n.stone!==s.stone||n.copper!==s.copper
  return result('重力 '+arrows[n.tilt],(moved?'配重滑到槽底。':'配重停在原處。')+'出口朝'+arrows[board.target[0]]+'。')
 }
 if(s.study){
  if(id==='hub'&&!s.link){
   const moved=pins.filter(([key])=>s[key]!==n[key])
   const short='翻動'+moved.map(([,name])=>name).join('、')+'銷'
   const change=moved.map(([key,name])=>name+'銷'+(n[key]?'落下':'升起')).join('，')
   return result(short,change+'。'+(n.link?'三銷扣合，迴廊接通了。':'迴廊未接通，再拉同一條索可復原。'))
  }
  if(id==='c'&&n.claw)return result('接上銅鏈','倒庭已連到菱形壓板。回橋觀察配重會掉在哪裡。',[['c','o'],['o','b']])
  if(id==='o'&&s.sun&&a.label==='試放配重'){
   const marks=['圓','菱'],slot=marks[reflectedSlot(s,s.channel)]
   return result('沿'+marks[s.channel]+'槽落下',n.final?'配重扣住日銷，天階升起了。':
    '配重落在水中'+slot+'紋，日銷在'+marks[s.brace]+'紋。配重已回到原位。')
  }
  if(s.sun&&a.label==='切換導軌')return result(n.channel?'轉向菱槽':'轉向圓槽',
   '配重已移到'+(n.channel?'菱槽':'圓槽')+'，水中日銷仍在'+(s.brace?'菱紋':'圓紋')+'。')
  if(a.label==='切換導軌')return result(n.channel?'轉向菱槽':'轉向圓槽','導軌已對準'+(n.channel?'菱形':'圓形')+'凹槽。翻橋時配重會順著它滑下。')
  if(id==='o'&&n.roll===2&&n.claw&&!n.channel&&!n.final)return result('落在圓板','配重落在圓板，倒庭仍有缺口。回到左牆可以換軌。')
  if(id==='bolt')return result('拉開百葉','東窗露出金線。比較模型和外景的方向。')
  if(id==='u'&&n.water!==s.water)return result('就地供塔','水從斗底直落空心軸，螺旋塔有動力了。',[['u','j'],['j','t']])
  if(id==='r'&&s.tank===1)return result('水、槽向北','水流帶著渡槽轉往北渠。可直接從水車走向花園鉸橋。',[['r','g'],['g','m']])
  if(id==='i'){
   if(n.brace!==s.brace)return n.brace?result('托起東橋','水下有人也抬起了手。通往槽底的橋升起了。',[['i','k']]):result('托起西橋','支架滑到天窗下，通往槽底的橋落回水裡。')
   return n.mirror?result('進入倒影','倒影裡的支架，會托起水面上的實橋。'):result('回到實橋',n.brace?'橋已接上槽底。':'槽底前仍有缺口。')
  }
  if(n.small!==s.small)return n.small?result('縮小看窗榫','你在模型裡。窗榫只在這裡搆得到。'):result('返回原屋','模型的方向和窗榫都留在原位。')
  if(s.latch!==n.latch)return result('鬆開東窗','沿金線回到圓座，再按「回到房間」。')
  if(a.label==='對齊斜橋')return result('固定斜橋','三枚星環重疊，斜橋扣牢了。離開眺望點也能走。')
  if(id==='turn'&&n.link!==s.link)return result('同時接橋','殘影折橋，你壓住另一端。迴廊一起接通了。',[['turn','hub'],['hub','l']])
 }
 if(a.kind==='final')return result('升起天階','橋已升起。沿著階梯走到日心。')
 if(a.kind==='duet')return result('開啟捷徑','雙弦橋已接通。從下弦門走到離合臺，收集「雙弦合鳴」。')
 if(s.sun!==n.sun)return n.sun?result('鎖定主軸',s.study?'回初始鉸橋，比較水中日銷和齒向。':'已扣上日銷。回初始鉸橋就能轉動初日。',[['a','o']]):result('解除鎖定','日銷已鬆開，鉸橋又可以翻面了。',[['a','o']])
 if(a.kind==='pour'){
  const k=capacities.findIndex(c=>n['v'+c]>s['v'+c]),dst=vessels[k],key='v'+capacities[k]
  const amount=n[key]-s[key]
  return result('倒出'+amount+'刻',n.v8===4&&n.v5===4?'水已平分。三座浮鐘接成橋了。':names[dst]+'多了 '+amount+' 刻水，浮鐘高度改變了。')
 }
 switch(id){
 case 'o':return !n.roll?result('回到正面','橋已接回白石長橋。'):n.roll===1?result('左牆能走',s.roll===0?'剛才的牆能走了。沿亮起的路往側廊走。':'橋接上左牆，現在能走到側廊。'):n.claw?result('接上倒庭','倒庭已移到橋邊。沿金線走向下弦門。'):result('倒面沒路','倒庭還沒接上。轉回左牆，先去掛鉤。')
 case 'c':return result(n.claw?'接上銅鏈':'解開銅鏈',n.claw?'已掛鉤，路還沒通。回橋翻到倒面，倒庭才會移過來。':'已脫鉤。翻橋時，倒庭不會跟著移動。',[['c','o'],['o','b']])
 case 'n':{
  const before=wheels(s),after=wheels(n)
  const moved=s.wheel!==n.wheel
  const why=s.flip!==n.flip&&s.orbit===n.orbit?'只換舟面':after.coupling
  return result(after.boat+' · '+(moved?'斗轉動':'斗不動'),why+'。月舟 '+before.boat+' → '+after.boat+'，水斗'+
   (moved?' '+before.bucket+' → '+after.bucket:'停在'+after.bucket)+'。',moved?[['n','u']]:[])
 }
 case 'l':return s.gear!==n.gear?result(wheels(n).coupling,n.gear?
  '輪軸已咬合。月舟換岸，水斗跟著'+(n.reverse?'反向':'同向')+'轉。':
  '輪軸已分離。月舟再換岸，水斗會留在'+bucket[n.wheel]+'。',n.gear?[['l','n'],['n','u']]:[['l','n']]):result('月舟靠岸','月舟回到西側倒面，現在能從離合臺上船。')
 case 'u':return result('到'+bucket[n.wheel],'水斗從'+bucket[s.wheel]+'轉到'+bucket[n.wheel]+'，月舟留在'+moon(n)+'。')
 case 'p':return result(n.water?'裝滿水斗':'清空水斗',n.water?'水斗已滿。把水送去空心軸，避開最高點。':'水斗空了，現在可以轉過最高點。',[['p','u']])
 case 'j':return result('供水給塔','塔有水壓了，現在可以升降。',[['j','t']])
 case 't':return result('到'+tower[n.lift],'塔到了'+tower[n.lift]+'，'+(n.lift===2?'接上分水盤。':n.lift?'接上逆齒廊。':open(n,'n','t')?'接上月舟。':'等月舟靠岸。'))
 case 'd':return result(n.reverse?'逆齒已啟動':'已換回順齒',(n.gear?'輪軸咬合，':'輪軸仍分離，接回後')+'月舟和水斗會'+(n.reverse?'反向':'同向')+'轉動。',[['d','u']])
 case 'g':if(s.valve!==n.valve)return result('渡槽不動','水已轉向'+(n.valve?'北渠':'西渠')+'，渡槽不動。'+(flow(n).south?'蓄水池可以蓄水。':flow(n).north?pump(n)+'。':'渡槽還沒對準。'),[['g','m'],['m',n.valve?'e':'r']])
 // Moving the aqueduct from the control panel or either floor is one command.
 case 'm':case 'k':
  if(s.siphon!==n.siphon)return result(n.siphon?'槽底到下層':'槽底到上層',n.siphon?'上方渡槽不動。槽底已下沉，現在能移往南邊的底閘。':n.slide?'槽底已升起，接回倒影廳。':'槽底已升起，向北移就能接回倒影廳。')
  return result('水流方向不變','渡槽和槽底一起往'+(n.slide?'北':'南')+'移，水流方向不變。'+(flow(n).south?'西渠通水。':flow(n).north?'北渠通水。':'水路中斷。'),[['m','k']])
 case 'r':return result('儲存水壓','水壓已存好。現在可以改水路，去下層開底閘。',[['r','x']])
 case 'x':return result('打開底閘','底閘已開。'+(flow(n).power?'水車開始轉動。':'北渠通水後，水車就會轉。'),[['x','e']])
 case 'h':return result(n.garden?'接倒影廳':'接水車','花園鉸橋已接上'+(n.garden?'下層的倒影廳。':'上層的水車。'))
 case 'room':return s.inside!==n.inside?result(n.inside?'面向外側':'面向內側','內室已翻到'+(n.inside?'外側':'內側')+'。'+(n.hook?'下次移動方向會相反。':''))
  :result('轉到'+house[n.house],'房屋轉到'+house[n.house]+'。'+(s.rail===n.rail?'軌道位置不變。':'移到軌道第 '+(n.rail+1)+' 格。'))
 case 'key':return result(ropes[n.hook],n.hook?'已用'+ropes[n.hook]+'。轉動房屋時會沿軌道移動。':'曲柄已鬆開，房屋只會旋轉。',[['key','room']])
 case 'bolt':return result('打開東窗',n.house!==s.house?'配重已落下，房屋移到打開的東窗。':'東窗打開了。把房屋移到東窗旁。',[['bolt','room']])
 case 'turn':return result(n.return?'接迴流臺':'接東壁','歸途鉸橋已接上'+(n.return?'迴流臺。':'東壁。'))
 case 'hub':return n.link!==s.link?result('接回舊路','迴廊已架好，從這裡能走到離合臺和星弧。'):result(n.wheel!==s.wheel?'水斗到'+bucket[n.wheel]:'水斗不動','塔已降到底層。'+(n.wheel!==s.wheel?'水斗轉到'+bucket[n.wheel]+'。':'水斗位置不變。'),[['hub','t']])
 }
 throw Error(names[id]+'無法執行「'+a.label+'」。')
}
export function lastAction(g){
 const old=g.stack.at(-1)
 if(!old)return
 const access=old.at==='turn'?'echo':'sight'
 const index=options(old.s,old.at,access).findIndex(a=>a.next&&Object.keys(a.next).every(k=>a.next[k]===g.s[k]))
 if(index!==-1)return {s:old.s,id:old.at,index,access}
}

export const stories={
    o:'橋身共有三個停點。',w:'石壁上刻著另一座庭院的輪廓。',c:'牽引栓通向橋下那條軌道。',b:'上方的石廊，如今懸在你的腳下。',
    y:'八刻水，兩口鐘。將水分成相等的兩份。',cup5:'滿則止，空亦止。三座浮鐘跟著水位升降。',v:'南端接長橋，西邊的空廊仍在等待。',n:'月舟能沿環公轉，也能繞自己的軸翻面。',l:'銅鏈繃緊時，水斗會追隨月舟。',u:'一邊是泉口，另一邊是空心軸。',t:'塔身每升一層，出口就轉過一個直角。',d:'逆齒也牽著花園西側的舊吊索。',
    g:'一座渡槽，兩條河床。',r:'合上蓄池，水離開後，壓力仍在。',i:'橋下的底閘比這裡更低。',k:'對岸那圈水痕，低了整整一層。',bolt:'配重的另一端，正繫在你腳下。',door:'北渠的水輪正推動整座房屋。',room:'一面朝內，一面朝外。牆上有兩個不同的開口。',key:'直索向內進給，交叉索向外進給。另一端牽著天井。',out:'那扇窗外，就是你走過的星儀。',
    hub:'遠處那道光，是長橋的背面。',arc:'原來，這一路都在同一座橋下。',end:'風停了。'
   }

// Field identifications are safe to read before a visit. No routes,
// button sequences or story text belong in these descriptions.
export const purpose={
 a:'旅人每晚在這座長橋上，等對岸的燈火。',o:'會翻面的橋。橋一轉，牆也能變成地板。',w:'貼著牆轉彎的石廊。',c:'把銅鏈掛上橋軸的栓扣。',b:'懸在長橋背面的庭院。',v:'倒庭盡頭的月舟渡口。',
 n:'載你換岸的平台。翻舟只改變腳下的正反面。',l:'控制月舟和水斗輪是否一起轉。',u:'用水斗把水從一岸運到另一岸。',p:'替水斗裝水的泉口。',j:'把水壓送進螺旋塔的空心管。',t:'靠水壓升降，連接不同樓層。',d:'改變兩輪傳動的方向。',
 g:'分別控制水流方向和渡槽位置。',s:'花園裡的水源。',f:'花園北側的水道，供水給水車。',m:'能移動的水橋，橋下還有一層槽底。',r:'把西渠的水壓存起來。',e:'靠北渠水流轉動的大輪。',h:'連接花園上下兩面的翻橋。',i:'花園下方映著水光的長廳。',k:'渡槽下的平台，虹吸能把水吸進來，讓平台下沉。',x:'花園下方的水門。打開後，北渠的水才能推動水車。',z:'西邊藏著星光的小庭院。',
 lotus:'上下翻面的荷臺。腳下青針和水中影輪左右相反。',
 bank:'葉片隨閘轉動。從這裡可以回看影岸。',shade:'倒垂的影輪。轉動時，實岸的橋也會換位。',
 pin:'藏在東窗內側、只有進入模型才搆得到的窗榫。',
 door:'花園與房屋交界的窗洞。',room:'內室和外殼能分別轉動的房屋。',key:'用繩索把房屋接到軌道上的手柄。',bolt:'靠重量拉開東窗的重物。',out:'東窗外側的牆面。',turn:'能把牆面轉成橋面的機關。',hub:'接回舊路、控制螺旋塔降落的平台。',arc:'沿星儀外緣彎曲的石路。',end:'晨光升起的地方。',
 y:'可裝八刻水的量壺。',cup5:'可裝五刻水的量壺。',cup3:'可裝三刻水的量壺。'
}
export const opening='每晚對岸的燈都閃兩下。昨夜卻沒亮。去看看守燈人是否平安。'
export const sunrise='天亮了。你接通了長橋，守燈人沿著他修好的那一半走來。你舉了兩次燈。他也舉了兩次。這回，你們終於看清了彼此的臉。'
const discoveries=[
 ['a','等不到的燈','我和守燈人約好，舉燈兩次，報個平安。'+opening,'去橋背面找找他的蹤跡。'],
 ['b','石粉裡的腳印','橋背面的白石粉上，留著一串沾了銅屑的腳印。腳尖朝著下弦門。','跟著腳印，去聽聽星室裡的聲音。'],
 ['n','兩聲回音','月舟載你換岸。船舷敲了兩下，空心軸也回了兩聲。','讓水重新流進空心軸，循著回音往上找。'],
 ['g','水裡的城','水裡映著另一座城，百葉遮住了他的窗。','讓水車轉起來，找一條進屋的路。'],
 ['door','另一頭的繩結','繩子從窗縫穿進來，末端剛打好一個結。有人在橋的另一頭，跟我一起修。','拉開東窗，看看另一頭。'],
 ['out','隔著一段晨霧','他架好的半座橋從霧裡伸出來，正對著我出發的長橋。','接回長橋，讓兩半橋合在一起。'],
 ['end','兩盞燈',sunrise,'']
]
// Old saves may only list action stations. Infer mandatory passages from
// their progress, without marking those stations visited or unlocking photos.
export function journey(g){
 const {s,at,visited=[],won}=g
 const reached=(...ids)=>ids.some(id=>visited.includes(id)||at===id&&!g.boarding)
 const last=won&&s.final?6:s.link||s.final||reached('out','turn','hub','arc')?5:
  s.hook||s.shutter||reached('door','room','key','bolt')?4:
  s.tank||reached('g','f','s','m','e','h','i','k','x','r')?3:
  s.water||s.lift||reached('n','l','u','j','p','t','d')?2:reached('b','v')?1:0
 return discoveries.slice(0,last+1).reverse().map(([id,title,text,reason])=>({id,title,text,reason}))
}
export const discovery=id=>discoveries.find(row=>row[0]===id)?.[2]
