// Downstream study: two independently routed sound paths cancel at the jaw.
// Distances are metres, and the 90° orientation changes which pipe can turn
// into the receiver. No time-to-click challenge or clock waits.
export const echoNotchFields={echoFace:0,echoLead:0,echoShunt:0}
export const echoNotchStations={
 echoPivot:'雙孔掛座',echoToe:'地面補長輪',echoWall:'立面繞音輪',
 echoFootSocket:'下層陷波耳',echoSideSocket:'立面陷波耳'
}
export const isEchoNotch=id=>Object.hasOwn(echoNotchStations,id)
export const canVisitEchoNotch=s=>!!(s.study&&s.water===2&&s.echoLatch&&!s.final)
export function putEchoNotch(s,put){
 const roll=s.echoFace||0
 put('echoPivot',128,22,-91,roll)
 put('echoToe',144,22,-91)
 put('echoWall',128,36,-91,1)
 put('echoFootSocket',144,22,-111)
 put('echoSideSocket',128,36,-111,1)
}
export function echoNotchEdges(s,port){
 if(!s.study)return
 const available=canVisitEchoNotch(s)
 port('echoExit','echoPivot',available&&!s.echoFace)
 port('echoPivot','echoToe',available&&!s.echoFace)
 port('echoPivot','echoWall',available&&s.echoFace===1)
 port('echoToe','echoFootSocket',available&&!s.echoFace&&s.echoShunt===1&&echoNotchLockValid(s))
 port('echoWall','echoSideSocket',available&&s.echoFace===1&&s.echoShunt===2&&echoNotchLockValid(s))
}
const lambda=12,source=[132,21,-93],target=[145,21,-111]
const direct=[source,[132,21,-107],[145,21,-107],target]
function pipeLength(points){return points.slice(1).reduce((d,[x,y,z],i)=>d+Math.hypot(x-points[i][0],y-points[i][1],z-points[i][2]),0)}
export function echoNotchMeasure(s){
 const lead=s.echoLead||0,face=s.echoFace||0,f=1.05*lead,h=2.1*face
 // At each elbow the sleeve changes the actual shape and travelled length
 // of this acoustic route. Under-floor piping stays below both walking faces.
 const folded=[source,[131.1,21,-93],[131.1,21,-95],
  [131.1,21-f,-95],[131.1,21-f,-97],[131.1,21,-97],
  [131.1,21,-101],[131.1,21-h,-101],[131.1,21-h,-104],[131.1,21,-104],
  [131.1,21,-107],[145,21,-107],target]
 const a=pipeLength(direct),b=pipeLength(folded),phase=(b-a)*2*Math.PI/lambda
 const peak=Math.hypot(1+.93*Math.cos(phase),.93*Math.sin(phase))
 return {a,b,peak,phase,lambda,paths:[direct,folded],cancelled:peak<.16}
}
// The latched face may be inactive after returning through the pivot; it
// remains valid only if its own tube configuration could genuinely cancel.
export function echoNotchLockValid(s){
 const latched=s.echoShunt??0
 return latched===0||((latched===1||latched===2)&&canVisitEchoNotch({...s,final:0})&&
  echoNotchMeasure({...s,echoFace:latched-1}).cancelled)
}
export function echoNotchOps(s,id,cmd){
 if(!canVisitEchoNotch(s))return
 if(id==='echoPivot'){
  cmd(s.echoFace?'讓掛座回正':'把掛座翻向壁面',{echoFace:s.echoFace?0:1},'hinge')
 }
 if(id==='echoToe'||id==='echoWall'){
  const {cancelled}=echoNotchMeasure(s),n=s.echoLead||0
  cmd('縮回一格管線',{echoLead:Math.max(0,n-1),echoShunt:0},'notch-slide',n===0?'長度已縮到基刻。':'',-1)
  cmd('伸出一格管線',{echoLead:Math.min(2,n+1),echoShunt:0},'notch-slide',n===2?'管榫已抵住止擋。':'')
  cmd('試扣兩支陷波',{echoShunt:id==='echoToe'?1:2},'notch-lock',
   !cancelled?'兩道波仍推著箍耳。看同一收音牆的凹口，先調一支有效長。':'')
 }
}
