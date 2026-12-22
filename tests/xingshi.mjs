import assert from 'node:assert/strict'
import {area,bridges,code,initial,workshop,options,search} from '../src/instrument.js'
import {courtStart} from '../src/xuanshi.js'
import {stage,starStart,starKey} from '../src/xingshi.js'

const old={...initial,...workshop,...courtStart(7),roll:2,claw:1,channel:1}
const moon={...old,...starStart},garden=(_,reach)=>reach.has('g')
assert.equal(search(old,'n',garden).list.length,12)
const expected=[
 ['月舟換岸',(_,a)=>a.has('u'),'逆行換岸 分離輪軸 越軸換岸'],
 ['滿斗繞行',s=>s.water===2,'順轉 裝水 逆轉 逆轉 拉開斗底'],
 ['北岸螺塔',s=>stage(s)===1,'順轉 順行換岸 轉塔腳絞輪 上升'],
 ['兩輪分度',s=>stage(s)===2,'順轉內盤 順轉內盤 切換大小齒 轉星盤 轉星盤'],
 ['離合吊橋',s=>stage(s)===3,'切換雙索 順轉絞盤 切換雙索 順轉絞盤 轉橋銷 轉橋銷'],
 ['偏心旋臂',s=>stage(s)===4,'轉旋臂 轉偏心輪 翻棘爪 轉旋臂 轉偏心輪 轉旋臂'],
 ['水衡井',s=>stage(s)===5,'轉進水閥 轉進水閥 轉砝碼 轉煞柄'],
 ['回齒送水',s=>stage(s)===6,'轉回水盤 轉回水盤 翻逆齒 轉回水盤 轉水口'],
 ['缺月歸階',garden,'切換螺距 順轉螺桿 切換螺距 逆轉螺桿 切換螺距 順轉螺桿 切換螺距 翻螺母 逆轉螺桿 切換螺距 順轉螺桿 順轉螺桿 上升']
]
// Count only the local gears before solving each approach, excluding
// alternate walking positions, jug permutations and the rest of the chapter.
function approaches(start,at,goal){
 const q=[[start,at]],states=new Set()
 for(const [s,id] of q){
  const reach=area(bridges(s),id)
  const key=[s.orbit,s.flip,s.wheel,s.gear,s.water,s.lift].join()
  if(states.has(key)||goal(s,reach))continue
  states.add(key)
  for(const dock of reach)if(['n','l','u','p','j','t'].includes(dock))
   for(const a of options(s,dock))if(a.next)q.push([a.next,dock])
 }
 return states.size
}
let s=moon,at='n'
const shapes=new Set(),steps=[]
for(const [title,goal,word] of expected){
 if(!stage(s)){
  const n=approaches(s,at,goal)
  console.log(title,'approach states',n)
  assert(n>=30)
 }
 const {list}=search(s,at,goal)
 const shape=[],labels=[]
 for(const [id,k] of list){
  const a=options(s,id)[k]
  if(id==='t'&&!s.lift){
   const turn=u=>options(u,id).find(b=>b.label==='轉塔腳絞輪').next
   if(a.label==='上升'){
    assert.equal(s.wheel,1)
    assert.equal(a.next.wheel,0)
   }else assert.match(options(s,id)[1].blocked,/觸底/)
   const off=a.label==='上升'?turn(s):turn(turn(s))
   assert.equal(options(off,id)[1].next,null)
   assert.deepEqual(turn(turn(turn(turn(s)))),s)
  }
  shape.push(a.kind+'/'+a.dir)
  steps.push([s,at,id,k])
  labels.push(a.label)
  s=a.next;at=id
 }
 assert(new Set(list.map(([id])=>id)).size>=2,title+' requires a walk')
 assert(!labels.some((a,i)=>i>=3&&labels.slice(i-3,i).every(b=>b===a)),title)
 assert.equal(labels.join(' '),word,title)
 assert(!shapes.has(shape.join()),title)
 shapes.add(shape.join())
 console.log(title,list.length,word)
}
assert.equal(steps.length,51)
assert.equal(search(moon,'n',garden).list.length,steps.length)
assert(search(s,at).list)

// Do not collapse the independent water-clock states here. A flooded
// jug may change the set of reachable piers before we get back on board.
const counts=Array.from({length:7},()=>new Set())
const seen=new Map(),exit=new Set()
function add(s,id){
 const reach=area(bridges(s),id)
 const key=code(s,reach)+'/'+s.v8+s.v5+s.v3
 if(!seen.has(key)){
  const node={s,reach,prev:[]}
  seen.set(key,node)
  if(garden(s,reach))exit.add(node)
 }
 return seen.get(key)
}
add(moon,'n')
let edges=0
for(const node of seen.values()){
 if(exit.has(node))continue
 counts[stage(node.s)]?.add(starKey(node.s)+'/'+node.s.reverse+'/'+node.s.wheel)
 for(const id of node.reach)for(const a of options(node.s,id)){
  if(!a.next)continue
  add(a.next,id).prev.push(node);edges++
 }
}
for(const node of exit)for(const before of node.prev)exit.add(before)
console.log({states:seen.size,edges,solvable:exit.size})
assert.equal(exit.size,seen.size)
console.log('active drive states',counts.slice(1).map(group=>group.size))
for(const set of counts.slice(1))assert(set.size>=30)

// Walk to each real control from the previous one without resetting position.
// Probe the same collision surfaces in both directions at substep intervals.
import {install,load,ready,resize,$} from './runtime.mjs'
import {path} from '../src/instrument.js'
import {stations,starFields} from '../src/xingshi.js'
import {forecast,hints} from '../src/navigation.js'
import {normalize} from '../src/migration.js'
install()
const {ui}=await load('interface.js'),{g}=ui
const {v}=await load('world.js')
await ready()
ui.start(true)
g.resetTo({s:moon,at:'n',count:89})
g.visited=['a','o','v','n'];g.intro=0
let longest=0,checks=0
const visits=new Map(),sampled=new Set()
function probe(from,to){
 const old=g.at
 for(const [i,j] of [[from,to],[to,from]]){
  const a=g.p[i],b=g.p[j],x=b.x-a.x,z=b.z-a.z,len=Math.hypot(x,z)
  for(const drift of [0,1.06,-1.06,'cross','reverse']){
   g.at=i
   const count=Math.ceil(len/.075)
   for(let k=0;k<=count;k++){
    const t=k/count,side=Math.min(1,t*5,(1-t)*5)*
     (typeof drift==='number'?drift:(drift==='cross'?1:-1)*(2*t-1))
    const q=v(a.x+x*t-z/len*side,a.y,a.z+z*t+x/len*side)
    const result=g.locate(q)
    assert(result,[i,j,drift,t].join('/'))
    g.at=result[1];checks++
   }
   assert.equal(g.at,j)
  }
 }
 g.at=old
}
function walk(dest){
 const via=path(g.edges,g.at,dest)
 for(let i=1;i<via.length;i++){
  const pair=via.slice(i-1,i+1),key=pair.slice().sort().join('/')
  visits.set(key,(visits.get(key)||0)+1)
  if(pair.some(id=>id in stations))probe(...pair)
 }
 g.route=via.slice(1)
 let n=0
 while(g.route.length){assert(++n<=900,'over 30 seconds to '+dest);g.step(1/30);assert(g.locate(g.pos.clone()))}
 assert.equal(g.at,dest);longest=Math.max(longest,n/30)
}
function act(index){
 assert(g.command(index))
 for(let n=0;g.anim||g.pending;n++){assert(n<200);g.step(.075)}
 assert(g.locate(g.pos.clone()))
}
for(const [state,,id,index] of steps){
 walk(id)
 const before=structuredClone(g.snapshot()),p=forecast(state,id,index)
 if(id==='t'&&!state.lift||id==='n'&&!state.water){
  ui.refresh()
  const {svg}=ui.paint()
  assert.match(svg,/data-focus="use"/)
  assert(!svg.includes('斗落一格')&&!svg.includes('斗轉動</text>'))
  for(const b of $('dock').children)assert(!b.title?.includes('預計效果'))
  assert.match(svg,id==='t'?/觸底|繃緊/:/水斗|船在/)
 }
 assert.deepEqual(before.s,state)
 const k=stage(state)
 if(k&&k<7){
  assert.equal(hints(g).index,index)
  assert.equal(hints(g).id,id)
  starFields(state,id)
  assert.throws(()=>starFields({...state,height:9},id))
  if(!sampled.has(id)){
   sampled.add(id)
   for(const [w,h] of [[390,844],[844,390],[320,568],[568,320]]){
    resize(w,h);ui.refresh();ui.pins()
    const {svg,boxes}=ui.paint()
    assert(!/undefined|NaN/.test(svg))
    for(const [tag,x,y,a,b] of boxes)if(tag.startsWith('act'))
     assert(a>=44&&b>=44&&x>=0&&y>=0&&x+a<=w+1&&y+b<=h+1,[id,tag,w,h,x,y,a,b].join('/'))
   }
  }
 }
 act(index)
 assert.deepEqual(g.edges,p.edges);assert.deepEqual(g.s,p.next)
 g.saved=normalize(JSON.parse(localStorage.getItem('eidolon.infinite.3')))
 ui.start()
 assert.deepEqual(g.s,p.next)
 g.undo();assert.deepEqual(g.snapshot(),before);act(index)
}
walk('g')
const most=Math.max(...visits.values())
assert(most<=2)
console.log({longest,most,checks,stations:sampled.size})
