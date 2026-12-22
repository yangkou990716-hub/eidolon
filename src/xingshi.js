// The tower stops at the middle landing. Each mechanical latch stays put
// while the traveller crosses it. Old journeys have no star drive.
export const starStart={
 outer:0,pin:0,camber:0,ballast:0,feed:0,nut:0,driver:0,ring:0,ratio:2,hoist:0,beam:0,clutch:0,arm:0,pawl:0,
 load:0,drop:0,drum:0,sluice:0,height:0,notch:0,pitch:2
}
export const stations={
 rim:'雙索臺',jack:'吊橋',saddle:'旋臂',spoke:'棘爪岸',cistern:'水衡井',
 weir:'轉水口',thread:'螺母座',pan:'青銅斗',back:'回齒廊',iris:'缺月盤'
}
const H=Math.PI/2
const fields=Object.keys(starStart)
// Once the notch latches, gear ratios no longer affect any transition.
const drives=[[],['outer','driver','ring','ratio'],['hoist','beam','clutch','pin'],
 ['arm','pawl','camber'],['load','ballast','drop'],['drum','feed'],['height','notch','pitch','nut'],[]]
export function starKey(s){
 if(s.driver==null)return ''
 const k=stage(s)
 return s.height===8&&s.notch===2?'/open':'/'+k+drives[k].map(key=>s[key]).join('')
}
export function stage(s){
 if(s.driver==null||s.lift!==1)return 0
 if(!s.outer||s.driver!==4||s.ring!==6)return 1
 if(s.hoist!==2||s.beam!==1||s.pin!==2)return 2
 if(s.arm!==2||s.camber!==2||!s.pawl)return 3
 if(s.drop!==5)return 4
 if(!s.sluice)return 5
 return s.height===8&&s.notch===2?7:6
}
export function starPoses(s,put){
 const q=s.driver==null?starStart:s,a=q.arm*H
 put('rim',25,10,-74)
 put('jack',37,2+4*q.hoist,-74)
 put('saddle',49+9*Math.sin(a),10,-83+9*Math.cos(a),0,q.arm)
 put('spoke',70,10,-83)
 put('cistern',49,10,-104)
 put('pan',37,10-2*q.drop,-104)
 put('back',24,0,-104,0,q.drum*4/5)
 put('weir',13,0,-109)
 put('thread',44,5,-88)
 put('iris',32,1.25*q.height,-88,0,q.notch)
}
export function starPorts(s,port){
 const k=stage(s)
 if(!k)return
 port('d','rim',s.driver===2||s.outer)
 port('rim','jack',s.hoist===2)
 port('jack','saddle',k>=3&&!s.arm)
 port('saddle','spoke',s.arm===1)
 port('saddle','cistern',k>=4)
 port('cistern','pan',s.load>0&&!s.drop)
 port('pan','back',k>=5)
 port('back','weir',k>=5&&(s.drum===2||s.feed))
 port('iris','thread',s.height===4)
 port('back','iris',k>=6&&!s.height)
 port('iris','d',k===7)
}

// Return true only when the drive replaces a normal station's controls.
// The two half clutches and the brake work from different physical decks.
export function starCommands(s,id,cmd){
 if(id==='t'&&s.driver!=null&&!s.sluice&&!s.lift){
  const engaged=s.gear?'先在西岸分離輪軸。':''
  cmd('下降',{},'screw','塔已在底層。')
  // The tower rises one level as the intake bucket drops one quarter.
  const slack=!s.wheel?'斗已觸底，繩子還鬆著。':s.wheel===1?'':'水斗和塔索不在同一側。'
  cmd('上升',{lift:1,wheel:0},'screw',s.water!==2?'空心軸還沒有水。':engaged||slack)
  cmd('轉塔腳絞輪',{wheel:(s.wheel+1)%4},'wheel',engaged||(s.water===1?'滿斗拉不動。':''))
  return true
 }
 const k=stage(s)
 if(!k||k===7)return false
 if(id==='t'){
  cmd('上升',{},'screw','缺月盤還沒接回逆齒廊。')
  return true
 }
 if(k===1&&id==='d'&&!s.outer){
  for(const d of [1,-1])cmd(d>0?'順轉內盤':'逆轉內盤',
   {driver:(s.driver+d+8)%8,ring:(s.ring+2*d+8)%8},'wheel','',d)
 }
 if(k===1&&id==='rim'&&!s.outer)cmd('切換大小齒',{outer:1,ratio:1},'switch')
 if(k===1&&id==='rim'&&s.outer){
  cmd('轉星盤',{driver:(s.driver+1)%8,ring:(s.ring+s.ratio)%8},'wheel')
  cmd('切換大小齒',{ratio:3-s.ratio},'switch')
 }
 if(k===2&&id==='jack')cmd('轉橋銷',{pin:(s.pin+1)%4},'wheel')
 if(k===2&&id==='rim'){
  for(const dir of [1,-1]){
   const hoist=s.hoist+(s.clutch===0?0:dir),beam=s.beam+(s.clutch===2?0:dir)
   const stop=hoist<0||hoist>2||beam<0||beam>2
   cmd(dir>0?'順轉絞盤':'逆轉絞盤',{hoist,beam},'lift',stop?'索已拉到底。換向或分開兩索。':'',dir)
  }
  cmd('切換雙索',{clutch:(s.clutch+1)%3},'switch')
 }
 if(k===3&&id==='saddle'){
  // The east pawl reverses the one-way escapement. Without it the
  // arm meets a hard stop just short of the north landing.
  const dir=s.pawl?-(1+s.camber%2):1
  cmd('轉旋臂',{arm:(s.arm+dir+4)%4},'orbit',!s.pawl&&s.arm===1?'棘爪抵住輪齒。外岸有扳柄。':'',dir)
  cmd('轉偏心輪',{camber:(s.camber+1)%7},'wheel')
 }
 if(k===3&&id==='spoke')cmd('翻棘爪',{pawl:1-s.pawl},'switch')
 if(k===4&&id==='cistern'){
  cmd('轉進水閥',{load:s.load+2},'leaf',s.load>2?'再進兩刻，水會溢出。':'')
  cmd('轉洩水閥',{load:s.load-1},'leaf',s.load?'':'斗裡沒有水。',-1)
 }
 if(k===4&&id==='pan'){
  if(!s.drop)cmd('轉砝碼',{ballast:(s.ballast+1)%4},'wheel')
  cmd('轉煞柄',{drop:s.drop?0:s.load+s.ballast},'lift',s.load?'':'空斗壓不動吊索。',s.drop?-1:1)
 }
 if(k===5&&id==='weir'&&!s.feed)cmd('翻逆齒',{reverse:1,feed:1},'switch')
 if(k===5&&(id==='back'&&!s.feed||id==='weir'&&s.feed)){
  const drum=(s.drum+1)%5,wheel=(s.wheel+(s.reverse?3:2))%4
  cmd('轉回水盤',{drum,wheel,sluice:+(s.feed&&drum===4&&wheel===3)},'wheel')
  if(s.feed){
   cmd('翻逆齒',{reverse:1-s.reverse},'switch')
   cmd('轉水口',{drum,sluice:+(drum===4&&s.wheel===3)},'slide')
  }
 }
 if(k===6&&id==='thread')cmd('翻螺母',{nut:1-s.nut},'switch')
 if(k===6&&id==='iris'){
  for(const dir of [1,-1]){
   const height=s.height+s.pitch*dir,notch=(s.notch+dir+4)%4
   cmd(dir>0?'順轉螺桿':'逆轉螺桿',height===8&&notch===2?{height,notch,wheel:0,reverse:0}:{height,notch},'screw',
    height>4&&!s.nut?'中層螺母還扣著。':height<0||height>8?'螺桿已到盡頭。換向或改螺距。':'',dir)
  }
  cmd('切換螺距',{pitch:5-s.pitch},'switch')
 }
 return id==='d'||id in stations
}

const maxima=[1,3,6,3,1,1,7,7,2,2,2,2,3,1,4,7,4,1,8,3,3]
export function starFields(s,id){
 if(!Object.hasOwn(s,'driver')){
  if(id in stations)throw Error('舊存檔沒有側橋')
  return []
 }
 if(!s.study||fields.some((k,i)=>!Number.isInteger(s[k])||s[k]<0||s[k]>maxima[i])||
    !s.ratio||s.pitch<2||id in stations&&!stage(s)||s.drop&&s.drop!==s.load+s.ballast)
  throw Error('星盤位置不符')
 return fields
}
