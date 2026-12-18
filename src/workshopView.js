import {box,txt,line,ring,symbol,head,ice,gold,cream,ink,dim} from './chart.js'
import {gardenWater} from './instrument.js'
import {weight} from './workshop.js'

// These diagrams are always derived from the same snapshot as the sockets.
// They remain legible if the 3D mechanism is behind the player's shoulder.
export function readout(s,id,x,y,w){
 let b=box(x,y,w,58,9,ink,.94,gold,.43)
 const print=(title,detail)=>b+txt(x+83,y+22,title,14,cream,'start')+
  txt(x+83,y+43,detail,Math.min(13,(w-91)/detail.length),ice,'start')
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
