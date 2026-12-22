import {initial,names,regions,searchCore,workshop} from './instrument.js'
import {normalize} from './migration.js'
import {knownSignals} from './signals.js'
import {expansionFields,expansionLimits} from './expansion-save.js'

const max={orbit:3,wheel:3,house:3,roll:2,lift:2,water:2,tank:2,rail:2,hook:2,v8:8,v5:5,v3:3}
const stateKeys=Object.keys(initial),studyKeys=Object.keys({...workshop,...expansionFields}),memoryNames=['chime','z','duet']
const studyLimits={lens:2,...expansionLimits}
export const SAVE_LIMIT=1024*1024
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const namesOnly=(list,allowed)=>Array.isArray(list)?[...new Set(list.filter(i=>allowed.includes(i)))]:[]
export const journeyJournal=list=>namesOnly(list,['echoCourierStamp'])
const fail=()=>{throw Error('無法辨識的旅程資料')}

function restore(d){
 if(!record(d)||!record(d.s)||!Object.hasOwn(names,d.at))fail()
 // Migrate one frame at a time; a damaged old undo entry must not prevent
 // restoring an otherwise valid current platform from this browser.
 const {s}=normalize({at:d.at,s:{...d.s}})
 if(!stateKeys.every(k=>Number.isInteger(s[k])&&s[k]>=0&&s[k]<=(max[k]||1))||
    s.v8+s.v5+s.v3!==8||s.duet&&!s.link)fail()
 let keys=stateKeys
 if(s.study){
  if(s.study!==1||s.mirror&&d.at!=='i'||s.small&&d.at!=='room'||
     !studyKeys.every(k=>Number.isInteger(s[k])&&s[k]>=0&&s[k]<=(studyLimits[k]??1)))fail()
  keys=[...stateKeys,...studyKeys]
 }
 return {at:d.at,s:Object.fromEntries(keys.map(k=>[k,s[k]])),count:Number.isSafeInteger(d.count)&&d.count>=0?d.count:0}
}

export function parseJourney(source,{recoverHistory=false,checkGoal=false}={}){
 if(typeof source!=='string'||source.length>SAVE_LIMIT)fail()
 const copy=JSON.parse(source),current=restore(copy)
 const frame=d=>{try{return restore(d)}catch(error){if(!recoverHistory)throw error}}
 if(!recoverHistory&&(copy.stack!=null&&!Array.isArray(copy.stack)||
    copy.marks!=null&&!record(copy.marks)&&!Array.isArray(copy.marks)))fail()
 const history=Array.isArray(copy.stack)?copy.stack:[]
 // Only local recovery may skip a malformed frame. A portable replacement
 // validates the original history before trimming it to the retained tail.
 const stack=recoverHistory?history.slice(-72).map(frame).filter(Boolean):history.map(restore).slice(-72)
 const marks={}
 const stamps=record(copy.marks)||Array.isArray(copy.marks)?copy.marks:{}
 for(const [key,d] of Object.entries(stamps)){
  if(d==null)continue
  const i=Number(key)
  if(!Number.isSafeInteger(i)||i<0||i>=regions.length||String(i)!==key){
   if(!recoverHistory)fail()
   continue
  }
  const restored=frame(d)
  if(restored)marks[i]=restored
 }
 if(checkGoal&&!searchCore(current.s,current.at).list)fail()
 const visited=namesOnly(copy.visited,Object.keys(names)),signals=knownSignals({...current,visited,stack,signals:copy.signals})
 return {...current,stack,marks,signals,visited,journalMarks:journeyJournal(copy.journalMarks),mem:namesOnly(copy.mem,memoryNames),won:!!copy.won&&!!current.s.final}
}
export function readJourney(key,storage=()=>localStorage){
 try{return parseJourney(storage().getItem(key),{recoverHistory:true})}catch{return null}
}
