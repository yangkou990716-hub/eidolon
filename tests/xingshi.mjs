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
 ['北岸螺塔',s=>stage(s)===1,'順轉 順行換岸 上升'],
 ['兩輪分度',s=>stage(s)===2,'順轉內盤 順轉內盤 切換大小齒 轉星盤 轉星盤'],
 ['離合吊橋',s=>stage(s)===3,'切換雙索 順轉絞盤 切換雙索 順轉絞盤 轉橋銷 轉橋銷'],
 ['偏心旋臂',s=>stage(s)===4,'轉旋臂 轉偏心輪 翻棘爪 轉旋臂 轉偏心輪 轉旋臂'],
 ['水衡井',s=>stage(s)===5,'轉進水閥 轉進水閥 轉砝碼 轉煞柄'],
 ['回齒送水',s=>stage(s)===6,'轉回水盤 轉回水盤 翻逆齒 轉回水盤 轉水口'],
 ['缺月歸階',garden,'切換螺距 順轉螺桿 切換螺距 逆轉螺桿 切換螺距 順轉螺桿 切換螺距 翻螺母 逆轉螺桿 切換螺距 順轉螺桿 順轉螺桿 上升']
]
let s=moon,at='n'
const shapes=new Set(),steps=[]
for(const [title,goal,word] of expected){
 const {list}=search(s,at,goal)
 const shape=[],labels=[]
 for(const [id,k] of list){
  const a=options(s,id)[k]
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
assert.equal(steps.length,50)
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
