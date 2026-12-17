import {box,txt,line,ring,symbol,head,ice,gold,cream,ink,dim} from './chart.js'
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
 if(id==='i'&&!s.gate){
  b+=line([x+9,y+28],[x+72,y+28],ice,1.5,'2 4')
  for(const d of [-1,1]){
   const Y=y+28+12*d
   b+=line([x+14,Y],[x+38,Y],cream,4)+line([x+62,Y],[x+70,Y],cream,4)
   if(d===1||s.brace)b+=line([x+38,Y],[x+62,Y],d===1?ice:gold,4)
  }
  const u=x+(s.brace?51:23)
  b+=line([u,y+46],[u,y+21],gold,3)+head([u,y+46],[u,y+21],gold,8)
  return print(s.mirror?'水下 · 倒影側':'水上 · 實橋',s.brace?'支架托住槽底端':'缺口在右，水下有完整橋影')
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
