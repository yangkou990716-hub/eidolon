// Handbook photography from legal positions, separate from input acceptance.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {install,load,ready,sharp,$} from './runtime.mjs'
install(416,256)
const {ui}=await load('interface.js'),{ren}=await load('world.js'),{g}=ui
const {journeyStart,search,options,bridges,path}=await load('instrument.js')
await ready()
ui.start(true);ren.setSize(416,256,false)
const plan=search(journeyStart,'a',(s,a)=>s.water===2&&a.has('j')).list
const j=plan.reduce((s,[i,k])=>options(s,i)[k].next,journeyStart)
const pitch=options(j,'echoFork')[1].next,latch=options(pitch,'echoGauge')[0].next
const wall=options(latch,'echoPivot')[0].next
const ext=s=>options(s,'echoToe')[1].next,footDone=options(ext(ext(latch)),'echoToe')[2].next
const wallDone=options(wall,'echoWall')[2].next
const poses={
 echoPivot:[latch,.5,.62,17.2],
 echoToe:[latch,.73,.61,13.7],
 echoWall:[wall,-.25,.54,12.5],
 echoFootSocket:[footDone,.47,.57,13.3],
 echoSideSocket:[wallDone,-.35,.57,13.9],
}
const folder=process.env.PLATES||'results/notch-plates'
mkdirSync(folder,{recursive:true})
const out={}
for(const [id,[s,yaw,pitch,zoom]] of Object.entries(poses)){
 // The inverted path first crosses the moving pivot, not the old floor
 // with the composite save. View snapshots need only the actual station.
 assert(path(bridges(s),s.echoFace?'echoPivot':'j',id))
 g.resetTo({s,at:id,count:12})
 g.intro=0;g.manual=true;g.cy=g.yaw=yaw;g.cp=g.pitch=pitch;g.cz=g.zoom=zoom
 for(let i=0;i<27;i++)g.step(1/12)
 g.city.detail(false,g.foot);g.photo(true)
 const jpg=await sharp($('view').toBuffer('image/png')).resize(338,208).jpeg({quality:82}).toBuffer()
 writeFileSync(folder+'/'+id+'.jpg',jpg)
 out[id]='data:image/jpeg;base64,'+jpg.toString('base64')
}
writeFileSync(folder+'/append.js','\n// Playable gravity-notch stations, rendered by tests/echo-notch-plates.mjs.\nObject.assign(plates,'+JSON.stringify(out,null,1)+')\n')
console.log(Object.keys(out).length+' true lower and wall field guide plates')
