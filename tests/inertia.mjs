import assert from 'node:assert/strict'
import {area,mod,search} from '../src/instrument.js'
import {inertiaGraph as graph,inertiaStages,inertiaStart} from '../src/inertia.js'

const names={'dock-h':'翻','dock-l':'離','dock-d':'逆'}
const symbol=(at,action)=>action.power ?? (action.label==='咬合輪軸'?'咬':names[at])
const push=(state,n)=>graph.options(state,'disc')[n-1].next
const shapes=new Map(),endings=new Map()
let states=0,edges=0

// Compare the equality patterns of commands even under arbitrary renaming.
function checkShape(stage,route){
  const alphabet=[...new Set(route)]
  const key=[...route].map(x=>alphabet.indexOf(x)).join('.')
  const other=shapes.get(key)
  assert(!other || other===stage,`第 ${stage} 題與第 ${other} 題同形 ${route}`)
  shapes.set(key,stage)
}

function checkTrace(s,a,board){
  const distance=[0,1,3,6][a.power]
  assert.equal(a.trace.length,distance+1)
  let {wheel,second}=s
  for(const [i,p] of a.trace.entries()){
    const tick=(s.tick+i)%12
    if(i>0 && i<distance){
      const lanes=[board.teeth,board.outer??[]]
      if(lanes[s.garden].includes(tick))wheel+=s.gear*(s.reverse?-1:1)
      if(board.outer&&lanes[1-s.garden].includes(tick))second++
    }
    assert.equal(p.second,second)
    assert.equal(p.orbit,(s.tick+i)/3)
    assert.equal(p.wheel,wheel)
    if(i)assert(p.time>a.trace[i-1].time)
    else assert.equal(p.time,0)
  }
  assert.equal(a.trace.at(-1).time,1)
  assert.equal(a.next.tick,(s.tick+distance)%12)
  assert.equal(a.next.wheel,mod(wheel))
  assert.equal(a.next.second,mod(second))
}

function verify(stage,board){
  const start=inertiaStart(stage)
  const {list}=search(start,'disc',graph.goal,90000,graph)
  assert(list?.length,`第 ${stage} 題無解`)
  let cursor=start,first=''
  for(const [id,index] of list){
    assert(area(graph.bridges(cursor),'disc').has(id))
    const action=graph.options(cursor,id)[index]
    first+=symbol(id,action)
    cursor=action.next
  }
  assert(graph.goal(cursor))

  // Retain ties, then flood backwards from every exit, including non-optimal exits.
  const nodes=new Map(),wins=new Set(),solutions=new Set()
  function visit(s,depth){
    const key=graph.code(s)
    if(!nodes.has(key))nodes.set(key,{s:Object.freeze(s),depth,paths:[],incoming:[]})
    const node=nodes.get(key)
    assert.deepEqual(node.s,s)
    return node
  }
  visit(start,0).paths.push('')
  for(const node of nodes.values()){
    const {s,depth,paths}=node,reach=area(graph.bridges(s),'disc')
    if(reach.has('shore')){
      assert(depth>=list.length)
      wins.add(node)
      if(depth===list.length)for(const route of paths)solutions.add(route)
    }
    for(const id of reach)for(const action of graph.options(s,id)){
      const {next}=action
      assert(area(graph.bridges(next),id).has('disc'))
      if(action.power)checkTrace(s,action,board)
      const target=visit(next,depth+1)
      target.incoming.push(node)
      edges++
      if(depth<list.length && target.depth===depth+1)
        for(const path of paths)target.paths.push(path+symbol(id,action))
    }
  }
  for(const node of wins)for(const prev of node.incoming)wins.add(prev)
  assert.equal(wins.size,nodes.size,'存在無法再抵達出口的狀態')
  assert(solutions.has(first))
  if(stage>1)assert(nodes.size>=30)
  if(stage===5)assert(solutions.has('21122')&&[...solutions].some(p=>p.includes('逆')))
  if(stage>=6)assert(list.length>=8)
  for(const route of solutions){
    assert.match(route,/[123]/)
    // 第五題可一路保住零，也可以在中途上岸逆轉來扣掉一格。
    if(stage!==5)for(const id of Object.keys(board.docks))
      assert(route.includes(board.detached?'咬':names['dock-'+id]))
    assert(!/(.)\1{3}/.test(route),route+' 連按過多')
    let u=start,landing=false
    for(const c of route){
      const moves=[...area(graph.bridges(u),'disc')].flatMap(id=>
        graph.options(u,id).filter(a=>String(symbol(id,a))===c))
      assert.equal(moves.length,1,'這一步走不到 '+route+' '+c)
      u=moves[0].next
      if(graph.bridges(u).some(([,id])=>id.startsWith('dock-')))landing=true
    }
    if(stage>1)assert(landing,'中段沒有岸可走 '+route)
    assert(graph.goal(u))
    if(stage>=6){
      const end=route.slice(-3)
      assert.equal(endings.get(end)??stage,stage,'後三題收尾重複 '+end)
      endings.set(end,stage)
    }
    if(stage===8)assert(route.indexOf('逆')<route.indexOf('翻'))
    checkShape(stage,route)
    checkShape(stage,route.replace(/[123]/g,'推'))
  }
  states+=nodes.size
  console.log(`第 ${stage} 題　${list.length} 步　${[...solutions].join(' ／ ')}　${wins.size}/${nodes.size} 可解`)
}

// 禁止走上離合臺，窮舉推動次數不限的所有序列，連繞圈也不能過關。
const coupled=new Map(),queue=[inertiaStart(6)]
for(const s of queue){
  if(coupled.has(graph.code(s)))continue
  coupled.set(graph.code(s),s)
  assert(!graph.goal(s),'沒有分離輪軸也能過第六題')
  assert.equal(s.wheel,s.second)
  for(const a of graph.options(s,'disc'))queue.push(a.next)
}
assert.equal(coupled.size,48)
console.log('第 6 題禁止分離輪軸，48 態都到不了對岸')

for(const stage of [7,8]){
  const {docks,latch}=inertiaStages[stage-1]
  const s={...inertiaStart(stage),tick:docks.h,wheel:latch,reverse:+(stage===8)}
  assert(area(graph.bridges(s),'disc').has('dock-h'))
  for(const wrong of [{...s,wheel:0},...(stage===8?[{...s,reverse:0}]:[])]){
    assert(!area(graph.bridges(wrong),'disc').has('dock-h'))
    assert.equal(graph.options(wrong,'dock-h').length,0)
  }
}
const contact=inertiaStart(4)
const glide=push(contact,2),stop=push(push(push(contact,1),1),1)
assert.equal(glide.tick,stop.tick)
assert.equal(glide.wheel,1)
assert.equal(stop.wheel,0)
assert.equal(inertiaStages.length,8)
inertiaStages.forEach((board,i)=>verify(i+1,board))
console.log({states,edges})

import {InertiaWalk,angle,bank,radius,sample,readings} from '../src/inertiaWalk.js'
const carry=new InertiaWalk(2)
assert.deepEqual(readings(inertiaStart(1)),[])
assert.match(readings(carry.s,carry.actions[2])[0],/3 ＋ 2 ＋ 1 ＝ 6/)
assert(carry.command(1))
carry.step(2)
assert.match(readings(carry.s,carry.lastPush)[2],/0＋0 → 0.*分離/)
carry.undo()
assert.equal(carry.lastPush,null)
const crossed={...inertiaStart(4),wheel:3}
assert.match(readings(crossed,graph.options(crossed,'disc')[1])[2],/3＋1 → 0/)
const reverse={...inertiaStart(4),reverse:1}
assert.match(readings(reverse,graph.options(reverse,'disc')[1])[2],/0－1 → 3/)
assert.match(readings(reverse,graph.options(reverse,'disc')[0])[1],/停齒不計/)
for(const hz of [12,60]){
  const game=new InertiaWalk()
  let longest=0
  function walk(out){
    const stage=game.s.stage,a=angle(game.s.tick),d=out?1:-1
    for(let frames=1;frames<=hz*3;frames++){
      if(hz===12)game.step(1/hz,d*Math.sin(a),d*Math.cos(a))
      else game.step(1/hz)
      if(game.done || (out ? game.r>=bank-.2||game.s.stage!==stage : game.r<=radius+.2)){
        longest=Math.max(longest,frames/hz)
        return
      }
    }
    assert.fail('未走到下一座臺')
  }
  for(let stage=1;stage<=8;stage++){
    assert.equal(game.s.stage,stage)
    game.step(2,0,1)
    assert(game.r<bank-2)
    game.step(1,0,-1)
    for(const [id,index] of search(game.s,'disc',graph.goal,90000,graph).list){
      if(id!==game.at){game.walkTo(id!=='disc');walk(id!=='disc')}
      assert.equal(game.at,id)
      const a=game.actions[index],before=game.s
      assert(game.command(index))
      game.step(.2)
      assert(!game.command(index))
      game.undo()
      assert.deepEqual(game.s,before)
      assert(game.command(index))
      while(game.motion)game.step(1/hz)
      assert.deepEqual(game.s,a.next)
      assert.equal(Math.round(sample(before,a,1).orbit*3)%12,game.s.tick)
    }
    assert.equal(game.bridge,'shore')
    game.walkTo(true)
    walk(true)
  }
  assert(game.done)
  console.log(hz,'Hz 最長單程',longest,'秒')
}
