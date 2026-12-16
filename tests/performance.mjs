import {install,load,ready,resize,$} from './runtime.mjs'
import {initial,search,options,path,bridges} from '../src/instrument.js'
import assert from 'node:assert/strict'
install()
const {ui}=await load('interface.js'),{ren}=await load('world.js'),{g}=ui
await ready()
assert(ren.soft)
const states=[{s:initial,at:'a',visited:['a'],count:0}]
for(let [i,k] of search(initial,'a').list){
 const {s,at,visited,count}=states.at(-1)
 states.push({s:options(s,i)[k].next,at:i,count:count+1,visited:[...new Set([...visited,...path(bridges(s),at,i)])]})
}
const stats=times=>{
 let a=times.slice().sort((x,y)=>x-y)
 return [a.length,a.reduce((s,t)=>s+t,0)/a.length,a[Math.ceil(.5*a.length)-1],a[Math.ceil(.95*a.length)-1]].map(n=>+n.toFixed(2))
}
function setScene(i){
 const state=states[i];g.resetTo(state);g.visited=state.visited;g.intro=0
 g.focus.copy(g.pos)
 for(let j=0;j<15;j++)g.step(1/12)
 g.city.detail(true,g.foot)
}
ui.start(true)
console.log('WASM / Node',process.version,'[N, mean ms, median ms, p95 ms]')
for(let [W,H,d] of [[390,844,.65],[390,844,1],[844,390,.65],[1366,768,.65],[1920,1080,.49]]){
 resize(W,H);ren.setPixelRatio(d);ren.setSize(W,H,false)
 let times=[]
 for(let i of [0,15,31]){
  setScene(i)
  for(let j=-3;j<12;j++){
   let t=performance.now()
   g.yaw+=.004;g.step(1/30)
   g.photo(j%6===0)
   ui.refresh();ui.pins();ui.paint()
   if(j>=0)times.push(performance.now()-t)
  }
 }
 console.log([W,H].join('x'),[$('view').width,$('view').height].join('x'),stats(times))
}
resize(390,844)
setScene(31)
for(let k=0;k<4;k++){
 let times=[]
 for(let j=-5;j<50;j++){
  let t=performance.now();ui.openMap(k);ui.closeMap()
  if(j>=0)times.push(performance.now()-t)
 }
 console.log('map',k,stats(times))
}
if(global.gc){
 const heap=()=>{global.gc();return +(process.memoryUsage().heapUsed/1048576).toFixed(2)}
 let a=heap()
 for(let j=0;j<500;j++){ui.openMap(j%4);ui.closeMap()}
 let b=heap()
 console.log('JS heap MiB, before and after 500 map cycles',a,b)
}
