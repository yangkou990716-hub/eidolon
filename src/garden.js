// 四刻水尺、四瓣影輪、兩葉實閘。依潭改變兩岸的連接與傳動。
export const pools=['','淺灘','借槽','逆潮','雙閘','連荷','回聲','漫堤','合月']
export const shores={lotus:'翻荷臺',bank:'實岸閘',shade:'影輪岸'}
export const targets=[null,[1,1],[2,3],[1,3],[1,3],[1,1],[1,3],[1,3],[2,1]]
export const gardenStart=(pool=0)=>({pool,rill:0,eddy:0,bud:0,under:0,bloom:0})
export const inPool=s=>s.pool>0&&s.pool<pools.length
const layouts=[null,
 [10,0, 0,-10, 10,-10],[0,-12, 11,-12, 11,0],[9,-7, 20,-4, 6,-18],
 [12,0, 10,10, 22,0],[0,-10, 10,-16, 0,-22],[10,5, 0,11, 16,-6],
 [8,-8, 0,-18, 18,-14],[12,0, 22,-6, 18,10]]
export function gardenPoses(s,put){
 const [x,z,b,c,h,k]=layouts[s.pool]||layouts[1],u=s.under||0
 put('lotus',12+x,20-6*u,-86+z,2*u)
 const raft=s.pool===5?s.bud:0
 put('bank',12+b,20-6*raft,-86+c,2*raft)
 put('shade',12+h,14,-86+k,2)
}
export function gates({pool:p,rill:a,eddy:b,bud:c,bloom}){
 const low=[false,a<2,a===2||b===3,(a>=2)===!!c,a===1+2*c,c?b===0||a===1:b!==3||a===2,a%2===c,a===3||a===0,a!==b][p]
 const high=[false,b===1,b===2,a===1&&b===2,b===2,c||a===2&&(b===1||b===2),b===1,b===2,b!==0&&(a+b)%4===2][p]
 return {low:!!(low||bloom),high:!!(high||bloom)}
}
export function gardenPorts(s,port){
 const {low,high}=gates(s)
 port('s','lotus',!s.under,'aqua')
 const shared=[2,3,5,8].includes(s.pool)
 if(s.pool===5&&s.bud)port('bank','shade',true,'aqua')
 else port(shared?'lotus':'s','bank',(!shared||!s.under)&&high,'aqua')
 port('lotus','shade',s.under&&low,'aqua')
}
export function gardenCommands(s,id,cmd){
 const {pool:p,rill:a,eddy:b,bud:c,under:u}=s
 const turn=(label,fields,dir=1)=>{
  const n={...s,...fields},[x,y]=targets[p]
  if(n.rill===x&&n.eddy===y&&n.bud)n.bloom=1
  cmd(label,n,'switch','',dir)
 }
 if(id==='lotus')cmd(u?'仰翻荷臺':'俯翻荷臺',{under:1-u},'hinge','',u?-1:1)
 if(s.bloom){
  if(id==='s')cmd(p===8?'收起水尺':'沿水踏入下一潭',gardenStart(p+1),'switch')
  return
 }
 if(id==='s')for(const d of [1,-1]){
  const spill=p===7&&a+d===4&&b!==0
  turn(d>0?'引水':'放水',{rill:(a+d+4)%4,eddy:(b+Number(spill))%4},d)
 }
 if(id==='shade')for(const d of [1,-1]){
  const rate=p===3&&a>=2?-1:p===6&&c?2:1
  // 半周只有一個落點，不提供兩個結果相同的方向。
  if(rate===2&&d<0)continue
  turn(rate===2?'撥響雙瓣':d>0?'右撥影輪':'左撥影輪',{eddy:(b+4+d*rate)%4},d)
 }
 if(id==='bank'){
  if(p!==5)turn(c?'闔閘':'提閘',{bud:1-c})
  else{
   // 上閘落水時成為影岸的渡船。翻荷也隨之下沉，影輪回零才有回程。
   cmd(c?'收荷':'翻荷',{bud:1-c,under:1-c,eddy:(b+(c?3:1))%4},'hinge','',c?-1:1)
  }
 }
}

export const whispers=['','水高時留意沒入水裡的下橋。','上下兩岸借用同一條槽。',
 '提閘後，影橋隨潮升高。看看輪葉轉向。','實閘改變倒影露出的水位。','荷葉載人入影，影輪回零接荷臺。',
 '提閘後，一撥跨過兩瓣。','影輪離開原位後，滿水漫堤會推它一格。','兩岸讀數相加，留意上橋。']
export function reading(s,goal=false){
 const [a,b]=goal?targets[s.pool]:[s.rill,s.eddy]
 return '水'+('零一二三'[a])+' · 影'+('零一二三'[b])+' · '+(goal||s.bud?'閘開':'閘闔')
}
export function gardenFields(s,id){
 if(s.pool==null&&!(id in shores))return []
 const keys=Object.keys(gardenStart())
 for(const key of keys){
  const max=key==='pool'?9:['rill','eddy'].includes(key)?3:1
  if(!Number.isInteger(s[key])||s[key]<0||s[key]>max)throw Error('水尺不合')
 }
 if(!inPool(s)){
  if(id in shores||keys.slice(1).some(k=>s[k]))throw Error('水庭未開')
 }else{
  if(!s.study||s.lift!==2||s.link||s.final||!['s',...Object.keys(shores)].includes(id)||
    id!=='lotus'&&s.under!==Number(id==='shade'||id==='bank'&&s.pool===5&&s.bud)||
    !!s.bloom!==(reading(s)===reading(s,true)))throw Error('水庭位置不合')
 }
 return keys
}
