import assert from 'node:assert/strict'
import {recorder,summary} from '../tools/field.js'
import {checkpoints,build} from '../tools/trial.mjs'
import {bridges,area} from '../src/instrument.js'
const stats=summary([16,16,18,24,26])
assert.deepEqual([stats.FPS,stats.P50毫秒,stats.P95毫秒],[50,18,26])
const r=recorder(1000)
const g={odometer:0,at:'a',s:{roll:0,claw:0}}
const step=(ms,scene='庭院')=>r.frame(ms,g,scene,'自動','直向','780 × 1688')
step(1000);step(1020)
g.odometer=1;step(2000)
r.visibility(true,2000);step(9000)
r.visibility(false,12000);step(12000);step(12020)
g.at='o';g.s.roll=1;step(13000,'翻橋')
r.note('提示',13100);r.note('提示',13900)
g.at='c';step(14000)
g.s.claw=1;step(14100)
g.at='o';step(14200)
g.at='n';step(15000)
const d=r.report(15000)
assert.equal(d.前景秒數,4)
assert.deepEqual(d.首次到達秒數,{移動:1,翻橋:2,提示:2.1,牽引栓:3,掛鉤:3.1,掛鉤後回橋:3.2,月舟:4})
assert.equal(d.場景[0].最慢毫秒,980)
const stops=checkpoints()
assert.equal(stops.初始鉸橋.count,0)
assert.equal(stops.懸河花園.at,'g')
assert.equal(stops.無聲歸途.at,'hub')
for(const {at,s} of Object.values(stops))assert(area(bridges(s),at).size>1)
const t=build()
for(const js of Object.values(JSON.parse(t.split('const pack=')[1].split(';\nconst links=')[0]))){
 if(js.includes('localStorage.'))assert(js.startsWith('const trialData='))
}
console.log('Study timing, pause isolation, percentiles, milestones, three reachable checkpoints and isolated storage passed')
import {summarize} from '../tools/trial-summary.mjs'
const make=t=>({類型:'試玩',版本:'trial',首次到達秒數:t})
const agg=summarize([make({移動:18}),make({移動:36,翻橋:96}),make({})])
assert.deepEqual(agg.slice(0,4).map(x=>x.完成),[2,1,0,0])
assert.equal(agg[0].時間內,1)
assert.equal(agg[0].完成者中位秒,27)
assert.equal(agg[2].完成者中位秒,null)
assert.throws(()=>summarize([make({}),{...make({}),類型:'實機'}]))
assert.throws(()=>summarize([make({}),{...make({}),版本:'other'}]))
const skip=recorder(0)
skip.note('移動',500)
skip.checkpoint(1500)
skip.frame(1600,g,'花園','自動','直向','390 × 844')
skip.frame(1650,g,'花園','自動','直向','390 × 844')
const after=skip.report(1650)
assert.equal(after.首次切換場景秒數,1.5)
assert.deepEqual(after.首次到達秒數,{移動:.5})
assert.equal(after.場景[0].FPS,20)

g.s.gear=0
step(16000)
assert(!('理解連動' in r.report(16000).首次到達秒數))
r.event('理解連動',16500,'月舟')
r.event('提示',17000,'月舟')
r.event('找不到路',17500,'離合臺')
r.event('不懂機關',18000,'水斗輪')
g.s.water=1
g.anim={}
step(19000)
g.anim=null
step(20000)
const observed=r.report(20000)
assert.deepEqual(observed.觀察紀錄.map(e=>e.秒數),[5.5,6,6.5,7])
assert.equal(observed.首次到達秒數.提示,2.1)
const rows=summarize([make(observed.首次到達秒數),make({})])
for(const [name,seconds] of Object.entries({分離輪軸:5,理解連動:5.5,成功取水:9})){
 const row=rows.find(r=>r.里程碑===name)
 assert.deepEqual([row.完成,row.完成者中位秒,row.時間內],[1,seconds,null])
}
skip.event('提示',2000,'水斗輪')
assert.deepEqual(skip.report(2100).觀察紀錄,[])
