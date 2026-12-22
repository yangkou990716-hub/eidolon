// The tower stops at the middle landing. Each mechanical latch stays put
// while the traveller crosses it. Old journeys have no star drive.
export const starStart={
 driver:0,ring:0,ratio:2,hoist:0,beam:0,clutch:1,arm:0,pawl:0,
 load:0,drop:0,drum:0,sluice:0,height:0,notch:0,pitch:1
}
export const stations={
 rim:'雙索臺',jack:'吊橋',saddle:'旋臂',spoke:'棘爪岸',cistern:'水衡井',
 pan:'青銅斗',back:'回齒廊',iris:'缺月盤'
}
const H=Math.PI/2
export const starKey=s=>s.driver==null?'':'/'+Object.keys(starStart).map(k=>s[k]).join('')
export function stage(s){
 if(s.driver==null||s.lift!==1)return 0
 if(s.driver!==3||s.ring!==1)return 1
 if(s.hoist!==2||s.beam!==1)return 2
 if(s.arm!==2)return 3
 if(s.drop!==2)return 4
 if(!s.sluice)return 5
 return s.height===5&&s.notch===3?7:6
}
export function starPoses(s,put){
 const q=s.driver==null?starStart:s,a=q.arm*H
 put('rim',25,10,-74)
 put('jack',37,2+4*q.hoist,-74)
 put('saddle',49+9*Math.sin(a),10,-83+9*Math.cos(a),0,q.arm)
 put('spoke',70,10,-83)
 put('cistern',49,10,-104)
 put('pan',37,10-5*q.drop,-104)
 put('back',24,0,-104,0,q.drum*4/5)
 put('iris',32,2*q.height,-88,0,q.notch)
}
export function starPorts(s,port){
 const k=stage(s)
 if(!k)return
 port('d','rim',k>=2)
 port('rim','jack',s.hoist===2)
 port('jack','saddle',k>=3&&!s.arm)
 port('saddle','spoke',s.arm===1)
 port('saddle','cistern',k>=4)
 port('cistern','pan',!s.drop)
 port('pan','back',k>=5)
 port('back','iris',k>=6&&!s.height)
 port('iris','d',k===7)
}
