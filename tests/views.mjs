// Run once with SRC pointing at the baseline's src, and once on the candidate.
// Cameras, elapsed simulation time and render buffer stay fixed across builds.
import {install,load,ready,resize,compose,sharp,$} from './runtime.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
const dir=process.argv[2]||'../qa/views'
mkdirSync(dir,{recursive:true})
install()
const {ui}=await load('interface.js'),{ren}=await load('world.js'),{g}=ui
const {search,options,initial,bridges,path}=await load('instrument.js')
await ready()
ui.start(true)
const states=[{s:initial,at:'a',visited:['a']}]
for(const [i,k] of search(initial,'a').list){
 const {s,at,visited}=states.at(-1)
 states.push({s:options(s,i)[k].next,at:i,visited:[...new Set([...visited,...path(bridges(s),at,i)])]})
}
const scenes=[
 ['long','a',0,.54,.37,8.3],['hinge','o',0,-.51,.39,12],['gallery','w',1,-.75,.47,15],['engine','n',3,-.51,.58,14],
 ['canal','g',18,1.2,.56,17],['house','room',24,.33,.57,16]
]
function place(id,i,yaw,pitch,d){
 const state=states[i]
 g.resetTo({...state,at:id,count:i});g.visited=[...new Set([...state.visited,id])]
 g.time=6;g.intro=0;g.manual=true;g.yaw=g.cy=yaw;g.pitch=g.cp=pitch;g.zoom=g.cz=d
 for(let j=0;j<42;j++)g.step(1/12)
 g.city.detail(false,g.foot)
}
if(!process.argv.includes('--timing-only'))for(const [W,H,name] of [[390,844,'portrait'],[844,390,'landscape'],[1280,720,'desktop']]){
 resize(W,H);ren.setPixelRatio(1);ren.setSize(W,H,false)
 const shot=async (label,hud)=>{
  g.photo(true);ui.refresh();ui.pins()
  const rgb=await compose(hud?ui.paint().svg:'')
  await rgb.jpeg({quality:87}).toFile(dir+'/'+name+'-'+label+'.jpg')
 }
 for(const [label,id,i,y,p,d] of scenes){
  place(id,i,y,p,d);await shot(label,false)
  if(!['gallery','canal','house'].includes(label))continue
  await shot(label+'-play',true)
  ui.observe(true);g.step(1/30);await shot(label+'-observe',true)
  ui.observe(false);g.survey=true
  for(let j=0;j<50;j++)g.step(1/30)
  await shot(label+'-survey',true)
 }
}
if(process.argv.includes('--film')){
 const W=768,H=432
 resize(W,H);ren.setPixelRatio(1);ren.setSize(W,H,false)
 let index=0
 const frames=async (seconds,fn)=>{
  for(let j=0;j<seconds*15;j++){
   fn?.(j/(seconds*15))
   g.step(1/15);g.photo(index%3===0)
   await sharp($('view').toBuffer('image/png')).jpeg({quality:90}).toFile(dir+'/'+String(index++).padStart(4,'0')+'.jpg')
  }
 }
 place('o',0,0,.51,16.8);g.command(1)
 await frames(7)
 place('w',1,-1.65,.51,16)
 await frames(5,t=>g.yaw=-1.65+t*3.35)
 place('c',1,.65,.51,16);g.command(0)
 await frames(3)
}
if(process.argv.includes('--bench')||process.argv.includes('--timing-only')){
 const rows=[]
 for(const [w,h] of [[390,844],[844,390],[1280,720]]){
  resize(w,h);ren.setPixelRatio(.65);ren.setSize(w,h,false)
  for(const [id,i] of [['a',0],['o',0],['g',18],['hub',31]]){
   place(id,i,0,.51,16.8);g.city.detail(true,g.foot)
   let times=[]
   for(let j=-4;j<20;j++){
    if(j===0&&id==='o')g.command(1)
    const start=performance.now()
    g.step(id==='o'?.315:1/30);g.photo(j%6===0);ui.refresh();ui.pins();ui.paint()
    if(j>=0)times.push(performance.now()-start)
   }
   times.sort((a,b)=>a-b)
   const row=[w,h,$('view').width,$('view').height,id,...[20000/times.reduce((a,b)=>a+b),(times[9]+times[10])/2,times[18]].map(x=>+x.toFixed(2))]
   console.log(row.join(' '));rows.push(row)
  }
 }
 writeFileSync(dir+'/timing.json',JSON.stringify(rows))
}
