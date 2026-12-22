// Same implementation and input-free camera sequence for every revision.
// Node executes the shipped WASM rasterizer; DOM/GPU/physical devices are
// not measured. Counts are initial budgets, not mobile FPS claims.
import {install,load,ready,resize,$} from '../tests/runtime.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {replayWitnesses} from './reach-volume.mjs'
import assert from 'node:assert/strict'
const W=await load('instrument.js')
install(390,844)
const {ui}=await load('interface.js'),{scene,ren}=await load('world.js'),{g}=ui
await ready()
assert.ok(ren.soft)
const {journeyStart,search,options,path,bridges,area}=W
const states=[{s:journeyStart,at:'a',visited:['a'],count:0}]
for(let [id,index] of search(journeyStart,'a').list){
 const {s,at,visited,count}=states.at(-1)
 states.push({s:options(s,id)[index].next,at:id,count:count+1,visited:[...new Set([...visited,...path(bridges(s),at,id)])]})
}
const end=states.at(-1)
assert.ok(end.s.final&&area(bridges(end.s),end.at).has('end'))
const args=process.argv.slice(2),witnessIdx=args.indexOf('--witness')
const targets=args.includes('--witness-only')?[]:[states[0],states[15],states[31],{...end,at:'end'}]
if(witnessIdx>=0){
 const manifest=JSON.parse(readFileSync(args[witnessIdx+1],'utf8'))
 for(const point of replayWitnesses(W,manifest))
  if(point.routeEnd)targets.push({s:point.s,at:point.at,count:point.n,visited:[...point.reach],route:point.route})
}
assert.ok(targets.length)
function stats(ms){
 const a=ms.slice().sort((x,y)=>x-y),pct=p=>+a[Math.ceil(p*a.length)-1].toFixed(2)
 return {n:a.length,p50:pct(.5),p95:pct(.95),mean:+(a.reduce((s,t)=>s+t,0)/a.length).toFixed(2)}
}
function geometry(){
 const shapes=new Set(),buffers=new Set()
 let objects=0,meshes=0,triangles=0
 scene.traverse(o=>{
  objects++
  if(!o.isMesh)return
  meshes++
  if(shapes.has(o.geometry))return
  shapes.add(o.geometry)
  triangles+=(o.geometry.index?.count||o.geometry.attributes.position?.count||0)/3
  for(let a of [...Object.values(o.geometry.attributes),o.geometry.index])
   if(a?.array?.buffer)buffers.add(a.array.buffer)
 })
 return {objects,meshes,geometries:shapes.size,triangles,meshBackingBytes:[...buffers].reduce((n,b)=>n+b.byteLength,0)}
}
ui.start(true)
const backing=geometry(),rows=[]
for(let [w,h] of [[390,844],[844,390],[1366,768]]){
 resize(w,h);ren.setPixelRatio(.65);ren.setSize(w,h,false)
 for(let state of targets){
  g.resetTo(state);g.visited=state.visited;g.intro=0;g.focus.copy(g.pos)
  for(let i=0;i<12;i++)g.step(1/30)
  g.city.detail(true,g.foot)
  let marks=[]
  for(let i=-3;i<12;i++){
   const start=performance.now()
   g.yaw+=.004;g.step(1/30)
   const shadow=i%6===0
   g.photo(shadow);ui.refresh();ui.pins();ui.paint()
   if(i>=0)marks.push({elapsed:performance.now()-start,shadow,draws:ren.info.render.calls,triangles:ren.info.render.triangles})
  }
  rows.push({screen:[w,h],buffer:[$('view').width,$('view').height],stage:state.count,station:state.at,route:state.route??null,
   stats:stats(marks.map(m=>m.elapsed)),calls:Math.max(...marks.map(m=>m.draws)),
   renderedTriangles:Math.max(...marks.map(m=>m.triangles)),shadowSamples:marks.filter(m=>m.shadow).map(m=>+m.elapsed.toFixed(2))})
 }
}
const out={test:'Node WASM；3暖12樣、CPU光柵+場景+HUD資料、無瀏覽器合成；.65 解析、每6幀重影，時間不作 iPhone FPS',runtime:process.version,backing,rows}
if(args[0]&&!args[0].startsWith('--'))writeFileSync(args[0],JSON.stringify(out,null,2))
console.log(JSON.stringify(out,null,2))
