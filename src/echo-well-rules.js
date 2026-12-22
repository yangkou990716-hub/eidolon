import {isEchoNotch,canVisitEchoNotch,echoNotchStations,echoNotchFields,echoNotchLockValid,putEchoNotch,echoNotchEdges,echoNotchOps} from './echo-notch-rules.js'
// First new interconnected district. Distances are original world metres.
export const echoWellNames={
 echoSill:'伏鐘門',echoFork:'分頻井臺',echoLift:'鳴芯臺',echoBank:'上層圍廊',
 echoGauge:'量鐘臺',echoRest:'返唱臺',echoExit:'聲箍棧',...echoNotchStations
}
export const echoWellFields={echoPitch:0,echoDeck:0,echoLatch:0,...echoNotchFields}
export const isEchoWell=id=>Object.hasOwn(echoWellNames,id)
export const echoWater=s=>s.study&&s.water===2
export const echoWellLimits={echoPitch:2,echoDeck:1,echoLatch:1,echoFace:1,echoLead:2,echoShunt:2}
export function echoWellSaveValid(s,id){
 if(!echoNotchLockValid(s))return false
 if(!isEchoWell(id))return true
 if(!echoWater(s)||s.final||id==='echoExit'&&!s.echoLatch)return false
 if(!isEchoNotch(id))return true
 return canVisitEchoNotch(s)&&
  (!['echoWall','echoSideSocket'].includes(id)||s.echoFace===1)&&
  (!['echoToe','echoFootSocket'].includes(id)||s.echoFace===0)&&
  (id!=='echoFootSocket'||s.echoShunt===1)&&(id!=='echoSideSocket'||s.echoShunt===2)
}
const bottom=10, upper=22
export function echoWellSignal(s,receivedDeck=s.echoDeck||0){
 const height=bottom+(upper-bottom)*receivedDeck
 const gap=Math.abs(upper-height)
 // Long pipe is hard-mounted at the high board. The short tube is fed
 // through the vertical mast; its transfer falls off with actual separation.
 const low=s.echoPitch===1?.94*Math.exp(-gap/8):0,high=s.echoPitch===2?.81:0
 return {height,low,high,pass:Math.max(low,high)>.70}
}
export function putEchoWell(s,put){
 put('echoSill',53,10,-60);put('echoFork',75,10,-58)
 put('echoLift',91,echoWellSignal(s).height,-61);put('echoBank',91,22,-71)
 put('echoGauge',75,22,-78);put('echoRest',91,22,-91);put('echoExit',111,22,-91)
 putEchoNotch(s,put)
}
export function echoWellPorts(s,port){
 if(!s.study)return
 const yes=!s.final&&echoWater(s)
 port('j','echoSill',yes)
 port('echoSill','echoFork',yes)
 port('echoFork','echoLift',yes&&!s.echoDeck)
 // The upper line is a genuine 12m climb, not an alternate button.
 port('echoFork','echoGauge',yes,'stair')
 port('echoLift','echoBank',yes&&s.echoDeck===1)
 port('echoBank','echoGauge',yes)
 port('echoGauge','echoRest',yes)
 port('echoRest','echoExit',yes&&s.echoLatch===1)
 echoNotchEdges(s,port)
}
export function echoWellOptions(s,id,cmd){
 if(!echoWater(s)||s.final)return
 if(isEchoNotch(id))return echoNotchOps(s,id,cmd)
 if(id==='echoFork'){
  cmd('敲低管',{echoPitch:1},'echo-low',s.echoPitch===1?'低管在響，銅膜已有一深痕。':'')
  cmd('敲高管',{echoPitch:2},'echo-high',s.echoPitch===2?'高管在響，銅膜已有兩細痕。':'')
 }
 if(id==='echoLift'){
  if(s.echoDeck)cmd('放鳴芯臺落井',{echoDeck:0},'echo-lift')
  else cmd('以低音抬鳴芯臺',{echoDeck:1},'echo-lift',s.echoPitch===1?'':'現在沒有低管支撐。搭真階或回井臺敲低管。')
 }
 if(id==='echoGauge'){
  // Low note requires the deck actually up; high goes by the stair.
  const {pass}=echoWellSignal(s)
  cmd('讓真反響退開聲箍',{echoLatch:1},'echo-catch',
   s.echoLatch?'聲箍已經開了。':pass?'':s.echoPitch===1?'只有低聲沒有上層共鳴：鳴芯臺仍在井底。':'先到井臺敲一種管。')
 }
}
export const echoWellText={
 echoSill:'供塔的餘壓把井門推開。由此進井，回程仍沿這道門。',
 echoFork:'低管托起鳴芯臺；高管只能沿固定階傳到上一層。看銅膜：一深痕是低管，兩細痕是高管。',
 echoLift:'低管能托起這座真臺，開上層短跨。要回到底可在臺上鬆索，不需要重新調管。',
 echoBank:'鳴芯臺與上層圍廊有真正相同高度。下行可乘臺，也可走固定階。',
 echoGauge:'上層可讀兩種反響：低管要有鳴芯臺靠上，高管需沿真階到此。聲箍只會對其中一種實際到達的訊號開啟。',
 echoRest:'等聲箍退開，再沿腳下的真正棧面走到對岸。',
 echoExit:'對岸的短棧留下這一回聲。原空心軸仍可走回，前方另有雙孔掛座。',
 echoPivot:'實際站上掛座才能讓側壁成地板。看接收牆同一個雙孔：正面看補長輪，壁面看繞音輪。',
 echoToe:'先看兩支管互相拉動的箍耳。縮、伸會改一支有效長；幾乎不動時才扣得住。',
 echoWall:'壁面的彎管已走較長的路。把殘餘振動以箍耳讀出，不必一律再加管。',
 echoFootSocket:'正面兩道聲已互抵，底環可以真步走到。',
 echoSideSocket:'壁面兩道聲互抵，這裡可站的腳下方向原先是立面。'
}
