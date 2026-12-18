// Build a separate, self-contained study copy. The real save keys, menus and
// game in dist/index.html remain untouched. Run from the repository root.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {journeyStart as initial,search,options,area,bridges} from '../src/instrument.js'

export function checkpoints(){
 const result={},visits=new Set(['a'])
 let s=initial,at='a',count=0
 for(const [id,k] of search(s,at).list){
  assert(area(bridges(s),at).has(id))
  visits.add(id)
  const label=({o:'初始鉸橋',n:'月舟',g:'懸河花園',hub:'無聲歸途'})[id]
  if(label&&!result[label])result[label]={s,at:id,count,visited:[...visits]}
  s=options(s,id)[k].next;at=id;count++
 }
 assert.equal(Object.keys(result).length,4)
 return result
}
function change(text,a,b){
 assert.equal(text.split(a).length,2,'Expected one occurrence of '+a)
 return text.replace(a,()=>b)
}
export function build(){
 let html=readFileSync('dist/index.html','utf8')
 const fingerprint=createHash('sha256').update(html).update(readFileSync(import.meta.filename)).update(readFileSync('tools/field.js')).digest('hex').slice(0,12)
 const source=html.split('const pack=')[1].split(';\nconst links=')[0]
 const pack=JSON.parse(source)
 for(const [id,body] of Object.entries(pack)){
  assert.equal(body,readFileSync('src/'+id,'utf8'),'Rebuild dist before creating the trial')
  if(body.includes('localStorage'))pack[id]=
   'const trialData=new Map(),localStorage={getItem:k=>trialData.get(k)??null,setItem:(k,v)=>trialData.set(k,v),removeItem:k=>trialData.delete(k)}\n'+body
 }
 const game='./passage.js'
 for(const [from,to] of [
  ["this.anim={access,index:", "this.onFieldCommand?.('操作・'+a.label);this.anim={access,index:"],
  ["if(!a.next){this.note('miss')","if(!a.next){this.onFieldCommand?.('受阻・'+a.label);this.note('miss')"],
  ["if(old){this.resetTo(old)", "if(old){this.onFieldCommand?.('復原');this.resetTo(old)"],
  ["this.resetTo(d);this.save();this.say('已還原", "this.onFieldCommand?.('重來');this.resetTo(d);this.save();this.say('已還原"]
 ])pack[game]=change(pack[game],from,to)
 const id='./interface.js'
 pack[id]=change(pack[id],"if(extra(page,{eyebrow,title,para,go}))return","g.onFieldMenu?.(page)\n if(extra(page,{eyebrow,title,para,go}))return")
 pack[id]=change(pack[id],"if(!preview)g.note('map')","g.onFieldMap?.(preview)\n if(!preview)g.note('map')")
 pack[id]=change(pack[id],"if(page==='new')start(true);else","if(page==='new'){start(true);g.onFieldRestart?.()}else")
 pack[id]=change(pack[id],"function close(){paused=false","function close(){g.onFieldClose?.();paused=false")
 pack[id]=change(pack[id],"title(page==='new'?", "if(page==='new')para('重新開始會清除本次試玩紀錄。要保留結果，請先取消並下載 JSON。')\n  title(page==='new'?")
 pack[id]+="\nexport function fieldQuality(){return ['自動','精細','流暢'][quality]}\n"
 pack['./field.js']=readFileSync('tools/field.js','utf8')
 const start="await import(links.get('./entry.js'))"
 html=change(html,start,`document.body.classList.add('iii')
 const {ui,fieldQuality}=await import(links.get('./interface.js'))
 const {ren}=await import(links.get('./world.js'))
 const {names,zones}=await import(links.get('./instrument.js'))
 const {enableField}=await import(links.get('./field.js'))
 enableField(ui,ren,names,zones,fieldQuality,${JSON.stringify(checkpoints())},'${fingerprint}')`)
 html=change(html,source,JSON.stringify(pack).replaceAll('<','\\u003c'))
 html=change(html,'</style>',`
 .iii #title{overflow-y:auto;justify-content:safe center}
 .iii #title .trialNote{max-width:min(82vw,340px);padding:12px 16px;border-radius:12px;background:#061b2ad9;line-height:1.65;text-align:left;font:14px/1.65 "PingFang TC",sans-serif;color:#dae7e4}
 .iii #menu .trialResults{font:14px/1.7 "PingFang TC",sans-serif;text-align:left;color:#ffedd3;max-width:94vw}
 .iii #menu .trialResults .on{margin-top:7px}
 .iii #menu .trialResults label{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:50px}
 .iii #menu .trialResults textarea{width:66%;height:76px}
 .iii #menu .trialResults select{max-width:54%;font:inherit;background:#183443;color:#fff6df;border:1px solid #82a8bb88;border-radius:9px;min-height:44px;padding:6px}
 .iii #menu .pairs button{justify-content:center;background:#0a2535;border-radius:12px}
 </style>`)
 return html
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.dirname,'trial.mjs')){
 const out=process.argv[2]
 assert(out&&resolve(out)!==resolve('dist/index.html'),'Supply a separate output path')
 writeFileSync(out,build())
}
