// Preserve native dimensions and pair the same camera in every cell.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {sharp} from './runtime.mjs'
const [before,after,destination='docs/context-cues']=process.argv.slice(2)
assert(before&&after,'node tests/context-grid.mjs BEFORE AFTER [OUTPUT]')
mkdirSync(destination,{recursive:true})
for(const [width,height] of [[390,844],[844,390],[1366,768]]){
 const portrait=width<height,cols=portrait?3:2,rows=portrait?2:3,gap=12,bar=38
 const backdrop='#081e29',layers=[]
 for(const [scene,title] of [['moon','月舟'],['water','分水盤'],['window','倒影廳 → 天窗 → 雙穹室']]){
  layers.length=0
  for(const [state,[key,label]] of [['walk','走路'],['use','操作'],['block','受阻']].entries()){
   for(const [revision,source] of [before,after].entries()){
    const left=gap+(portrait?state:revision)*(width+gap),top=gap+(portrait?revision:state)*(height+bar+gap)
    const file=join(source,width+'-'+scene+'-'+key+'.jpg')
    const meta=await sharp(file).metadata()
    assert.equal(meta.width,width);assert.equal(meta.height,height)
    const color=revision?'#99ede6':'#edc689'
    const legend=title+'  /  '+label+'  ·  '+(revision?'修改後':'修改前')
    const header='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+bar+'"><rect width="4" height="26" y="3" fill="'+color+'"/><text x="15" y="23" font-family="sans-serif" font-size="17" fill="'+color+'">'+legend+'</text></svg>'
    layers.push({input:Buffer.from(header),left,top},{input:file,left,top:top+bar})
   }
  }
  const frame={width:cols*(width+gap)+gap,height:rows*(height+bar+gap)+gap,channels:3,background:backdrop}
  const output=join(destination,width+'-'+scene+'.jpg')
  await sharp({create:frame}).composite(layers).jpeg({quality:89,chromaSubsampling:'4:4:4'}).toFile(output)
  console.log(output,frame.width,frame.height)
 }
}
