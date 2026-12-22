// Signals belong to the journey, not to the reversible mechanism snapshots.
// Visuals read the settled mechanism state separately (see living.js).
import {flow} from './instrument.js'
const cues={
 court:['橋背面有一串新腳印，沾著青銅屑。',392],
 pipe:['塔裡的水聲停了。遠處傳來熟悉的兩聲回音。',440],
 mill:['水車轉了。水裡那盞雙芯燈，亮了兩次。',523.25],
 window:['東窗開了。水裡那盞雙芯燈就在對岸，又閃了兩次。',587.33],
 home:['回到白石長橋。對岸兩聲鐘響，橋頭的燈也回了兩次。',392],
 dawn:['晨光裡，守燈人提著燈等你。沿天階走向日心。',659.25]
}
export function activeSignals(s,at){
 return {
  court:!!(s.claw&&s.roll===2&&!s.final&&(!s.study||s.channel)),pipe:s.water===2,
  mill:flow(s).power,window:!!s.shutter,home:!!s.link&&at==='a',dawn:!!s.final
 }
}
export function knownSignals(data){
 if(!data)return []
 const active=activeSignals(data.s,data.at)
 // A chapter from before these cues existed may have passed the mill
 // and stopped it again. Reaching the house proves it once ran.
 if(data.s.water||data.visited?.includes('b'))active.court=true
 if(data.s.shutter||data.visited?.includes('room'))active.mill=true
 // The sun pin can only be set back on the long bridge.
 if(data.s.sun||data.s.final||data.stack?.some(d=>d.at==='a'&&d.s?.link))active.home=true
 return Object.keys(cues).filter(key=>active[key]||Array.isArray(data.signals)&&data.signals.includes(key))
}
export function respond(g){
 const active=activeSignals(g.s,g.at)
 const key=Object.keys(cues).find(k=>active[k]&&!g.signals.includes(k))
 if(!key)return
 g.signals.push(key)
 const [text,pitch]=cues[key]
 g.reply={key,at:g.time}
 return {text,pitch}
}

// Shared pose clock: sound and visible gestures use the same beats. No
// puzzle flags, animation completion callbacks or save data depend on it.
export function watchGesture(g){
 const wave=(time,period)=>time>0&&time<2*period?Math.sin(time*Math.PI/period)**2:0
 const age=g.lampStart==null?Infinity:g.time-g.lampStart
 const asking=g.live&&g.at==='a'&&!g.count?wave(age,.92):0
 const t=g.ending||0
 if(g.prefs?.reduce)return {hand:(t||g.won)?0.86:0,keeper:(t||g.won)?0.82:0}
 return {hand:t?wave(t,1.6):asking,keeper:wave(t-3.4,1.6)}
}
