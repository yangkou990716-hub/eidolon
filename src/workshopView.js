import {activeHall} from './shuangqiong.js'
import {hallTitle,reading,railPull} from './shuangqiongView.js'
import {box,txt,line,ring,symbol,head,ice,gold,cream,ink,dim} from './chart.js'
import {gardenWater} from './instrument.js'
import {weight} from './workshop.js'

// These diagrams are always derived from the same snapshot as the sockets.
// They remain legible if the 3D mechanism is behind the player's shoulder.
export function readout(s,id,x,y,w,observatory,preview=false,moving=false){
 let b=box(x,y,w,58,9,ink,.94,gold,.43)
 const print=(title,detail)=>b+txt(x+83,y+22,title,14,cream,'start')+
  txt(x+83,y+43,detail,Math.min(13,(w-91)/detail.length),ice,'start')
 if(activeHall(s)){
  b+=ring(x+35,y+29,20,gold,1.5)+txt(x+35,y+34,(s.hall+1)+' / 8',13,ice)
  return print(hallTitle(s),reading(s))
 }
 if(id==='o'&&s.claw&&(s.sun||!s.link)){
  const p=weight(s.roll,s.channel)
  for(let j=0;j<2;j++){
   const u=x+29+j*32,c=j===s.channel?gold:dim
   b+=line([u,y+10],[u,y+35],c,2)+head([u,y+15],[u,y+35],c,7)
   b+=j?symbol(u,y+44,ice,6):ring(u,y+44,5,gold,2)
  }
  b+=ring(x+45+p.x*16,y+12+(s.roll===2?21:0),5,cream,1,gold)
  return print('配重　'+(s.channel?'◇ 菱槽':'○ 圓槽')+(s.roll===2?' · 已落下':' · 待翻面'),
   s.sun?'水中日銷 '+(s.brace?'◇':'○')+'　'+(s.reverse?'逆齒再反向':'順齒 · 左右相反'):'◇ 接倒庭　○ 不接橋')
 }
 if(id==='i'&&(!s.gate||s.mirror)){
  const {inlet,raised}=gardenWater(s)
  const open=inlet||s.mirror
  const u=x+(s.brace?24:59)
  b+=line([x+9,y+28],[x+72,y+28],open?ice:dim,1.5,'2 4')
  b+=line([x+41,y+13],[x+70,y+13],cream,4)
  if(raised)b+=line([x+12,y+13],[x+41,y+13],gold,4)
  if(open)b+=line([x+12,y+44],[x+70,y+44],ice,4)
  b+=symbol(x+24,y+44,ice,6)+ring(x+59,y+44,5,gold,2,ink)
  b+=line([u,y+36],[u,y+18],gold,3)+head([u,y+36],[u,y+18],gold,7)
  if(s.mirror)return print('倒影側 · 從雙環浮回倒影廳',raised?'菱端升起了，有人正向你舉手':s.brace?'槽底已移開，先浮回水面':'支架在圓端，另一端是菱紋')
  if(!inlet)return print('現世 · 雙環尚未亮起',!s.tank?'西渠通水後，在蓄水池封存水壓':s.siphon?'槽底還在下層':'讓水流和渡槽都轉往北渠')
  return print('現世 · 雙環水面可穿越',raised?'菱端已接上槽底，沿金線過橋':'槽底端的菱紋，只在橋影中相連')
 }
 if(id==='key'||id==='bolt'){
  const bolt=id==='bolt',cross=s.hook===2,taut=bolt||s.hook
  for(const d of [-1,1]){
   const a=[x+20,y+20+d*7],z=[x+60,y+20+d*(cross?-7:7)]
   if(taut){
    if(d===1)b+=line(a,z,ink,5)
    b+=line(a,z,ice,2)
   }else b+=line(a,[x+33,a[1]],dim,2)+line([x+47,z[1]],z,dim,2)
  }
  for(const [u,name] of [[20,bolt?'配重':'曲柄'],[60,bolt?'百葉':'房屋']]){
   b+=ring(x+u,y+20,7,ice,2,ink)+symbol(x+u,y+20,ice,3)+txt(x+u,y+47,name,12,cream)
  }
  const prefix=preview?'預演 · ':''
  if(bolt)return print(prefix+(s.shutter?'百葉已開':'配重牽著百葉'),
    cross?(s.shutter?'房屋已停在東窗':'落下時，也把房屋拉到東窗'):'直繞只拉開百葉，房屋不動')
  const pull=railPull(s)
  return print(prefix+['曲柄和房屋尚未接上','直繞 · 曲柄牽住房屋','交叉 · 曲柄牽住房屋'][s.hook],
    !s.hook?'兩種繞法，拉動的方向相反':pull==='已到軌端'?'已到軌端，翻轉內室可反向':pull==='水車停了'?pull:'轉屋時，繩索把房屋'+pull)
 }
 if(id==='room'&&!s.small){
  // Read each moving part separately. Preview only forecasts the table;
  // the second dial always reports the physical drum in the scene.
  const {pivot,drum,carriage}=observatory
  const angles=[preview?s.house*Math.PI/2:pivot.rotation.y,drum.rotation.z]
  if(!moving)b+=box(x+2,y+2,46,54,7,'#164044',.92,ice,.65)
  for(const [j,a] of angles.entries()){
   const u=x+25+j*48,t=y+22,c=j?gold:ice
   b+=ring(u,t,14,dim,1)+line([u,t],[u-12*Math.sin(a),t-12*Math.cos(a)],c,3)
   b+=ring(u,t-14,3,ice,1.6,ink)+symbol(u+14,t,gold,4)
   b+=txt(u,y+52,j?'實橋':preview?'預演':'模型',12,c)
  }
  const rail=preview?s.rail:carriage.position.z/12
  const status=moving?'連動中':preview?'預演':s.latch?'已開榫':s.shutter?'窗榫鎖住':s.hook?railPull(s):'繩索未接'
  const label=moving?'模型與實橋':preview?'模型預演':'點模型轉動'
  const detail=moving?'○ 天窗　◇ 東窗':
   ['天頂','西牆','地底','東牆'][s.house]+' · '+(s.inside?'朝外':'朝內')+' · 第'+(rail+1)+'格'+(!s.shutter&&s.hook?(s.hook===2?' · 交叉':' · 直繞'):'')
  return b+txt(x+101,y+22,label+' · '+status,Math.min(14,(w-108)/12),cream,'start')+
   txt(x+101,y+44,detail,Math.min(13,(w-108)/detail.length),ice,'start')
 }
 if(id==='room'){
  for(let j=0;j<2;j++){
   const u=x+24+34*j,t=j?3:s.house
   b+=ring(u,y+26,14,dim,1)+line([u,y+26],[u-12*Math.sin(t*Math.PI/2),y+26-12*Math.cos(t*Math.PI/2)],j?gold:ice,3)
   b+=txt(u,y+52,j?'東窗':'模型',11,j?gold:ice)
  }
  return print((s.small?'模型內':'原屋')+' · '+(s.latch?'已開榫':s.shutter?'窗榫鎖住':'百葉關閉'),
   ['天頂','西牆','地底','東牆'][s.house]+' · '+(s.inside?'朝外':'朝內')+' · 軌道 '+(s.rail+1)+' / 3')
 }
 return ''
}
