import {locate} from '../src/support.js'
import assert from 'node:assert/strict'
import {install,load,ready} from './runtime.mjs'
import {area,code,journeyStart,options,search,path,bridges,poses} from '../src/instrument.js'
import {gardenFields,inPool} from '../src/garden.js'
import {hints,forecast} from '../src/navigation.js'
import {normalize} from '../src/migration.js'
install()
const {ui}=await load('interface.js'),{g}=ui
const {T,v}=await load('world.js')
await ready()
ui.start(true)
let s=journeyStart
for(const [id,k] of search(s,'a',u=>u.lift===2).list)s=options(s,id)[k].next
g.resetTo({s,at:'s',count:1});g.intro=0;g.step(.03)
let longest=0,walks=0,samples=0
function walk(id){
 g.route=path(g.edges,g.at,id).slice(1)
 let frames=0
 while(g.route.length){
  assert(++frames<=900,'超過三十秒 '+id)
  g.step(1/30)
  assert(g.locate(g.pos.clone()))
 }
 longest=Math.max(longest,frames/30)
 assert.equal(g.at,id)
}
function act(id,k){
 walk(id)
 const preview=forecast(g.s,id,k)
 assert(preview.next)
 assert(g.command(k))
 for(let i=0;g.anim||g.pending;i++){
  assert(i<180);g.step(1/20)
 }
 assert.deepEqual(g.s,preview.next)
 assert(g.locate(g.pos.clone()))
 gardenFields(g.s,g.at)
 ui.refresh();assert(!/NaN|undefined/.test(ui.paint().svg))
}
act('s',0)
for(let n=1;n<=8;n++){
 assert.equal(g.s.pool,n)
 const list=search(g.s,g.at,u=>u.bloom).list
 for(const [id,k] of list){
  const clue=hints(g)
  assert(clue.lines.length===4)
  act(id,k)
 }
 const before=g.snapshot()
 g.saved=normalize(JSON.parse(localStorage.getItem('eidolon.infinite.3')))
 ui.start()
 assert.deepEqual(g.snapshot(),before)
 if(g.s.under)act('lotus',0)
 act('s',0)
}
assert(!inPool(g.s)&&g.edges.some(([a,b])=>a==='g'&&b==='s'))
console.log('八潭預演、實走、讀檔、返回泉眼，最久步行秒數',longest)

// 從泉眼沿合法操作收集實際能走到的橋，不把已通關旗標套在假設的機關上。
const queue=[[options(s,'s')[0].next,'s']],seen=new Set(),spans=new Map()
for(const [state,at] of queue){
 const edges=bridges(state),reach=area(edges,at),key=code(state,reach)
 if(seen.has(key))continue
 seen.add(key)
 for(const id of reach){
  gardenFields(state,id)
  for(const {next} of options(state,id))if(next&&inPool(next))queue.push([next,id])
 }
 for(const [a,b,kind] of edges)if(reach.has(a)){
  const label=[state.pool,a,b,kind].join('/')
  if(!spans.has(label))spans.set(label,{u:state,a,b,kind})
 }
}
assert.equal(spans.size,25)
for(const {u,a,b,kind} of spans.values()){
  const p=poses(u),under=p[a].r===2,pool=u.pool
  for(const [from,to] of [[a,b],[b,a]]){
   g.resetTo({s:u,at:from,count:1});g.intro=0;g.step(.03)
   const root=g.city.links.get([a,b,kind].join('-'))
   assert(root.visible);root.updateWorldMatrix(true,true)
   const pos=id=>v(p[id].x,p[id].y,p[id].z)
   const up=v(0,under?-1:1,0),side=pos(to).sub(pos(from)).normalize().cross(up)
   const meshes=[root,g.city.nodes[a].children[0],g.city.nodes[b].children[0]]
   for(const m of meshes)m.updateWorldMatrix(true,true)
   for(const stride of [()=>0,()=>1.28,()=>-1.28,t=>2.56*t-1.28]){
    let at=from
    for(let j=0;j<=160;j++){
     const t=j/160,q=pos(from).lerp(pos(to),t).addScaledVector(side,stride(t))
     const hit=locate(g.ground,at,q.clone())
     assert(hit,'失去支撐 '+[pool,from,to,t])
     at=hit[1]
     const ray=new T.Raycaster(q.addScaledVector(up,.36),up.clone().negate(),0,.6)
     assert(ray.intersectObjects(meshes,true).length,'橋面缺口 '+[pool,from,to,t])
     samples++
    }
    assert.equal(at,to);walks++
   }
  }
}
assert.equal(walks,200)
console.log('雙向中央、左右貼邊、斜走',walks,'支撐點',samples)
