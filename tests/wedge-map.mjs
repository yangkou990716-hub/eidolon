import assert from 'node:assert/strict'
import {install,load,ready,$} from './runtime.mjs'
install(390,844)
const {ui}=await load('interface.js'),{g}=ui
const {mapState,mapView,chartAction}=await load('chart.js')
const {forecast,localModel,directions}=await load('navigation.js')
const {journeyStart,search,options}=await load('instrument.js')
const {wedgeGraph}=await load('wedge.js')
await ready()
$('third').click()
const render=sheet=>{
 const svg=mapView(g,sheet,390,844)
 assert(!/NaN|undefined/.test(svg))
 return svg
}
let s=journeyStart
assert(!render(mapState(g,2)).includes('楔岩'))
for(const [i,k] of search(s,'a',u=>u.link).list)s=options(s,i)[k].next
g.resetTo({s,at:'hub'})
assert(render(mapState(g,2)).includes('data-site="楔岩索廊"'))
g.resetTo({s,at:'wedgeSill'})
const entrance=mapState(g,0)
render(entrance)
const [,gateX,gateY]=entrance.points.find(([id])=>id==='wedgeSill')
const [,hubX,hubY]=entrance.points.find(([id])=>id==='hub')
assert(Math.abs(gateY-hubY)>2*Math.abs(gateX-hubX),'the local west bridge uses the height of the portrait map')
const homeYaw=entrance.yaw
entrance.yaw=0
chartAction(g,entrance,'home')
assert.equal(entrance.yaw,homeYaw)
g.resetTo({s,at:'hub'})
const region=mapState(g,1)
for(let j=0;j<2;j++)chartAction(g,region,'region')
assert.equal(region.region,6)
assert(render(region).includes('#ff8c7d'))
assert(localModel(g,1,6).gaps.some(([i,j,k])=>k==='stair'))
const plan=search(s,'wedgeSill',(u,a)=>u.wedgeStage===10&&a.has('hub'),5000,wedgeGraph).list
for(const [id,k] of plan){
 g.resetTo({s,at:id})
 g.step(1/30)
 ui.refresh()
 const {svg,boxes}=ui.paint()
 assert(!/undefined|NaN/.test(svg))
 assert(boxes.some(([b,x,y,w,h])=>b==='act'+k&&x>=0&&x+w<=390&&y+h<=844&&h>=44))
 assert(directions(g).hint.lines.length===4)
 render(mapState(g,0))
 const action=forecast(s,id,k)
 render(mapState(g,0,null,action))
 s=action.next
}
g.resetTo({s:{...s,sun:1},at:'a'})
assert(!render(mapState(g,2)).includes('data-site="楔岩索廊"'))
console.log('舊地圖、區域切換、懸錘、斷橋、49 次觸控區與預演通過')
const {journey}=await load('guide.js'),{relationships}=await load('navigation.js')
const visited=Object.keys(g.p)
const log=journey({s,at:'hub',visited})
assert.equal(log[0].id,'wedgeUpper')
assert.equal(journey({s:{...s,final:1},at:'end',won:true,visited})[0].id,'end')
assert(relationships({s,visited}).some(([a,b,,on])=>a==='wedgeUpper'&&b==='wedgeCurl'&&on))
g.resetTo({s,at:'hub'})
g.visited=visited
assert(render(mapState(g,3,'wedgeCurl')).includes('回索牽動鉸座'))
