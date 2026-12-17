// Local reports only. Do not log file names, player identifiers or notes.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
export function summarize(records){
 if(!records.length)throw Error('請指定至少一份試玩 JSON。')
 const base=records[0].版本
 for(const r of records){
  if(r.類型!=='試玩'||!r.首次到達秒數||r.版本!==base||!base)throw Error('請使用同一版的試玩資料，實機樣本請另計。')
  if(!Object.values(r.首次到達秒數).every(v=>Number.isFinite(v)&&v>=0))throw Error('時間格式不符。')
 }
 return Object.entries({移動:30,翻橋:120,牽引栓:300,月舟:600,理解連動:null,分離輪軸:null,成功取水:null,提示:null,找不到路:null,不懂機關:null,操作不清楚:null}).map(([name,target])=>{
  const values=records.map(x=>x.首次到達秒數[name]).filter(Number.isFinite).sort((a,b)=>a-b)
  const n=values.length
  return {里程碑:name,參加:records.length,完成:n,未完成:records.length-n,
   建議秒數:target,時間內:target===null?null:values.filter(v=>v<=target).length,
   完成者中位秒:n?Math.round((values[(n-1)>>1]+values[n>>1])*5)/10:null}
 })
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.dirname,'trial-summary.mjs')){
 const files=[...new Set(process.argv.slice(2).map(f=>resolve(f)))]
 console.table(summarize(files.map(f=>JSON.parse(readFileSync(f,'utf8')))))
}
