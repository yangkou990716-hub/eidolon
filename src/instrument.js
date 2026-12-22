import {trussFields,trussNames,isTruss,trussPoses,trussEdges,trussOps} from './truss-zone-rules.js'
import {echoWellNames,echoWellFields,isEchoWell,putEchoWell,echoWellPorts,echoWellOptions} from './echo-well-rules.js'
// World distances are metres. A surface has its own up vector Rz(r * pi/2) Y.
// The horizontal bearing a is applied in this local frame, never to the sky.
export const regions=['懸石倒庭','青銅星室','懸河花園','雙穹之屋','無聲歸途','初日之階','鐘芯回聲井','楔岩索廊']
export const titles=['The Reverse Court','The Celestial Engine','The Hanging River','House of Two Skies','The Silent Connection','The First Light','The Resonance Well','The Wedge Galleries']
export const names={
 a:'白石長橋',o:'初始鉸橋',w:'側廊',c:'牽引栓',b:'倒庭',v:'下弦門',
 n:'月舟',l:'離合臺',u:'水斗輪',p:'取水口',j:'空心軸',y:'八刻壺',t:'螺旋塔',d:'逆齒廊',
 g:'分水盤',s:'泉眼',f:'北渠',m:'渡槽',r:'蓄水池',e:'水車',h:'花園鉸橋',i:'倒影廳',k:'槽底',x:'底閘',z:'棲星庭',
 door:'天窗',room:'雙穹室',key:'壁上曲柄',bolt:'天井配重',
 out:'東壁',turn:'歸途鉸橋',hub:'迴流臺',arc:'星弧',end:'日心',cup5:'五刻壺',cup3:'三刻壺',tower8:'大浮鐘',tower5:'中浮鐘',tower3:'小浮鐘',chime:'雙星鐘樓',...echoWellNames,...trussNames
}
export const zones=Object.keys(names).reduce((a,id,i)=>(a[id]=isTruss(id)?7:isEchoWell(id)?6:i<6?0:i<14?1:i<25?2:i<29?3:i<33?4:id==='end'?5:1,a),{})
export const initial={roll:0,claw:0,orbit:0,flip:0,gear:1,wheel:1,water:0,lift:0,reverse:0,
 valve:1,slide:0,tank:0,garden:0,gate:0,siphon:0,house:0,inside:0,rail:0,hook:0,shutter:0,return:0,link:0,duet:0,sun:0,final:0,v8:8,v5:0,v3:0}
// Legacy saves keep their original graph. These fields travel with every
// new snapshot, including the undo stack, region marks and portable JSON.
export const hubPins={pinLeft:0,pinMiddle:1,pinRight:0}
export const workshop={...hubPins,study:1,channel:0,mirror:0,brace:0,small:0,latch:0,lens:0}
export const journeyStart={...initial,...workshop,...echoWellFields,...trussFields}
export const plate=s=>s.roll===2?s.channel:-1
export const sunriseTrack=s=>s.reverse?s.brace:1-s.brace
export const mod=q=>(q%4+4)%4
const H=Math.PI/2, sin=Math.sin,cos=Math.cos
export function flow(s){
 const south=!s.slide&&!s.valve,north=s.slide&&s.valve
 return {south,north,power:!!(north&&s.gate),buffer:s.tank===1||s.gate}
}
// The water opens the reflection. The pier holds the physical deck even
// after the current changes, but cannot reach a lowered or displaced trough.
export function gardenWater(s,F=flow(s)){
 const aligned=!!(s.slide&&!s.siphon)
 const inlet=!!(s.study&&!s.gate&&s.tank===1&&F.north&&aligned)
 const raised=!!(aligned&&F.buffer&&(!s.study||s.brace===1))
 return {aligned,inlet,raised,crossing:raised&&!s.mirror}
}
export function demands(s){
 return [
 ['北渠帶動水車',flow(s).power],['雙穹室停在東窗',s.shutter&&s.house===3&&s.rail===2&&s.inside],
 ['迴流臺接回長橋',s.link&&s.return],['螺旋塔降到底層',!s.lift],
 ['月舟停在南側倒面，兩輪接上',s.gear&&!s.orbit&&!s.flip],['水斗停在最高點',s.wheel===2]
 ]
}
export const ready=s=>demands(s).every(a=>a[1])
export function poses(s){
 const p={},put=(id,x,y,z,r=0,a=0)=>p[id]={id,x,y,z,r,a}
 let dx=s.claw*Math.max(0,s.roll-1)*14
 put('a',0,0,15-3*s.link);put('o',0,s.final*22,0,s.roll);let f=s.final
 put('w',dx*(1-f),22*f,-14,1+f)
 put('c',0,(12+7*s.claw)*(1-f)+16*f,-14-12*f,1+f)
 put('b',dx-14,0,-14,2);put('v',0,0,-26,2)
 let q=s.orbit*H,k=s.wheel*H
 put('n',12*sin(q),s.vaultY||0,-50+12*cos(q),2-2*s.flip,s.orbit)
 put('l',-24,0,-50,2);put('u',24,10-10*cos(k),-50+10*sin(k))
 put('p',32,10,-40);put('j',36,10,-60);put('y',12,20,-50)
 put('t',0,s.lift*10,-74,0,s.lift);put('d',12,10,-74)
 put('g',0,20,-86,0,s.valve);put('s',12,20,-86);put('f',0,20,-98)
 put('m',-12,20,-86-12*s.slide);put('r',-21,20,-88);put('e',-24,20,-98)
 let h=s.garden*Math.PI
 put('h',-24-3*sin(h),17+3*cos(h),-110,2*s.garden)
 put('i',-24,14,-98,2);put('k',-12,14-6*s.siphon,-86-12*s.slide,2)
 put('x',0,8+6*s.gate,-86,2)
 put('z',-36,20,-86);put('door',-36,14,-98,2)
 let b=s.house*H
 put('room',-48-8*sin(b),6+8*cos(b),-98+12*s.rail,2+s.house+2*s.inside)
 put('key',-56,6,-110,1);let escape=s.shutter*Math.max(0,s.hook-1)
 put('bolt',-60+20*escape,-2+8*escape+5*sin(escape*Math.PI),-86+6*escape,2+escape)
 put('out',-40,6,-62,3);put('turn',-40,0,-62,3-s.return)
 put('hub',-40,0,-50,2);put('arc',-40+14*s.link,0,-26,2)
 put('end',0,16,-32,2)
 put('cup5',12,20,-38);put('cup3',12,20,-26)
 put('tower8',24,20+(s.v8-4)*1.72,-26,0,s.v8)
 put('tower5',36,20+(s.v5-4)*1.72,-26,0,s.v5)
 put('tower3',48,20+s.v3*1.72,-26,0,s.v3)
 put('chime',60,20,-26)
 putEchoWell(s,put);trussPoses(s,put)
 return p
}
// Explicit sockets avoid accidental bridges between nearby but unrelated storeys.
// The fourth value is the physical carriage type. A missing pair is solid air.
export function bridges(s,p=poses(s),catalog=false){
 let arr=[],F=flow(s)
 function port(i,j,on=true,kind='span'){
  if(catalog){
   if((!s.final&&(kind==='stair'&&!isEchoWell(i)||j==='end'))||(s.final&&!on))return
   if(!arr.some(e=>e[0]===i&&e[1]===j))arr.push([i,j,kind])
   return
  }
  if(!on)return
  let a=p[i],b=p[j],r=H*a.r
  if(mod(Math.round(a.r-b.r))||Math.abs((b.y-a.y)*cos(r)-(b.x-a.x)*sin(r))>.02&&kind!=='stair')throw Error('bad socket '+i+j)
  arr.push([i,j,kind])
 }
 port('a','o',!s.roll&&!s.final)
 port('o','w',s.roll===1&&!s.final);port('w','c',s.roll===1)
 port('o','b',s.roll===2&&s.claw&&!s.final&&(!s.study||plate(s)===1));port('b','v',s.roll===2&&s.claw)
 port('v','n',!s.orbit&&!s.flip);port('n','l',s.orbit===3&&!s.flip)
 port('n','u',s.orbit===1&&s.flip&&!s.wheel)
 port('u','p',s.wheel===1);port('u','j',s.wheel===3);port('u','y',s.wheel===2)
 port('n','t',s.orbit===2&&s.flip&&!s.lift)
 port('t','d',s.lift===1);port('t','g',s.lift===2)
 port('g','s',true,'aqua');port('g','f',true,'aqua');port('g','m',!s.slide,'aqua');port('m','r',!s.slide,'aqua')
 port('f','m',s.slide,'aqua');port('m','e',s.slide,'aqua');port('e','r')
 if(s.study){
  port('g','e',s.lens===1,'aqua');port('f','r',s.lens===2,'aqua')
 }
 port('e','h',!s.garden);port('h','i',s.garden&&!s.mirror)
 port('i','k',gardenWater(s,F).crossing);port('k','x',!s.slide&&!!(s.siphon||s.gate))
 port('r','z',s.gate&&s.valve&&!s.slide&&s.reverse)
 port('i','door',F.power&&!s.mirror);port('door','room',!s.small&&!s.house&&!s.rail&&!s.inside)
 port('room','key',!s.small&&s.house===1&&!s.rail&&s.inside)
 port('room','bolt',!s.small&&(s.shutter&&s.hook===2?s.house===3&&s.rail===2&&s.inside:s.house===2&&s.rail===1&&s.inside))
 port('room','out',!s.small&&(!s.study||s.latch)&&s.house===3&&s.inside&&s.rail===2&&s.shutter)
 port('out','turn',!s.return);port('turn','hub',s.return)
 port('hub','l',s.link);port('hub','arc',s.link);port('arc','v',s.link)
 // Unlocked only after the long return route already connects both docks.
 if(s.link)port('v','l',!!s.duet,'duet')
 port('arc','b',s.link&&s.roll===2&&s.claw&&s.wheel===2&&!s.final)
 port('o','w',s.final);port('w','c',s.final,'stair');port('c','end',s.final)
 port('y','cup5',s.water===2);port('cup5','cup3')
 const aligned=s.v8===4&&s.v5===4&&s.v3===0
 port('cup3','tower8',aligned);port('tower8','tower5',aligned)
 port('tower5','tower3',aligned);port('tower3','chime',aligned)
 echoWellPorts(s,port);trussEdges(s,port)
 return arr
}
export function area(edges,id){
 const seen=new Set([id])
 for(let i of seen)for(let [a,b] of edges){if(a===i)seen.add(b);if(b===i)seen.add(a)}
 return seen
}
export function path(edges,id,to){
 let prev={[id]:''},q=[id]
 for(let i of q){
  if(i===to){let out=[];while(i){out.unshift(i);i=prev[i]}return out}
  for(let [a,b] of edges){let j=a===i?b:b===i?a:null;if(j&&prev[j]==null){q.push(j);prev[j]=i}}
 }
}
// Every command is executed from a particular floor. The same transition function
// drives live input, the optional compass and the exhaustive tests.
export function options(s,id,access=''){
 let out=[],F=flow(s)
 const cmd=(label,change,kind,blocked='',dir=1)=>out.push({label,kind,blocked,dir,next:blocked?null:{...s,...change}})
 if(s.final)return out
 if(vessels.includes(id)&&s.water===2){
   let src=capacities[vessels.indexOf(id)]
   for(let dst of capacities)if(src!==dst){
    let n=Math.min(s['v'+src],dst-s['v'+dst])
    cmd('注入'+({8:'八',5:'五',3:'三'})[dst]+'刻壺',{['v'+src]:s['v'+src]-n,['v'+dst]:s['v'+dst]+n},'pour',n?'':s['v'+src]?'對面已滿。':'這一壺是空的。')
   }
 }
 switch(id){
 case 'a':
 if(s.link)cmd(s.sun?'鬆開日銷':'扣上日銷',{sun:1-s.sun},'screw',ready(s)?'':'六個機關還沒對齊。點合軸進度查看缺哪一項。')
 break
 case 'o':
 if(s.sun){
  cmd('鬆開日銷',{sun:0},'lift')
  cmd('轉動初日',{roll:2,final:1},'final',s.study&&s.channel!==sunriseTrack(s)?'配重會錯過日銷。比較倒影與齒向。':'')
  if(s.study)cmd('切換導軌',{channel:1-s.channel},'switch')
  break
 }
 cmd('轉回',{roll:s.roll-1},'hinge',!s.roll?'已在正面。按「翻轉」就能走上左牆。':'',-1)
 cmd('翻轉',{roll:s.roll+1},'hinge',s.roll===2?'已在倒面。按「轉回」回到左牆。':'')
 if(s.study&&s.claw&&s.roll===1&&!s.link)cmd('切換導軌',{channel:1-s.channel},'switch')
 if(s.link&&s.claw&&!s.duet&&s.roll){
  const aligned=s.gear?s.roll===2:s.roll===1
  cmd(s.roll===1?'撥左弦':'撥倒弦',{duet:1},'duet',aligned?'':s.gear?'輪軸咬合。請翻到倒面再撥弦。':'輪軸已分離。請轉回左牆再撥弦。')
 }
 break
 case 'c':cmd(s.claw?'脫鉤':'掛鉤',{claw:1-s.claw},'slide');break
 case 'n':
 cmd('順行換岸',{orbit:mod(s.orbit+1),wheel:mod(s.wheel+s.gear*(s.reverse?-1:1))},'orbit')
 cmd('翻舟換面',{flip:1-s.flip},'hinge')
 cmd('逆行換岸',{orbit:mod(s.orbit-1),wheel:mod(s.wheel-s.gear*(s.reverse?-1:1))},'orbit','',-1)
 // The freed yoke has two equal arms. Crossing the zenith rolls both seats.
 if(!s.gear&&(s.orbit===3&&!s.flip||s.orbit===1&&s.flip))
  cmd('越軸換岸',{flip:1-s.flip,orbit:4-s.orbit},'vault',s.wheel?'水斗還沒到底部，不能越軸。':'')
 break
 case 'l':cmd(s.gear?'分離輪軸':'咬合輪軸',{gear:1-s.gear},'wheel')
 if(s.link)cmd('引回月舟',{orbit:3,flip:0},'orbit',s.gear?'先按「分離輪軸」。':s.orbit!==2||!s.flip?'只能從北岸牽引朝上的月舟。':s.lift?'塔身尚未降回下層。':'')
 break
 case 'u':
 for(let d of [-1,1]){
  let wheel=mod(s.wheel+d)
  cmd(d<0?'逆轉':'順轉',{wheel},'wheel',s.gear?'先到離合臺按「分離輪軸」。':wheel===2&&s.water===1?'滿水的水斗過不了頂端。試著反向轉。':'',d)
 }
 if(s.study&&s.water===1&&s.wheel===3)cmd('拉開斗底',{water:2},'leaf')
 break
 case 'p':if(s.water!==2)cmd(s.water?'放水':'裝水',{water:1-s.water},'leaf');break
 case 'j':if(s.water!==2)cmd('灌入空心軸',{water:2},'leaf',s.water?'':'水斗仍是空的。');break
 case 't':
 for(let d of [-1,1])cmd(d<0?'下降':'上升',{lift:s.lift+d},'screw',s.water!==2?'先把水送到空心軸，按「灌入空心軸」。':s.lift+d<0||s.lift+d>2?'已經到塔的盡頭。試試另一個方向。':'',d)
 break
 case 'd':cmd(s.reverse?'順齒':'逆齒',{reverse:1-s.reverse},'wheel');break
 case 'g':cmd(s.valve?'水流轉向西渠':'水流轉向北渠',{valve:1-s.valve},'leaf')
 case 'm':case 'k':
 cmd(s.slide?'渡槽往南移':'渡槽往北移',{slide:1-s.slide},'slide',id!=='k'&&s.tank===1&&!s.valve&&!s.slide?'西渠還有水。先在分水盤把水引向北渠。':'')
 if(id==='k'&&s.tank===1)cmd(s.siphon?'回灌升起':'虹吸下沉',{siphon:1-s.siphon},'lift',
   s.siphon||s.slide&&s.valve?'':'虹吸管只在北渠通水時能吸入第一口水。')
 break
 case 'r':
 if(!s.tank)cmd('封存水壓',{tank:1},'leaf',!F.south?'西渠沒有水。':'')
 else if(s.study&&s.tank===1&&F.south)cmd('借壓拉槽',{valve:1,slide:1},'slide')
 break
 case 'i':
 if(s.study&&s.mirror){
  cmd('浮回水面',{mirror:0},'reflection')
  cmd('移動支架',{brace:1-s.brace},'switch')
 }else if(s.study&&!s.gate){
  const blocked=!s.tank?'先讓西渠通水，在蓄水池封存水壓。':!F.north?'讓水流和渡槽都轉往北渠。':'槽底還在下層，橋影沒有對齊。'
  cmd('穿過水面',{mirror:1},'reflection',gardenWater(s,F).inlet?'':blocked)
 }
 break
 case 'h':cmd('翻橋',{garden:1-s.garden},'hinge');break
 case 'x':if(!s.gate)cmd('釋放水壓',{gate:1,tank:2,siphon:0},'lift',s.tank!==1?'需要蓄水池的儲壓。':'');break
 case 'room':{
 let dir=(s.inside?-1:1)*(s.hook===2?-1:1),rail=s.rail+(s.hook?dir:0)
 cmd('轉動房屋',{house:mod(s.house+1),rail},'house',!F.power?'北渠已斷流。':rail>2||rail<0?'房屋已到軌道盡頭。翻轉內室就能反向移動。':'')
 cmd('翻轉內室',{inside:1-s.inside},'hinge')
 if(s.study){
  cmd(s.small?'回到房間':'進入模型',{small:1-s.small},'model')
  if(s.small&&!s.latch)cmd('抽出窗榫',{latch:1},'switch',
   !s.shutter?'百葉還壓著窗榫。':s.house!==3||s.rail!==2||!s.inside?'模型橋與東窗的金線還沒對齊。':'')
 }
 break}
 case 'key':
 cmd(s.hook?'鬆開曲柄':'直繞',{hook:s.hook?0:1},'screw')
 if(!s.shutter&&s.hook!==2)cmd('交叉繞索',{hook:2},'screw')
 break
 case 'bolt':if(!s.shutter)cmd('放下配重',s.hook===2?{shutter:1,house:3,rail:2}:{shutter:1},s.hook===2?'swing':'lift');break
 case 'turn':cmd('折回',{return:1-s.return},'hinge');break
 case 'hub':if(s.study&&!s.link){
  // A side rope also moves the centre pin. The last drop releases the deck.
  for(const [label,left,right] of [['拉左索',1,0],['拉中索',0,0],['拉右索',0,1]]){
   const pinLeft=s.pinLeft^left,pinMiddle=1-s.pinMiddle,pinRight=s.pinRight^right
   const link=pinLeft & pinMiddle & pinRight
   cmd(label,{pinLeft,pinMiddle,pinRight,link},link?'link':'switch')
  }
 }else if(!s.link)cmd('架起迴廊',{link:1},'link')
 else if(s.lift){
  cmd('洩壓降塔',{lift:0},'screw')
  cmd('借重捲輪',{lift:0,wheel:mod(s.wheel+(s.reverse?-1:1))},'balance',s.gear?'輪軸連著月舟，無法捲起。':s.lift!==2?'塔要在頂層，降塔時才能帶動水斗。':'')
  // With the other span open, the second chord shares the tower's load.
  // This is an alternate handoff, not a second charge or a new save flag.
  if(s.study&&s.duet&&s.return)cmd('借雙弦捲輪',{lift:0,wheel:mod(s.wheel+2)},'balance-pair',
   s.gear?'輪軸連著月舟，先從離合臺分離。':s.lift!==2?'雙弦要借足兩層落差，塔須在頂層。':
   !F.power?'第二道離合要由北渠水車推動。單弦還能借一格。':'',s.reverse?-1:1)
 }
 break
 }
 // These transitions require an actual alignment or a recorded partner.
 // They are never enumerated as ordinary levers by the route search.
 if(s.study&&access==='sight'&&['g','f'].includes(id)&&s.tank===1)
  cmd('對齊斜橋',{lens:id==='g'?1:2},'slide')
 if(s.study&&access==='echo'&&id==='turn'&&!s.return&&!s.link)
  cmd('雙人折橋',{return:1,link:1},'link')
 if(isEchoWell(id))echoWellOptions(s,id,cmd)
 if(isTruss(id))trussOps(s,id,cmd)
 return out
}
export function milestone(s){
 return !s.claw?0:s.water<2?1:!s.tank?2:!s.gate?3:!s.hook?4:!s.shutter?5:!s.link?6:!s.sun?7:!s.final?8:9
}
export const clues=[
 ['找出倒庭的入口','橋的另一面少了一截路。先看看垂直的石廊。','停在側廊，沿牆走到牽引栓。掛鉤後，翻橋會牽動整座倒庭。'],
 ['讓螺旋塔重新受壓','月舟與水斗同轉，兩者相遇的時機也會被固定。','在西側分開輪軸。空出的橫樑可以越過中心。東側水斗要把水從取水口運到空心軸，避開最高點。'],
 ['在西渠留下水壓','分水盤能改變水流與渡槽的位置。水需要一條完整的路。','把水送往西渠，讓渡槽連到蓄水池，再親自去封存水壓。'],
 ['打開花園下方的底閘','人在倒影中時，水還在上面。試著從槽底借用那一段路。','西渠卸載後，把渡槽移至北方。到槽底用虹吸下沉，再帶著那口水往南。'],
 ['讓雙穹室咬住曲柄','水車只有持續進水才會轉。房內有一扇開在牆上的門。','使北渠連通水車，從倒影廳進門。房屋轉四分之一圈，翻轉內室找壁上曲柄。'],
 ['打開屋頂的百葉窗','內室的朝向會改變螺紋的進給方向。配重位於中段。','直繞向內進給，交叉向外進給。天井需要你在第二面、中段、朝外。'],
 ['尋找熟悉的長橋','東窗在離入口最遠的軌端，開口朝外。','進給到第三面、最遠端，翻出東窗。沿牆往下走，轉動歸途鉸橋。'],
 ['讓長橋與天穹合軸','高塔的落差只夠捲一次。看清逆齒和月舟最後會帶走的刻度。','讓塔降到底，分離輪軸後調整水斗。在西側重新咬合，預留月舟回到南方時的那一格。'],
 ['升起初日','最後一趟航行從最初的橋出發。','走回初始鉸橋，選擇轉動初日。'],
 ['走完最後一段天階','天際的光正等著你。','循著亮起的階梯走到日心。']
]
// Full graph search with a compact key: every reachable walking component is
// represented by one canonical station. No guessed sequence or hidden teleport.
export const vessels=['y','cup5','cup3'],capacities=[8,5,3]
export const sidePath=['cup5','cup3','tower8','tower5','tower3','chime']
const ids=Object.keys(names),keys=Object.keys(initial).filter(k=>!k.startsWith('v')||k==='valve')
// Factor optional room settings out of the main graph. Their own keys
// are used when checking the new room; existing travel never changes them.
export function code(s,reach,scope='core'){
 let n=0
 for(let k of keys)n=n*(['orbit','wheel','house','roll','rail','lift','hook','tank','water'].includes(k)?4:2)+s[k]
 const base=n*Math.max(64,ids.length)+ids.findIndex(id=>reach.has(id))
 if(!s.study)return base
 const echo=(s.echoPitch||0)+(s.echoDeck||0)*3+(s.echoLatch||0)*6+
  (s.echoFace||0)*12+(s.echoLead||0)*24+(s.echoShunt||0)*72+
   216*((s.trussSocket||0)+5*(s.trussBrace||0)+15*(s.trussWedge||0)+45*((s.trussKeel||0)+3*((s.trussLoop||0)+4*((s.trussYoke||0)+2*(s.trussStepBrace||0)))))
 // Avoid exceeding Number.MAX_SAFE_INTEGER as independent levers grow.
 return base+'/'+s.channel+s.mirror+s.brace+s.small+s.latch+s.lens+
  (s.link?'':s.pinLeft+''+s.pinMiddle+s.pinRight)+(scope==='all'?';'+echo+'/'+[s.trussKeyQuarter??1,s.trussKeyDone||0,s.trussReeve||0,s.trussTakeup||0,s.trussRelayLatch||0,s.trussRelayAnchored||0,s.trussView??1,+(s.trussWarrant===226),(s.trussRelayService||0)].join('')+'/'+(s.trussCrossLeaf??0)+'/'+[s.trussRayHeight||0,s.trussRayTilt||0,s.trussRayCoupled||0].join(''):'')
}
export function search(s,at,goal=(u)=>u.final,limit=90000){
 return explore(s,at,goal,limit,false)
}
// Checking an imported save can require the optional chamber's true exit
// action, but need not replay every independent chamber configuration once
// the player can again reach the old shaft. The regular search stays general.
export function searchCore(s,at,goal=(u,a)=>u.final&&a.has('end'),limit=90000){
 return explore(s,at,goal,limit,true)
}
const optional=id=>isEchoWell(id)||isTruss(id)
function explore(s,at,goal,limit,coreOnly){
 let q=[{s,at}],seen=new Set()
 for(let node of q){
  let {s:u,at:i}=node,e=bridges(u),a=area(e,i)
  const local=coreOnly?optional(i)&&!a.has('j'):optional(at),k=code(u,a,local?'all':'core')
  if(seen.has(k))continue
  seen.add(k)
  if(goal(u,a)){
   let list=[]
   while(node.from){list.unshift([node.at,node.index]);node=node.from}
   return {list,count:seen.size}
  }
  if(seen.size>limit)break
  for(let j of a)if(!vessels.includes(j)&&(!optional(j)||local))
   options(u,j).forEach(({next},index)=>{if(next)q.push({s:next,at:j,index,from:node})})
 }
 return {count:seen.size}
}
export function nextStep(s,at,secret=false){
 let m=milestone(s)
 if(secret)return search(s,at,(u,a)=>a.has('z'))
 if(m===9)return {list:[]}
 return search(s,at,u=>milestone(u)>m)
}

// Factor out the independent water-clock network. Its only entrance is the
// wheel summit and its terminal edge cannot bypass an observatory socket.
export function measure(s){
 let q=[[s,[]]],seen=new Set()
 for(let [state,seq] of q){
  let key=state.v8*10+state.v5
  if(seen.has(key))continue
  seen.add(key)
  if(key===44)return seq
  for(let id of vessels)options(state,id).forEach((a,k)=>{if(a.next)q.push([a.next,[...seq,[id,k]]])})
 }
}
