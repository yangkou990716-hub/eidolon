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
 return Object.entries({移動:30,翻橋:120,牽引栓:300,月舟:600,理解連動:null,分離輪軸:null,成功取水:null,開啟雙弦橋:null,走完雙弦橋:null,開啟對景:null,對景接橋:null,地圖:null,提示:null,圖鑑:null,預演:null,回看:null,找不到路:null,不懂機關:null,操作不清楚:null}).map(([name,target])=>{
  const values=records.map(x=>x.首次到達秒數[name]).filter(Number.isFinite).sort((a,b)=>a-b)
  const n=values.length
  return {里程碑:name,參加:records.length,完成:n,未完成:records.length-n,
   建議秒數:target,時間內:target===null?null:values.filter(v=>v<=target).length,
   完成者中位秒:n?Math.round((values[(n-1)>>1]+values[n>>1])*5)/10:null}
 })
}
// Count only choices from the fixed post-session form. Unknown input and
// private notes never reach the console, even with imported reports.
export function observations(records){
 summarize(records)
 const rows=[]
 const tally=(name,values,allowed)=>{
  for(const label of allowed){
   const n=values.filter(v=>v===label).length
   if(n)rows.push({項目:name,結果:label,人數:n})
  }
 }
 tally('首次側廊出口',records.map(r=>r.首次側廊出口),['回到鉸橋','往牽引栓','離開側廊'])
 for(const [name,labels] of Object.entries({
  首次卡點:['無卡點','操作不清楚','找不到路','看不懂名詞','知道目標但解不出謎'],
  首次迷路:['未迷路','白石長橋','初始鉸橋','側廊','牽引栓','倒庭','其他'],
  回答前翻選單:['有','沒有'],
  能預測月舟換岸與翻面:['能','不能'],能預測水流和渡槽的差別:['能','不能'],能預測虹吸下沉:['能','不能'],
  能分辨通路與裝飾:['能','不能'],能指出翻橋後的新路:['能','不能'],能解釋掛鉤的影響:['能','不能'],
  能用圖鑑說明機關:['能','不能'],提示有幫助:['能','不能'],能說出捷徑兩端:['能','不能'],能比較對景與按鍵操作:['能','不能']
 }))tally(name,records.map(r=>r.觀察紀錄?.[name]),labels)
 return rows
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.dirname,'trial-summary.mjs')){
 const files=[...new Set(process.argv.slice(2).map(f=>resolve(f)))]
 const records=files.map(f=>JSON.parse(readFileSync(f,'utf8')))
 console.table(summarize(records))
 console.table(observations(records))
}
